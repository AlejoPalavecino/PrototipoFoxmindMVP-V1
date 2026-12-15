import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withGradingFixture } from './p8-grading-helpers.mjs';

// P4 of the 2026-12-13 audit: the lists of classrooms and activities accept an optional `?limit&cursor`. Without it the
// response is the same as before; with it, pages follow `created_at DESC, id` with a signed cursor scoped to the person.
const stamp = '2026-12-01T10:00:00.123456Z';
const code = error => error?.code;

async function pages(read, limit) {
  const seen = [];
  let cursor = null, guard = 0;
  do {
    const page = await read({ limit, cursor });
    assert.ok(Object.hasOwn(page, 'nextCursor'));
    seen.push(page);
    cursor = page.nextCursor;
  } while (cursor && ++guard < 20);
  return seen;
}

test('classrooms page by created_at and id, ties included, and the unpaged list is unchanged', { timeout: 300000 }, async () => {
  await withGradingFixture(async ({ pool, service, T, S, teacher }) => {
    for (const name of ['Second', 'Third']) await pool.query(`INSERT INTO classrooms(id,updated_at,teacher_id,name,subject,division,academic_year,timezone,cover_key,storage_quota_bytes)
      VALUES($1,now(),$2,$3,'Science','A',2026,'UTC','explore',100000000)`, [randomUUID(), teacher, name]);
    // Every classroom shares one instant, so only the id breaks the tie, and the stamp keeps its microseconds.
    await pool.query('UPDATE classrooms SET created_at=$1 WHERE teacher_id=$2', [stamp, teacher]);
    const whole = await service.mine(T);
    assert.deepEqual(Object.keys(whole), ['teach', 'study'], 'without parameters the shape is the same as before');
    assert.equal(whole.teach.length, 3);
    assert.ok(!JSON.stringify(whole).includes('page_stamp'), 'the page position never reaches the response');
    const paged = await pages(page => service.mine(T, page), 1);
    assert.deepEqual(paged.flatMap(page => page.teach.map(room => room.id)), whole.teach.map(room => room.id));
    assert.equal(paged.length, 3);
    assert.equal(paged.at(-1).nextCursor, null);
    assert.deepEqual(paged[0].teach[0], whole.teach[0], 'a paged item is the same item');
    const cursor = paged[0].nextCursor;
    await assert.rejects(service.mine(S, { limit: 1, cursor }), e => code(e) === 'INVALID_INPUT', 'another person cannot reuse it');
    const [body, signature] = cursor.split('.');
    const edited = Buffer.from(JSON.stringify([teacher, stamp, whole.teach[1].id])).toString('base64url');
    assert.notEqual(edited, body);
    await assert.rejects(service.mine(T, { limit: 1, cursor: `${edited}.${signature}` }), e => code(e) === 'INVALID_INPUT');
    await assert.rejects(service.mine(T, { limit: 1, cursor: body }), e => code(e) === 'INVALID_INPUT', 'an unsigned cursor is rejected');
  });
});

test('activities page within one classroom and role, and the unpaged list is unchanged', { timeout: 300000 }, async () => {
  await withGradingFixture(async ({ pool, service, T, S, room }) => {
    for (let index = 0; index < 3; index++)
      await service.changeActivities(T, room, { revision: (await service.detail(T, room)).revision, operation: { action: 'create', type: 'ASSIGNMENT' } });
    await pool.query('UPDATE activities SET created_at=$1 WHERE classroom_id=$2', [stamp, room]);
    const whole = await service.listActivities(T, room);
    assert.deepEqual(Object.keys(whole), ['revision', 'activities'], 'without parameters the shape is the same as before');
    assert.equal(whole.activities.length, 3);
    assert.ok(!JSON.stringify(whole).includes('page_stamp'), 'the page position never reaches the response');
    const paged = await pages(page => service.listActivities(T, room, page), 2);
    assert.deepEqual(paged.map(page => page.activities.length), [2, 1]);
    assert.deepEqual(paged.flatMap(page => page.activities), whole.activities);
    await assert.rejects(service.listActivities(S, room, { limit: 2, cursor: paged[0].nextCursor }), e => code(e) === 'INVALID_INPUT',
      'a teacher cursor does not page the student list');
    const student = await service.listActivities(S, room, { limit: 50, cursor: null });
    assert.deepEqual(student.activities, [], 'drafts stay out of the student page');
    assert.equal(student.nextCursor, null);
  });
});
