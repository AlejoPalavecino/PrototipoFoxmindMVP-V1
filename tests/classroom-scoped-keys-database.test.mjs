// NB1 and NB2 of the 2026-12-13 audit: rows that name a classroom can only point at materials, files,
// enrollments and membership periods of that same classroom. Application triggers are switched off on this owned
// database so each insert reaches the foreign keys, which are what this checks. Units and topics of a publication are
// checked on write instead (foxy-publication-repository.test.mjs), because removing them must stay possible.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';

const expected = {
  foxy_publications: [
    ['materials', 'material_id,classroom_id', 'id,classroom_id'],
    ['files', 'file_id,classroom_id', 'id,classroom_id'],
  ],
  student_ai_reports: [['enrollments', 'enrollment_id,classroom_id', 'id,classroom_id']],
  teacher_writing_reports: [
    ['enrollments', 'enrollment_id,classroom_id', 'id,classroom_id'],
    ['membership_periods', 'membership_period_id,enrollment_id,classroom_id', 'id,enrollment_id,classroom_id'],
  ],
};

test('PostgreSQL: NB1 and NB2 classroom-scoped rows cannot point into another classroom', { timeout: 240000 }, async () => {
  await withAgendaDatabase(async ({ pool }) => {
    const sql = async (text, ...values) => (await pool.query(text, values)).rows;
    const keys = await sql(`SELECT c.conrelid::regclass::text AS source, c.confrelid::regclass::text AS target, c.convalidated AS valid,
        (SELECT string_agg(a.attname, ',' ORDER BY k.ord) FROM unnest(c.conkey) WITH ORDINALITY k(num, ord)
          JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=k.num) AS columns,
        (SELECT string_agg(a.attname, ',' ORDER BY k.ord) FROM unnest(c.confkey) WITH ORDINALITY k(num, ord)
          JOIN pg_attribute a ON a.attrelid=c.confrelid AND a.attnum=k.num) AS referenced
      FROM pg_constraint c WHERE c.contype='f' AND c.conrelid::regclass::text = ANY($1)`, Object.keys(expected));
    for (const [source, list] of Object.entries(expected)) for (const [target, columns, referenced] of list) {
      const key = keys.find(row => row.source === source && row.target === target && row.columns === columns);
      assert.ok(key, `${source}(${columns}) -> ${target}`);
      assert.equal(key.referenced, referenced);
      assert.equal(key.valid, true, `${source}(${columns}) is validated`);
    }

    // Behaviour: an analysis report with one classroom's enrollment and another classroom's id.
    const user = async role => {
      const id = randomUUID();
      await sql(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
        VALUES($1,now(),$2,$2,'Ana','Pérez','hash',now(),$3)`, id, `${id}@example.test`, role);
      return id;
    };
    const teacher = await user('teacher'), student = await user('student');
    const room = async () => {
      const id = randomUUID();
      await sql(`INSERT INTO classrooms(id,updated_at,teacher_id,name,subject,division,academic_year,timezone,cover_key,storage_quota_bytes)
        VALUES($1,now(),$2,'Aula','Arte','A',2026,'UTC','explore',100000000)`, id, teacher);
      return id;
    };
    const first = await room(), second = await room(), enrollment = randomUUID();
    await sql('INSERT INTO enrollments(id,updated_at,classroom_id,student_id) VALUES($1,now(),$2,$3)', enrollment, first, student);
    await sql('ALTER TABLE student_ai_reports DISABLE TRIGGER USER');
    const report = classroom => sql(`INSERT INTO student_ai_reports(id,enrollment_id,classroom_id,owner_id,evidence_hash)
      VALUES(gen_random_uuid(),$1,$2,$3,$4)`, enrollment, classroom, teacher, randomUUID());
    await assert.rejects(report(second), error => error.code === '23503', 'a report cannot mix classrooms');
    await report(first);
  });
});
