import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';

// B4 of the 2026-11-26 audit (TASK-007 of odd/tasks/audit-closure.md): the linked classroom of a study folder is a
// column with a foreign key, derived from the folder document in the same statement.
test('PostgreSQL: the linked classroom backfills tolerantly, follows the document and needs an existing classroom', { timeout: 180000 }, async () => {
  await withAgendaDatabase(async ({ pool }) => {
    const sql = async (text, ...values) => (await pool.query(text, values)).rows;
    const owner = randomUUID(), teacher = randomUUID(), room = randomUUID();
    for (const [id, role] of [[owner, 'student'], [teacher, 'teacher']]) await sql(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
      VALUES($1,now(),$2,$2,'Ana','Pérez','hash',now(),$3)`, id, `${id}@example.test`, role);
    await sql(`INSERT INTO classrooms(id,updated_at,teacher_id,name,subject,division,academic_year,timezone,cover_key,storage_quota_bytes)
      VALUES($1,now(),$2,'Aula','Arte','A',2026,'UTC','explore',100000000)`, room, teacher);
    const state = link => JSON.stringify({ version: '1', fields: { name: 'Carpeta', linkedClassroomId: link } });

    // Back to the schema before the migration, with documents written the old way. The F2 sharing trigger came later
    // and reads the column, so it goes too; this test only covers what the B4 migration builds.
    await sql(`DROP TRIGGER study_folder_linked_classroom ON study_folders; DROP TRIGGER study_strategy_folder_change ON study_folders;
      DROP TRIGGER study_progress_share_folder_change ON study_folders;
      ALTER TABLE study_folders DROP COLUMN linked_classroom_id`);
    const folders = { valid: room.toUpperCase(), dangling: randomUUID(), malformed: 'not-a-classroom', none: null };
    const ids = {};
    for (const [name, link] of Object.entries(folders)) {
      ids[name] = randomUUID();
      await sql(`INSERT INTO study_folders(id,owner_id,status,state) VALUES($1,$2,'ACTIVE',$3::jsonb)`, ids[name], owner, state(link));
    }
    ids.bare = randomUUID();
    await sql(`INSERT INTO study_folders(id,owner_id,status,state) VALUES($1,$2,'DRAFT',jsonb_build_object('version','1'))`, ids.bare, owner);
    await pool.query(await readFile('prisma/migrations/202611300002_study_linked_classroom/migration.sql', 'utf8'));

    const read = async id => (await sql(`SELECT linked_classroom_id::text AS column, state #>> '{fields,linkedClassroomId}' AS document FROM study_folders WHERE id=$1`, id))[0];
    assert.deepEqual(await read(ids.valid), { column: room, document: room.toUpperCase() }, 'a valid link is kept');
    assert.deepEqual(await read(ids.dangling), { column: null, document: null }, 'a link to a missing classroom is cleared');
    assert.deepEqual(await read(ids.malformed), { column: null, document: null }, 'a malformed link is cleared');
    assert.deepEqual(await read(ids.none), { column: null, document: null });
    assert.deepEqual(await read(ids.bare), { column: null, document: null }, 'a draft without fields is untouched');

    // From now on the column follows the document in the same statement.
    await sql(`UPDATE study_folders SET state=jsonb_set(state,'{fields,linkedClassroomId}','null'::jsonb) WHERE id=$1`, ids.valid);
    assert.equal((await read(ids.valid)).column, null);
    await sql(`UPDATE study_folders SET state=jsonb_set(state,'{fields,linkedClassroomId}',to_jsonb($2::text)) WHERE id=$1`, ids.valid, room);
    assert.equal((await read(ids.valid)).column, room);
    await sql(`UPDATE study_folders SET linked_classroom_id=NULL WHERE id=$1`, ids.valid);
    assert.equal((await read(ids.valid)).column, room, 'a direct write to the column is overridden by the document');
    await assert.rejects(sql(`INSERT INTO study_folders(id,owner_id,status,state) VALUES($1,$2,'ACTIVE',$3::jsonb)`, randomUUID(), owner, state(randomUUID())),
      { code: '23503' }, 'a missing classroom violates the foreign key');
    await assert.rejects(sql(`INSERT INTO study_folders(id,owner_id,status,state) VALUES($1,$2,'ACTIVE',$3::jsonb)`, randomUUID(), owner, state('abc')),
      { code: '23514' }, 'a malformed link is rejected');
  });
});
