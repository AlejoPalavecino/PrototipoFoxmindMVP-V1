import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { eraseDueAccounts, erasedEmail } from '../apps/api/src/modules/identity/accounts/infrastructure/account-erasure.ts';
import { classroomsErasureStep } from '../apps/api/src/modules/classrooms/memberships/infrastructure/account-deletion.ts';
import { studyErasureStep } from '../apps/api/src/modules/study/folders/infrastructure/account-erasure.ts';
import { agendaErasureStep } from '../apps/api/src/modules/agenda/events/infrastructure/account-erasure.ts';
import { communicationErasureStep } from '../apps/api/src/modules/communication/wall/infrastructure/account-erasure.ts';
import { foxyErasureStep } from '../apps/api/src/modules/foxy/conversations/infrastructure/account-erasure.ts';
import { purgeDeletedFoxyConversations } from '../apps/api/src/modules/foxy/conversations/infrastructure/conversation-retention.ts';
import { PrismaService } from '../apps/api/src/platform/database/prisma.service.ts';
import { FACTORY_ACCESSIBILITY } from '../src/core/domain/identity/accessibility-preferences.ts';

// Account erasure when the 14-day grace ends (S8, C; TASK-002 of odd/tasks/audit-closure.md).
const steps = [classroomsErasureStep, studyErasureStep, agendaErasureStep, communicationErasureStep, foxyErasureStep];
const hex = 'a'.repeat(64);

