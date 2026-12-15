// NB4 of the 2026-12-13 audit: account erasure reaches every free text it left behind. Private visual jobs keep their
// row (the spend receipt) but lose prompt, selection and snapshot; batch invitation receipts, whose encrypted payload
// lists recipient addresses, are dropped for classrooms that invited the account and expire after 7 days anyway.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { classroomsErasureStep } from '../apps/api/src/modules/classrooms/memberships/infrastructure/account-deletion.ts';
import { foxyErasureStep, ERASED_CONTENT } from '../apps/api/src/modules/foxy/conversations/infrastructure/account-erasure.ts';
import { purgeRetainedRows } from '../apps/api/src/platform/database/retention.ts';

const hex = 'b'.repeat(64);

test('PostgreSQL: NB4 erasure empties private visual jobs and drops batch receipts that name the account', { timeout: 240000 }, async () => {
  await withAgendaDatabase(async ({ pool }) => {
    const sql = async (text, ...values) => (await pool.query(text, values)).rows;
    const transaction = async work => {
      const client = await pool.connect();
      try { await client.query('BEGIN'); const r = await work({ query: async (t, ...v) => (await client.query(t, v)).rows }); await client.query('COMMIT'); return r; }
      catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
    };
    const replica = async text => {
      const client = await pool.connect();
      try { await client.query('SET session_replication_role = replica'); await client.query(text); }
      finally { await client.query('RESET session_replication_role'); client.release(); }
    };
    const user = async role => {
      const id = randomUUID();
      await sql(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
        VALUES($1,now(),$2,$2,'Ana','Pérez','hash',now(),$3)`, id, `${id}@example.test`, role);
      return id;
    };
    const room = async teacher => {
      const id = randomUUID();
      await sql(`INSERT INTO classrooms(id,updated_at,teacher_id,name,subject,division,academic_year,timezone,cover_key,storage_quota_bytes)
        VALUES($1,now(),$2,'Aula sintética','Arte','A',2026,'UTC','explore',100000000)`, id, teacher);
      return id;
    };

    // Visual jobs of a teacher being erased, and of a bystander.
    const author = await user('teacher'), bystander = await user('teacher');
    const visualJob = async owner => {
      const conversation = randomUUID(), asset = randomUUID(), job = randomUUID();
      await sql(`INSERT INTO foxy_conversations(id,owner_id,title,context_kind,revision) VALUES($1,$2,'Tema','GENERAL',1)`, conversation, owner);
      await replica(`INSERT INTO foxy_visual_assets(id,owner_id,conversation_id,request_id,input_hash,conversation_revision,kind,aspect_ratio,reserved_bytes,charge_bytes,storage_key)
        VALUES('${asset}','${owner}','${conversation}',gen_random_uuid(),'${hex}',1,'IMAGE','1:1',10,10,'foxy-assets/${owner}/${asset}')`);
      await replica(`INSERT INTO foxy_visual_jobs(id,owner_id,conversation_id,request_id,asset_id,input_hash,prompt,kind,aspect_ratio,selection,snapshot,profile,conversation_revision,state)
        VALUES('${job}','${owner}','${conversation}',gen_random_uuid(),'${asset}','${hex}','Dibujá a mi hermana Sofía','IMAGE','1:1',
          '{"text":"apunte privado"}','{"turns":["privado"]}','{}',1,'READY')`);
      return job;
    };
    const erasedJob = await visualJob(author), otherJob = await visualJob(bystander);

    // The guard still forbids rewriting or deleting a job outside erasure.
    await assert.rejects(sql(`UPDATE foxy_visual_jobs SET prompt='otro texto' WHERE id=$1`, otherJob), /immutable visual job identity/u);
    await assert.rejects(sql(`UPDATE foxy_visual_jobs SET prompt=$2,selection='{}',snapshot='{}',kind='DIAGRAM' WHERE id=$1`, otherJob, ERASED_CONTENT),
      /immutable visual job identity/u, 'erasing text never lets another field change');
    await assert.rejects(sql('DELETE FROM foxy_visual_jobs WHERE id=$1', otherJob), /visual job deletion forbidden/u);

    await transaction(tx => foxyErasureStep.run(tx, { id: author }));
    assert.deepEqual(await sql('SELECT prompt,selection,snapshot,state,kind FROM foxy_visual_jobs WHERE id=$1', erasedJob),
      [{ prompt: ERASED_CONTENT, selection: {}, snapshot: {}, state: 'READY', kind: 'IMAGE' }], 'the receipt row stays, its text goes');
    assert.equal((await sql('SELECT prompt FROM foxy_visual_jobs WHERE id=$1', otherJob))[0].prompt, 'Dibujá a mi hermana Sofía');

    // Batch receipts: one in a classroom that invited the student, one elsewhere, one old enough to expire.
    const teacher = await user('teacher'), student = await user('student');
    const invited = await room(teacher), unrelated = await room(teacher);
    await sql(`INSERT INTO invitations(id,updated_at,classroom_id,invited_by_id,recipient_email_normalized,expires_at)
      VALUES($1,now(),$2,$3,$4,now()+interval '7 days')`, randomUUID(), invited, teacher, `${student}@example.test`);
    const receipt = async (classroom, age) => sql(`INSERT INTO classroom_invitation_batches(classroom_id,request_id,receipt_envelope,created_at)
      VALUES($1,gen_random_uuid(),'v2.synthetic.envelope',clock_timestamp()-$2::interval) RETURNING request_id`, classroom, age);
    const [naming] = await receipt(invited, '1 day'), [elsewhere] = await receipt(unrelated, '1 day'), [old] = await receipt(unrelated, '8 days');

    await transaction(tx => classroomsErasureStep.run(tx, { id: student, role: 'student', email: `${student}@example.test` }));
    const left = async () => (await sql('SELECT request_id FROM classroom_invitation_batches')).map(row => row.request_id).sort();
    assert.deepEqual(await left(), [elsewhere.request_id, old.request_id].sort(), 'only the receipt of the inviting classroom goes');

    const purged = await purgeRetainedRows((text, ...values) => sql(text, ...values), 100);
    assert.equal(purged.classroom_invitation_batches, 1);
    assert.deepEqual(await left(), [elsewhere.request_id], 'receipts older than 7 days expire');
  });
});
