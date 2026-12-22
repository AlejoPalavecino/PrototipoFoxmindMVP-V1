import test from 'node:test';
import assert from 'node:assert/strict';
import { createClassroomClient } from '../apps/web/src/application/transport/classroom-client.ts';

test('authoring client sends plan, material and instruction files with their own scope and purpose', async () => {
  const calls = [];
  const api = createClassroomClient({ csrfToken: async () => 'fresh', fetch: async (path, options) => {
    calls.push({ path, ...options }); return Response.json({ id: 'file', ready: true });
  } });
  await api.upload('draft', new File(['x'], 'plan.docx'));
  assert.deepEqual(JSON.parse(calls.at(-2).body), { scope: { kind: 'draft', id: 'draft' }, purpose: 'plan', name: 'plan.docx', bytes: 1 });
  assert.equal(calls.at(-1).method, 'PUT');assert.equal(calls.at(-1).headers['X-CSRF-Token'],'fresh');
  await api.uploadClassroom('room', new File(['x'], 'material.zip'), 'material');
  assert.deepEqual(JSON.parse(calls.at(-2).body), { scope: { kind: 'classroom', id: 'room' }, purpose: 'material', name: 'material.zip', bytes: 1 });
  await api.uploadInstruction('room', 'activity', new File(['x'], 'consigna.pdf'));
  assert.deepEqual(JSON.parse(calls.at(-2).body), { scope: { kind: 'classroom', id: 'room' }, purpose: 'instructions', targetId: 'activity', name: 'consigna.pdf', bytes: 1 });
  assert.equal(calls.at(-1).method, 'PUT');
});