test('PostgreSQL: an account whose grace ended is erased table by table; academic history and walls stay anonymized', { timeout: 240000 }, async () => {
  await withAgendaDatabase(async ({ pool, databaseUrl }) => {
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
    const user = async (role, days) => {
      const id = randomUUID();
      await sql(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role,deletion_requested_at,accessibility)
        VALUES($1,now(),$2,$2,'Ana','Pérez','hash',now(),$3,$4::timestamptz,$5)`, id, `${id}@example.test`, role,
      days === null ? null : new Date(Date.now() - days * 86400000), JSON.stringify({ ...FACTORY_ACCESSIBILITY, font: 'dyslexia' }));
      return id;
    };
    const room = async (teacher, archived = true) => {
      const id = randomUUID();
      await sql(`INSERT INTO classrooms(id,updated_at,teacher_id,name,subject,division,academic_year,timezone,cover_key,storage_quota_bytes,archived_at)
        VALUES($1,now(),$2,'Aula sintética','Arte','A',2026,'UTC','explore',100000000,$3::timestamptz)`, id, teacher, archived ? new Date() : null);
      return id;
    };
    const join = async (classroom, student) => {
      const enrollment = randomUUID();
      await sql('INSERT INTO enrollments(id,updated_at,classroom_id,student_id) VALUES($1,now(),$2,$3)', enrollment, classroom, student);
      await sql(`INSERT INTO membership_periods(id,updated_at,enrollment_id,classroom_id,entry_method) VALUES($1,now(),$2,$3,'CODE')`, randomUUID(), enrollment, classroom);
      return enrollment;
    };

    // A student whose grace ended 15 days ago, with something in every area.
    const teacher = await user('teacher', null), student = await user('student', 15);
    const classroom = await room(teacher, false);
    await join(classroom, student);
    await sql("INSERT INTO sessions(id,updated_at,user_id,token_hash,expires_at) VALUES(gen_random_uuid(),now(),$1,$2,now()+interval '1 day')", student, randomUUID());
    await sql(`INSERT INTO account_tokens(id,updated_at,user_id,purpose,token_hash,expires_at) VALUES(gen_random_uuid(),now(),$1,'ACCOUNT_DELETION_CANCEL',$2,now()+interval '1 day')`, student, randomUUID());
    await sql(`INSERT INTO notifications(id,updated_at,recipient_id,classroom_id,event_type) VALUES($1,now(),$2,$3,'MEMBERSHIP_JOINED')`, randomUUID(), student, classroom);
    await sql(`INSERT INTO agenda_events(id,owner_id,title,description,category,schedule_kind,start_date,end_date_exclusive,repeat_kind)
      VALUES($1,$2,'Estudiar','','CLASS','ALL_DAY','2026-12-01','2026-12-02','NONE')`, randomUUID(), student);
    const folder = randomUUID();
    await sql(`INSERT INTO study_folders(id,owner_id,status,state,updated_at) VALUES($1,$2,'ACTIVE',jsonb_build_object('version','1','notes','apuntes privados'),now())`, folder, student);
    const post = randomUUID();
    await sql(`INSERT INTO wall_posts(id,updated_at,classroom_id,author_id,type,body) VALUES($1,now(),$2,$3,'NOTICE','Hola a todos')`, post, classroom, student);
    await sql(`INSERT INTO invitations(id,updated_at,classroom_id,invited_by_id,recipient_email_normalized,expires_at)
      VALUES($1,now(),$2,$3,$4,now()+interval '7 days')`, randomUUID(), classroom, teacher, `${student}@example.test`);
    // Foxy is for teachers: a teacher whose grace ended, with an archived classroom, a plain conversation and one
    // whose resource is published in that classroom.
    const author = await user('teacher', 16), authorRoom = await room(author, true);
    const plain = randomUUID(), published = randomUUID(), turn = randomUUID(), resource = randomUUID();
    for (const id of [plain, published]) await sql(`INSERT INTO foxy_conversations(id,owner_id,title,context_kind,revision) VALUES($1,$2,'Mi tema','GENERAL',1)`, id, author);
    await sql(`INSERT INTO foxy_turns(id,owner_id,conversation_id,request_id,input_hash,sequence,state,purpose,message_text,snapshot,metadata,conversation_revision,answer,reference_map,source_report)
      VALUES($1,$2,$3,gen_random_uuid(),$4,1,'READY','CHAT','Mi pregunta privada','{"x":1}','{"y":1}',1,'{"a":1}','{}','{}')`, turn, author, published, hex);
    await sql(`INSERT INTO foxy_turns(id,owner_id,conversation_id,request_id,input_hash,sequence,state,purpose,message_text,snapshot,metadata,conversation_revision)
      VALUES(gen_random_uuid(),$1,$2,gen_random_uuid(),$3,1,'FAILED','CHAT','Otra pregunta','{}','{}',1)`, author, plain, hex);
    await sql(`INSERT INTO foxy_resources(id,owner_id,conversation_id,source_turn_id,title,markdown) VALUES($1,$2,$3,$4,'Recurso','Texto privado')`, resource, author, published, turn);
    await replica(`INSERT INTO foxy_publications(id,owner_id,request_id,input_hash,resource_id,resource_revision,snapshot_markdown,snapshot_title,classroom_id,title)
      VALUES(gen_random_uuid(),'${author}',gen_random_uuid(),'${hex}','${resource}',0,'Texto publicado','Recurso','${classroom}','Recurso')`);

    // A private visual: discarded here; the visual cleaner removes its bytes later.
    const visual = randomUUID();
    await replica(`INSERT INTO foxy_visual_assets(id,owner_id,conversation_id,request_id,input_hash,conversation_revision,kind,aspect_ratio,reserved_bytes,charge_bytes,storage_key)
      VALUES('${visual}','${author}','${plain}',gen_random_uuid(),'${hex}',1,'IMAGE','1:1',10,10,'foxy-assets/${author}/${visual}')`);

    // Kept: a request whose grace has not ended, and a teacher whose occupied classroom is still active.
    const waiting = await user('student', 3);
    const busyTeacher = await user('teacher', 20), busyRoom = await room(busyTeacher, false);
    await join(busyRoom, await user('student', null));

    // Through the production driver (Prisma), with the same closure identity-runtime builds.
    const database = new PrismaService(databaseUrl);
    const prisma = work => database.$transaction(raw => work({ query: (text, ...values) => raw.$queryRawUnsafe(text, ...values) }), { maxWait: 1500, timeout: 10000 });
    try { assert.equal(await eraseDueAccounts(prisma, steps, 10), 2, 'only the due, unblocked accounts are erased'); }
    finally { await database.$disconnect(); }
    assert.equal(await eraseDueAccounts(transaction, steps, 10), 0, 'idempotent: nothing left to erase');

    const [erased] = await sql('SELECT email,email_normalized,first_name,last_name,email_verified_at,deleted_at,accessibility FROM users WHERE id=$1', student);
    assert.equal(erased.email, erasedEmail(student)); assert.equal(erased.email_normalized, erasedEmail(student));
    assert.equal(`${erased.first_name} ${erased.last_name}`, 'Cuenta eliminada');
    assert.equal(erased.email_verified_at, null); assert.notEqual(erased.deleted_at, null);
    assert.equal(erased.accessibility, null, 'accessibility preferences can reveal a disability: they go with the rest of the personal data');
    for (const [table, column] of [['sessions', 'user_id'], ['account_tokens', 'user_id'], ['notifications', 'recipient_id'], ['agenda_events', 'owner_id']])
      assert.equal((await sql(`SELECT 1 FROM ${table} WHERE ${column}=$1`, student)).length, 0, `${table} emptied`);
    assert.deepEqual(await sql('SELECT status,state FROM study_folders WHERE id=$1', folder), [{ status: 'DELETED', state: { version: '1' } }]);
    const [period] = await sql(`SELECT m.ended_at,m.end_reason FROM membership_periods m JOIN enrollments e ON e.id=m.enrollment_id WHERE e.student_id=$1`, student);
    assert.notEqual(period.ended_at, null); assert.equal(period.end_reason, 'LEFT');
    assert.equal((await sql('SELECT 1 FROM enrollments WHERE student_id=$1', student)).length, 1, 'enrollment and history stay');
    assert.deepEqual(await sql('SELECT body FROM wall_posts WHERE id=$1', post), [{ body: 'Hola a todos' }], 'the wall keeps the text');
    assert.equal((await sql('SELECT 1 FROM invitations WHERE recipient_email_normalized=$1', `${student}@example.test`)).length, 0);
    // Foxy: everything emptied; the published resource's rows stay for the classroom copy.
    const [kept] = await sql('SELECT message_text,snapshot,answer FROM foxy_turns WHERE id=$1', turn);
    assert.deepEqual(kept, { message_text: '[eliminado]', snapshot: {}, answer: {} });
    assert.deepEqual(await sql('SELECT markdown FROM foxy_resources WHERE id=$1', resource), [{ markdown: '[eliminado]' }]);
    assert.ok((await sql('SELECT deleted_at FROM foxy_conversations WHERE owner_id=$1', author)).every(row => row.deleted_at));
    assert.notEqual((await sql('SELECT deleted_at FROM users WHERE id=$1', author))[0].deleted_at, null);
    assert.deepEqual(await sql('SELECT state,discarded_at IS NOT NULL AS discarded FROM foxy_visual_assets WHERE id=$1', visual), [{ state: 'DISCARDED', discarded: true }]);
    // The conversation purge takes neither yet: the plain one holds a visual (its row cannot be deleted) and the other
    // backs a publication. Both are already emptied.
    assert.equal(await purgeDeletedFoxyConversations(transaction, 10), 0);
    assert.ok((await sql('SELECT title FROM foxy_conversations WHERE owner_id=$1', author)).every(row => row.title === '[eliminado]'));
    // Without the visual, the plain conversation goes right away (no 30-day wait for an erased owner).
    await replica(`DELETE FROM foxy_visual_assets WHERE id='${visual}'`);
    assert.equal(await purgeDeletedFoxyConversations(transaction, 10), 1);
    assert.deepEqual((await sql('SELECT id FROM foxy_conversations WHERE owner_id=$1', author)).map(row => row.id), [published]);

    // Negatives: untouched.
    for (const id of [waiting, busyTeacher]) {
      const [row] = await sql('SELECT deleted_at,first_name FROM users WHERE id=$1', id);
      assert.equal(row.deleted_at, null); assert.equal(row.first_name, 'Ana');
    }
    assert.equal((await sql('SELECT archived_at FROM classrooms WHERE id=$1', busyRoom))[0].archived_at, null);
  });
});
