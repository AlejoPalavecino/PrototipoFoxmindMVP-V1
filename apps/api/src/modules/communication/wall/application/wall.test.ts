import test from 'node:test';
import assert from 'node:assert/strict';
import { WallService } from './wall.ts';
const id = '11111111-1111-4111-8111-111111111111';
function fixture(revision = 1n, author = 'actor') {
 const tx = {}, events: string[] = [];
 const context = { run: async (_: unknown, write: boolean, action: Function) => { assert.equal(write, true); return action(tx, { id: 'actor' }); },
  classroom: async (seen: unknown, _actor: unknown, classroomId: string, write: boolean) => { assert.equal(seen, tx); assert.equal(classroomId, 'room'); assert.equal(write, true); events.push('classroom-lock'); return { revision, teacher_id: 'teacher' }; } };
 const repository = { createPost: async (seen: unknown, input: unknown) => { assert.equal(seen, tx); assert.deepEqual(input, { postId: id, classroomId: 'room', authorId: 'actor', type: 'QUERY', body: 'Question', title: null }); events.push('post'); },
  createWallNotifications: async (seen: unknown, input: unknown) => { assert.equal(seen, tx); assert.deepEqual(input, { classroomId: 'room', event: 'WALL_QUERY', postId: id, replyId: null, actorId: 'actor', recipientId: 'teacher', teacherId: 'teacher' }); events.push('notify'); },
  lockTarget: async (seen: unknown, input: unknown) => { assert.equal(seen, tx); assert.deepEqual(input, { target: 'post', id, classroomId: 'room' }); events.push('target-lock'); return [{ id, author_id: author, removed_at: null }]; },
  editContent: async () => events.push('edit') };
 const advanceRevision = async (seen: unknown, classroomId: string, previous: bigint) => { assert.equal(seen, tx); assert.equal(classroomId, 'room'); assert.equal(previous, 1n); events.push('revision'); return { revision: '2' }; };
 return { events, service: new WallService(context as any, { advanceRevision }, repository as any, {} as any, () => id) };
}
test('wall publishes and creates notification before revision in the same academic transaction', async () => {
 const f = fixture(); assert.deepEqual(await f.service.changeWall({}, 'room', { revision: '1', operation: { action: 'publish', body: 'Question' } }), { revision: '2' });
 assert.deepEqual(f.events, ['classroom-lock', 'post', 'notify', 'revision']);
});
test('stale wall revision prevents post and notification writes', async () => {
 const f = fixture(2n); await assert.rejects(f.service.changeWall({}, 'room', { revision: '1', operation: { action: 'publish', body: 'Question' } }), { code: 'CONFLICT' }); assert.deepEqual(f.events, ['classroom-lock']);
});
test('editing another author is forbidden before persistence or revision', async () => {
 const f = fixture(1n, 'other'); await assert.rejects(f.service.changeWall({}, 'room', { revision: '1', operation: { action: 'editPost', id, body: 'Edit' } }), { code: 'FORBIDDEN' });
 assert.deepEqual(f.events, ['classroom-lock', 'target-lock']);
});

function pinFixture(actor: string, target: { removed_at: Date | null; pinned_at: Date | null }) {
 const events: string[] = [];
 const context = { run: async (_: unknown, _write: boolean, action: Function) => action({}, { id: actor }),
  classroom: async () => { events.push('classroom-lock'); return { revision: 1n, teacher_id: 'teacher' }; } };
 const repository = { lockTarget: async () => { events.push('target-lock'); return [{ id, author_id: 'student', ...target }]; },
  unpinPosts: async (_: unknown, input: unknown) => { assert.deepEqual(input, { classroomId: 'room' }); events.push('unpin'); },
  pinPost: async (_: unknown, input: unknown) => { assert.deepEqual(input, { postId: id }); events.push('pin'); } };
 const advanceRevision = async () => { events.push('revision'); return { revision: '2' }; };
 return { events, service: new WallService(context as any, { advanceRevision }, repository as any, {} as any, () => id) };
}
test('AU-7: pinning first unpins the classroom post, then pins the target, then advances the revision', async () => {
 const f = pinFixture('teacher', { removed_at: null, pinned_at: null });
 assert.deepEqual(await f.service.changeWall({}, 'room', { revision: '1', operation: { action: 'pin', id } }), { revision: '2' });
 assert.deepEqual(f.events, ['classroom-lock', 'target-lock', 'unpin', 'pin', 'revision']);
 const g = pinFixture('teacher', { removed_at: null, pinned_at: new Date() });
 await g.service.changeWall({}, 'room', { revision: '1', operation: { action: 'unpin', id } });
 assert.deepEqual(g.events, ['classroom-lock', 'target-lock', 'unpin', 'revision']);
});
test('AU-7: only the teacher pins; removed posts and unpinning a post that is not pinned conflict', async () => {
 const student = pinFixture('student', { removed_at: null, pinned_at: null });
 await assert.rejects(student.service.changeWall({}, 'room', { revision: '1', operation: { action: 'pin', id } }), { code: 'FORBIDDEN' });
 assert.deepEqual(student.events, ['classroom-lock']);
 const removed = pinFixture('teacher', { removed_at: new Date(), pinned_at: null });
 await assert.rejects(removed.service.changeWall({}, 'room', { revision: '1', operation: { action: 'pin', id } }), { code: 'CONFLICT' });
 const loose = pinFixture('teacher', { removed_at: null, pinned_at: null });
 await assert.rejects(loose.service.changeWall({}, 'room', { revision: '1', operation: { action: 'unpin', id } }), { code: 'CONFLICT' });
 assert.deepEqual(loose.events, ['classroom-lock', 'target-lock']);
 for (const operation of [{ action: 'pin' }, { action: 'pin', id, body: 'x' }, { action: 'unpin', id: 'nope' }])
  await assert.rejects(async () => loose.service.changeWall({}, 'room', { revision: '1', operation }), { code: 'INVALID_INPUT' });
});

