import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withP5Database } from '../scripts/p5-database.mjs';
import { FileStore } from '../.build/api/apps/api/src/modules/files/custody/infrastructure/store.js';
import { ClassroomService } from './helpers/academic-fixture.ts';

// Corte 5 del rediseño, parte 5e.1 (AU-7): sólo el docente fija; una publicación fijada por aula y fijar otra desfija
// la anterior; la fijada encabeza la primera página del muro sin salir de la lista, y borrarla la desfija.
async function setup(pool, database) {
  const teacher = randomUUID(), student = randomUUID(), room = randomUUID(), enrollment = randomUUID();
  for (const id of [teacher, student]) await pool.query(`INSERT INTO users
    (id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
    VALUES($1,now(),$2,$2,'Synthetic','Fixture','fixture',now(),$3)`, [id, `${id}@example.test`, id === student ? 'student' : 'teacher']);
  await pool.query(`INSERT INTO classrooms (id,updated_at,teacher_id,name,subject,division,academic_year,timezone,cover_key,storage_quota_bytes)
    VALUES($1,now(),$2,'Synthetic','Subject','A',2026,'UTC','explore',100000000)`, [room, teacher]);
  await pool.query('INSERT INTO enrollments(id,updated_at,classroom_id,student_id) VALUES($1,now(),$2,$3)', [enrollment, room, student]);
  await pool.query(`INSERT INTO membership_periods(id,updated_at,enrollment_id,classroom_id,entry_method) VALUES($1,now(),$2,$3,'CODE')`, [randomUUID(), enrollment, room]);
  const authenticate = async (_tx, req) => req.actor;
  const files = new FileStore(database, { authenticate, authorize: async () => {} }, 100000000n);
  const service = new ClassroomService({ database, files, authenticate, signingKey: Buffer.alloc(32, 1), deliveryKey: Buffer.alloc(32, 2), classroomQuotaBytes: 100000000n, webOrigin: 'http://127.0.0.1:3005' });
  const T = { actor: teacher }, S = { actor: student };
  const change = async (user, operation) => {
    const { revision } = await service.listWall(user, room);
    return service.changeWall(user, room, { revision, operation });
  };
  const posts = {};
  for (const [name, user, body] of [['notice', T, 'Traigan una factura'], ['other', T, 'Mañana no hay clase'], ['query', S, '¿Vale un problema de edades?']]) {
    await change(user, { action: 'publish', body });
    posts[name] = (await pool.query('SELECT id FROM wall_posts WHERE classroom_id=$1 AND body=$2', [room, body])).rows[0].id;
  }
  return { service, room, T, S, change, posts };
}

test('PostgreSQL: el docente fija una publicación por aula y fijar otra desfija la anterior (AU-7)', { timeout: 120000 }, async () => {
  await withP5Database(async ({ pool, database }) => {
    const { service, room, T, S, change, posts } = await setup(pool, database);
    let wall = await service.listWall(S, room);
    assert.equal(wall.pinned, null);
    assert.ok(wall.posts.every(post => post.pinnedAt === null && post.canPin === false));
    assert.ok((await service.listWall(T, room)).posts.every(post => post.canPin === true));

    await assert.rejects(change(S, { action: 'pin', id: posts.query }), { code: 'FORBIDDEN' });
    await change(T, { action: 'pin', id: posts.notice });
    wall = await service.listWall(S, room);
    assert.equal(wall.pinned.id, posts.notice);
    assert.ok(wall.pinned.pinnedAt);
    assert.equal(wall.posts.find(post => post.id === posts.notice).pinnedAt?.getTime(), wall.pinned.pinnedAt.getTime(), 'la fijada sigue en la lista');

    // Una consulta del estudiante también se puede fijar; la anterior queda desfijada.
    await change(T, { action: 'pin', id: posts.query });
    const pinned = (await pool.query('SELECT id FROM wall_posts WHERE classroom_id=$1 AND pinned_at IS NOT NULL', [room])).rows;
    assert.deepEqual(pinned.map(row => row.id), [posts.query]);
    assert.equal((await service.listWall(T, room)).pinned.id, posts.query);
    assert.equal((await service.wallThread(S, room, posts.query)).post.pinnedAt !== null, true);

    // El filtro por tipo también filtra la fijada; una página con cursor no la repite.
    assert.equal((await service.listWall(S, room, { type: 'NOTICE' })).pinned, null);
    assert.equal((await service.listWall(S, room, { type: 'QUERY' })).pinned.id, posts.query);
    for (let i = 0; i < 10; i++) await change(T, { action: 'publish', body: `Aviso ${i}` });
    const first = await service.listWall(S, room);
    assert.ok(first.nextCursor);
    assert.equal((await service.listWall(S, room, { cursor: first.nextCursor })).pinned, null);

    // Desfijar sólo la fijada; borrarla la desfija.
    await assert.rejects(change(T, { action: 'unpin', id: posts.notice }), { code: 'CONFLICT' });
    await change(T, { action: 'unpin', id: posts.query });
    assert.equal((await service.listWall(T, room)).pinned, null);
    await change(T, { action: 'pin', id: posts.other });
    await change(T, { action: 'removePost', id: posts.other, confirm: true });
    assert.equal((await service.listWall(T, room)).pinned, null);
    assert.equal((await pool.query('SELECT pinned_at FROM wall_posts WHERE id=$1', [posts.other])).rows[0].pinned_at, null);
    await assert.rejects(change(T, { action: 'pin', id: posts.other }), { code: 'CONFLICT' });

    // Revisión vencida, publicación de otra aula y aula archivada.
    const { revision } = await service.listWall(T, room);
    await change(T, { action: 'publish', body: 'Avanza la revisión' });
    await assert.rejects(service.changeWall(T, room, { revision, operation: { action: 'pin', id: posts.notice } }), { code: 'CONFLICT' });
    await assert.rejects(change(T, { action: 'pin', id: randomUUID() }), { code: 'FORBIDDEN' });
    await change(T, { action: 'pin', id: posts.notice });
    await pool.query('UPDATE classrooms SET archived_at=now() WHERE id=$1', [room]);
    await assert.rejects(change(T, { action: 'unpin', id: posts.notice }), { code: 'CONFLICT' });
    wall = await service.listWall(T, room);
    assert.equal(wall.pinned.id, posts.notice, 'el aula archivada sigue mostrando la fijada');
    assert.equal(wall.pinned.canPin, false);
  });
});

test('PostgreSQL: la base rechaza dos publicaciones fijadas en la misma aula (AU-7)', { timeout: 120000 }, async () => {
  await withP5Database(async ({ pool, database }) => {
    const { room, posts } = await setup(pool, database);
    await pool.query('UPDATE wall_posts SET pinned_at=now() WHERE id=$1', [posts.notice]);
    await assert.rejects(pool.query('UPDATE wall_posts SET pinned_at=now() WHERE id=$1', [posts.other]), { code: '23505' });
    assert.equal((await pool.query('SELECT count(*)::int AS n FROM wall_posts WHERE classroom_id=$1 AND pinned_at IS NOT NULL', [room])).rows[0].n, 1);
  });
});
