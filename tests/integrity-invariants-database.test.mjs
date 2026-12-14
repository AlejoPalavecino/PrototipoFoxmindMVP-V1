// NB6 of the 2026-12-13 audit: four states the code already avoids are now refused by the database too.
// NB3 lives in foreign-key-indexes-database.test.mjs, which lists the keys the Foxy purge walks as indexed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';

// Each refusal must come from the new constraint, not from an older rule that happens to reject the same write.
const named = constraint => error => error?.code === '23514' && error.constraint === constraint;

test('PostgreSQL: NB6 invalid wall, agenda and activity states are refused', { timeout: 240000 }, async () => {
  await withAgendaDatabase(async ({ pool }) => {
    const sql = async (text, ...values) => (await pool.query(text, values)).rows;
    const validated = await sql(`SELECT conname FROM pg_constraint WHERE convalidated AND conname = ANY($1) ORDER BY 1`,
      ['activities_rubric_required', 'agenda_events_repeat_weekdays_distinct', 'wall_posts_pinned_not_removed', 'wall_replies_not_self']);
    assert.deepEqual(validated.map(row => row.conname), ['activities_rubric_required', 'agenda_events_repeat_weekdays_distinct',
      'wall_posts_pinned_not_removed', 'wall_replies_not_self']);

    const teacher = randomUUID(), classroom = randomUUID(), post = randomUUID(), reply = randomUUID();
    await sql(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
      VALUES($1,now(),$2,$2,'Ana','Pérez','hash',now(),'teacher')`, teacher, `${teacher}@example.test`);
    await sql(`INSERT INTO classrooms(id,updated_at,teacher_id,name,subject,division,academic_year,timezone,cover_key,storage_quota_bytes)
      VALUES($1,now(),$2,'Aula','Arte','A',2026,'UTC','explore',100000000)`, classroom, teacher);
    for (const table of ['wall_posts', 'wall_replies', 'agenda_events', 'activities']) await sql(`ALTER TABLE ${table} DISABLE TRIGGER USER`);

    // A pinned post cannot be withdrawn while pinned.
    await sql(`INSERT INTO wall_posts(id,updated_at,classroom_id,author_id,type,body,pinned_at) VALUES($1,now(),$2,$3,'NOTICE','Hola',now())`, post, classroom, teacher);
    await assert.rejects(sql('UPDATE wall_posts SET removed_at=now(),removed_by_id=$2 WHERE id=$1', post, teacher), named('wall_posts_pinned_not_removed'));
    await sql('UPDATE wall_posts SET pinned_at=NULL,removed_at=now(),removed_by_id=$2 WHERE id=$1', post, teacher);

    // A reply cannot answer itself.
    await sql(`INSERT INTO wall_replies(id,updated_at,post_id,classroom_id,author_id,body) VALUES($1,now(),$2,$3,$4,'Sí')`, reply, post, classroom, teacher);
    await assert.rejects(sql('UPDATE wall_replies SET reply_to_id=id WHERE id=$1', reply), named('wall_replies_not_self'));

    // Chosen weekdays cannot repeat.
    const event = days => sql(`INSERT INTO agenda_events(id,owner_id,title,description,category,schedule_kind,start_date,
        end_date_exclusive,repeat_kind,repeat_until,repeat_weekdays) VALUES(gen_random_uuid(),$1,'Clase','','CLASS','ALL_DAY','2026-12-14',
        '2026-12-15','CUSTOM','2026-12-28',$2::smallint[])`, teacher, days);
    await assert.rejects(event([1, 3, 1]), named('agenda_events_repeat_weekdays_distinct'));
    await event([1, 3]);

    // An activity graded with a rubric cannot leave draft without one.
    const activity = randomUUID(), unit = randomUUID(), topic = randomUUID();
    await sql("INSERT INTO units(id,updated_at,classroom_id,name,position) VALUES($1,now(),$2,'Unidad',0)", unit, classroom);
    await sql("INSERT INTO topics(id,updated_at,classroom_id,unit_id,name,position) VALUES($1,now(),$2,$3,'Tema',0)", topic, classroom, unit);
    await sql(`INSERT INTO activities(id,updated_at,classroom_id,unit_id,topic_id,type,title,grading_mode,evaluation_rubric)
      VALUES($1,now(),$2,$3,$4,'ASSIGNMENT','Ensayo','RUBRIC','[]'::jsonb)`, activity, classroom, unit, topic);
    const publish = rubric => sql(`UPDATE activities SET status='PUBLISHED',published_at=now(),evaluation_rubric=$2::jsonb WHERE id=$1`,
      activity, JSON.stringify(rubric));
    await assert.rejects(publish([]), named('activities_rubric_required'));
    await publish([{ criterion: 'Argumento', description: 'Sostiene una tesis' }]);
  });
});
