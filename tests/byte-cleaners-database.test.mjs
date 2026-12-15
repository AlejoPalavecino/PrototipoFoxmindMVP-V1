import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { cleanDiscardedVisuals } from '../apps/api/src/modules/files/custody/infrastructure/foxy-assets/foxy-private-asset-cleanup.ts';
import { cleanDeletedFolderBytes } from '../apps/api/src/modules/study/sources/infrastructure/uploads/deleted-folder-cleanup.ts';

// TASK-002b of odd/tasks/audit-closure.md: nothing removed the bytes of discarded Foxy visuals or of deleted study
// folders. Bytes go outside any transaction; a storage failure leaves the row to retry.
const hex = 'a'.repeat(64);

test('PostgreSQL: discarded visuals and deleted study folders release their bytes; live ones are untouched', { timeout: 180000 }, async () => {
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
    const owner = randomUUID(), conversation = randomUUID();
    await sql(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
      VALUES($1,now(),$2,$2,'Ana','Pérez','hash',now(),'teacher')`, owner, `${owner}@example.test`);
    await sql(`INSERT INTO foxy_conversations(id,owner_id,title,context_kind,revision) VALUES($1,$2,'Tema','GENERAL',1)`, conversation, owner);
    const visual = async (state, lease = false) => {
      const id = randomUUID(), key = `foxy-assets/${owner}/${id}`;
      await replica(`INSERT INTO foxy_visual_assets(id,owner_id,conversation_id,request_id,input_hash,conversation_revision,kind,aspect_ratio,
          reserved_bytes,charge_bytes,storage_key,state,discarded_at,lease_nonce,lease_until)
        VALUES('${id}','${owner}','${conversation}',gen_random_uuid(),'${hex}',1,'IMAGE','1:1',10,10,'${key}','${state}',
          ${state === 'DISCARDED' ? 'clock_timestamp()' : 'NULL'},${lease ? 'gen_random_uuid()' : 'NULL'},${lease ? "clock_timestamp()+interval '1 minute'" : 'NULL'})`);
      return { id, key };
    };
    const discarded = await visual('DISCARDED'), failing = await visual('DISCARDED'), leased = await visual('DISCARDED', true), live = await visual('RESERVED');

    const removed = [], broken = new Set([failing.key]);
    const storage = { async remove(key) { if (broken.has(key)) throw new Error('synthetic storage failure'); removed.push(key); } };
    assert.deepEqual(await cleanDiscardedVisuals(transaction, storage), { deleted: 1, failed: 1 });
    assert.deepEqual(removed, [discarded.key]);
    const state = async id => (await sql('SELECT blob_deleted_at IS NOT NULL AS gone,quota_released_at IS NOT NULL AS released,charge_bytes::int AS charge FROM foxy_visual_assets WHERE id=$1', id))[0];
    assert.deepEqual(await state(discarded.id), { gone: true, released: true, charge: 0 }, 'bytes and quota released together');
    for (const { id } of [failing, leased, live]) assert.deepEqual(await state(id), { gone: false, released: false, charge: 10 });
    broken.clear();
    assert.deepEqual(await cleanDiscardedVisuals(transaction, storage), { deleted: 1, failed: 0 }, 'the failed one is retried; the leased one waits');
    assert.deepEqual(await cleanDiscardedVisuals(transaction, storage), { deleted: 0, failed: 0 });

    const folder = async status => {
      const id = randomUUID();
      await sql(`INSERT INTO study_folders(id,owner_id,status,state) VALUES($1,$2,$3,jsonb_build_object('version','1'))`, id, owner, status);
      const upload = randomUUID();
      await sql(`INSERT INTO study_folder_uploads(id,folder_id,owner_id,purpose,original_name,extension,size_bytes,storage_key)
        VALUES($1,$2,$3,'material','apunte.pdf','pdf',10,$4)`, upload, id, owner, `study/${upload}`);
      await sql(`INSERT INTO study_image_assets(id,folder_id,owner_id,mime_type,bytes) VALUES(gen_random_uuid(),$1,$2,'image/png','\\x00'::bytea)`, id, owner);
      return { id, upload, key: `study/${upload}` };
    };
    const gone = await folder('DELETED'), kept = await folder('ACTIVE');
    removed.length = 0;
    assert.deepEqual(await cleanDeletedFolderBytes(transaction, storage), { deleted: 2, failed: 0 });
    assert.deepEqual(removed, [gone.key]);
    assert.equal((await sql('SELECT 1 FROM study_folder_uploads WHERE folder_id=$1', gone.id)).length, 0);
    assert.equal((await sql('SELECT 1 FROM study_image_assets WHERE folder_id=$1', gone.id)).length, 0);
    assert.equal((await sql('SELECT 1 FROM study_folder_uploads WHERE folder_id=$1', kept.id)).length, 1);
    assert.equal((await sql('SELECT 1 FROM study_image_assets WHERE folder_id=$1', kept.id)).length, 1);
  });
});
