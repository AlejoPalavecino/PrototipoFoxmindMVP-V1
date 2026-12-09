import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withP5Database } from '../scripts/p5-database.mjs';
import { FileStore } from '../.build/api/apps/api/src/modules/files/custody/infrastructure/store.js';
import { ClassroomService } from './helpers/academic-fixture.ts';

// Corte 5 del rediseño, parte 5e.2: cada publicación y respuesta dice si la escribió el docente o un estudiante, y una
// respuesta puede contestar a otra del mismo hilo, nombrando a su autor.
test('PostgreSQL: rol del autor y a quién responde en el muro (5e.2)', { timeout: 120000 }, async () => {
  await withP5Database(async ({ pool, database }) => {
    const teacher = randomUUID(), student = randomUUID(), room = randomUUID(), enrollment = randomUUID();
    for (const [id, first, last, role] of [[teacher, 'Lucía', 'Demo', 'teacher'], [student, 'Ana', 'Alumna', 'student']]) await pool.query(`INSERT INTO users
      (id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
      VALUES($1,now(),$2,$2,$3,$4,'fixture',now(),$5)`, [id, `${id}@example.test`, first, last, role]);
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
    const idOf = async (table, body) => (await pool.query(`SELECT id FROM ${table} WHERE classroom_id=$1 AND body=$2`, [room, body])).rows[0].id;

    await change(T, { action: 'publish', body: 'Traigan una factura' });
    await change(S, { action: 'publish', body: '¿Vale un problema de edades?' });
    const notice = await idOf('wall_posts', 'Traigan una factura'), query = await idOf('wall_posts', '¿Vale un problema de edades?');
    await change(T, { action: 'reply', postId: query, body: 'Sí, sirve.' });
    const answer = await idOf('wall_replies', 'Sí, sirve.');
    await change(S, { action: 'reply', postId: query, body: '¿Y con paréntesis?', replyToId: answer });
    const follow = await idOf('wall_replies', '¿Y con paréntesis?');
    await change(T, { action: 'reply', postId: query, body: 'Vale, mostrá el paso.', replyToId: follow });

    const wall = await service.listWall(S, room);
    const byId = Object.fromEntries(wall.posts.map(post => [post.id, post]));
    assert.equal(byId[notice].authorRole, 'teacher');
    assert.equal(byId[query].authorRole, 'student');
    assert.deepEqual([byId[notice].replyToId, byId[notice].replyToName], [null, null]);
    const thread = (await service.listWallReplies(T, room, query, { limit: 20 })).replies;
    assert.deepEqual(thread.map(reply => [reply.body, reply.authorRole, reply.replyToId, reply.replyToName]), [
      ['Sí, sirve.', 'teacher', null, null],
      ['¿Y con paréntesis?', 'student', answer, 'Lucía Demo'],
      ['Vale, mostrá el paso.', 'teacher', follow, 'Ana Alumna'],
    ]);
    const preview = (await service.wallThread(S, room, query)).post.replies;
    assert.equal(preview[1].replyToName, 'Lucía Demo');

    // Una respuesta de otro hilo, una desconocida o una borrada no se pueden contestar.
    await change(T, { action: 'reply', postId: notice, body: 'Otro hilo' });
    const elsewhere = await idOf('wall_replies', 'Otro hilo');
    await assert.rejects(change(S, { action: 'reply', postId: query, body: 'x', replyToId: elsewhere }), { code: 'FORBIDDEN' });
    await assert.rejects(change(S, { action: 'reply', postId: query, body: 'x', replyToId: randomUUID() }), { code: 'FORBIDDEN' });
    await change(S, { action: 'removeReply', id: follow, confirm: true });
    await assert.rejects(change(T, { action: 'reply', postId: query, body: 'x', replyToId: follow }), { code: 'CONFLICT' });
    // Lo ya respondido conserva a quién contestaba aunque esa respuesta se haya borrado.
    const after = (await service.listWallReplies(T, room, query, { limit: 20 })).replies;
    assert.equal(after[2].replyToName, 'Ana Alumna');
    assert.equal(after[1].body, null);
    assert.equal((await pool.query('SELECT count(*)::int AS n FROM wall_replies WHERE body=$1', ['x'])).rows[0].n, 0);

    // La base rechaza apuntar a una respuesta de otro hilo aunque se escriba directo.
    await assert.rejects(pool.query(`INSERT INTO wall_replies(id,updated_at,post_id,classroom_id,author_id,body,reply_to_id)
      VALUES($1,now(),$2,$3,$4,'directo',$5)`, [randomUUID(), query, room, teacher, elsewhere]), { code: '23503' });
  });
});