function replyFixture(found: { id: string; removed_at: Date | null } | undefined) {
 const events: unknown[] = [];
 const context = { run: async (_: unknown, _write: boolean, action: Function) => action({}, { id: 'student' }),
  classroom: async () => ({ revision: 1n, teacher_id: 'teacher' }) };
 const repository = { lockTarget: async () => [{ id, author_id: 'teacher', removed_at: null, pinned_at: null }],
  findReply: async (_: unknown, input: unknown) => { events.push(['find', input]); return found ? [found] : []; },
  createReply: async (_: unknown, input: { replyToId: string | null }) => { events.push(['reply', input.replyToId]); },
  createWallNotifications: async () => { events.push('notify'); } };
 const advanceRevision = async () => { events.push('revision'); return { revision: '2' }; };
 return { events, service: new WallService(context as any, { advanceRevision }, repository as any, {} as any, () => id) };
}
test('5e.2: a reply names the reply it answers only inside the same thread and only while it stands', async () => {
 const other = '22222222-2222-4222-8222-222222222222';
 const ok = replyFixture({ id: other, removed_at: null });
 await ok.service.changeWall({}, 'room', { revision: '1', operation: { action: 'reply', postId: id, body: 'Sí', replyToId: other } });
 assert.deepEqual(ok.events, [['find', { classroomId: 'room', postId: id, replyId: other }], ['reply', other], 'notify', 'revision']);
 const direct = replyFixture(undefined);
 await direct.service.changeWall({}, 'room', { revision: '1', operation: { action: 'reply', postId: id, body: 'Sí' } });
 assert.deepEqual(direct.events, [['reply', null], 'notify', 'revision']);
 const elsewhere = replyFixture(undefined);
 await assert.rejects(elsewhere.service.changeWall({}, 'room', { revision: '1', operation: { action: 'reply', postId: id, body: 'Sí', replyToId: other } }), { code: 'FORBIDDEN' });
 const removed = replyFixture({ id: other, removed_at: new Date() });
 await assert.rejects(removed.service.changeWall({}, 'room', { revision: '1', operation: { action: 'reply', postId: id, body: 'Sí', replyToId: other } }), { code: 'CONFLICT' });
 assert.equal(removed.events.length, 1, 'nothing is written');
 for (const operation of [{ action: 'reply', postId: id, body: 'Sí', replyToId: 'nope' }, { action: 'reply', postId: id, body: 'Sí', replyToId: null },
  { action: 'publish', body: 'Sí', replyToId: other }])
  await assert.rejects(async () => removed.service.changeWall({}, 'room', { revision: '1', operation }), { code: 'INVALID_INPUT' });
});

import type { WallRepository } from './wall-repository.ts';
import type { Transaction } from '../../../classrooms/public.ts';
function verifyWallTypes(repository: WallRepository, tx: Transaction) {
 repository.lockTarget(tx, { target: 'post', id, classroomId: 'room' });
 // @ts-expect-error SQL fragments cannot select a persistence target.
 repository.lockTarget(tx, { target: 'wall_posts; DROP TABLE notifications', id, classroomId: 'room' });
 // @ts-expect-error Callers cannot choose the target row type.
 repository.lockTarget<{ secret: string }>(tx, { target: 'post', id, classroomId: 'room' });
 // @ts-expect-error The inbox has no persistence API on WallRepository.
 repository.setRead(tx, { notificationId: id, read: true });
}
void verifyWallTypes;
