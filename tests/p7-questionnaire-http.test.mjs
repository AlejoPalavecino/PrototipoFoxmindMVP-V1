import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request as httpRequest } from 'node:http';
import { createClassroomsHandler as createAcademicHandler } from '../.build/api/apps/api/src/bootstrap/academic-http.js';
const createClassroomsHandler = flatAcademicHandler(createAcademicHandler);
import { submissionReceipt } from '../.build/api/apps/api/src/modules/participation/attempts/infrastructure/submission-receipt.js';
import { flatAcademicHandler } from './helpers/academic-http-fixture.mjs';
const id = 'a1111111-1111-4111-8111-111111111111';
const headers = { 'content-type': 'application/json', 'x-fixture-csrf': 'valid', 'x-attempt-editor': 'a'.repeat(43), 'x-attempt-epoch': '2' };

test('answer ingress admits writes, enforces exact routes/editor pair/body and preserves prior practical route', async () => {
  const calls = [];
  const service = Object.fromEntries(['saveAttemptAnswer','submitQuestionnaireAttempt','submitPracticalAttempt'].map(name => [name, async (...args) => { calls.push([name, ...args.slice(1)]); return { ok: true }; }]));
  const handler = createClassroomsHandler(service, { admit: async (req, write) => { if (write && req.headers['x-fixture-csrf'] !== 'valid') throw Error('deny'); } });
  const server = createServer((req, res) => handler(req, res, () => { res.statusCode = 404; res.end(); }));
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const root = `http://127.0.0.1:${server.address().port}/classrooms/${id}/attempts/${id}`;
  const post = (leaf, body, h = headers) => fetch(`${root}/${leaf}`, { method: 'POST', headers: h, body: JSON.stringify(body) });
  const draft = { revision: '1', questionId: id, text: '  Line one\nLine two 😀 ', optionIds: [] };
  try {
    assert.equal((await post('answer', draft)).status, 200); assert.deepEqual(calls.at(-1), ['saveAttemptAnswer', id, id, draft]);
    assert.equal((await post('submit-answers', { revision: '2', confirm: true, confirmIncomplete: true })).status, 200);
    assert.equal(calls.at(-1)[0], 'submitQuestionnaireAttempt');
    assert.equal((await post('submit-practical', { revision: '3', confirm: true })).status, 200); assert.equal(calls.at(-1)[0], 'submitPracticalAttempt');
    const count = calls.length;
    for (const [leaf, body, h] of [['answer', { ...draft, owner: id }], ['answer', draft, { ...headers, 'x-attempt-editor': 'bad' }],
      ['answer', draft, { 'content-type': 'application/json', 'x-fixture-csrf': 'valid' }],
      ['submit-answers', { revision: '1', confirm: true }], ['submit-answers', { revision: '1', confirm: true, confirmIncomplete: true, submittedAt: '2000-01-01' }]])
      assert.equal((await post(leaf, body, h)).status, 400);
    assert.equal((await post('answer', draft, { ...headers, 'x-fixture-csrf': 'no' })).status, 403);
    assert.equal((await post('answer?bad=1', draft)).status, 400);
    assert.equal((await fetch(root + '/answer')).status, 404); assert.equal(calls.length, count);
  } finally { server.closeAllConnections(); await new Promise(r => server.close(r)); }
});

test('questionnaire timestamp is complete JSON receipt, not request start or client time', async () => {
  const handler = createClassroomsHandler({ submitQuestionnaireAttempt: async (req, _room, _attempt, body) => ({ receivedAt: +submissionReceipt(req), body }) }, { admit: async () => {} });
  const server = createServer((req, res) => handler(req, res, () => { res.statusCode = 404; res.end(); }));
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  try {
    const start = Date.now(); let completed;
    const result = await new Promise((resolve, reject) => {
      const req = httpRequest(`http://127.0.0.1:${server.address().port}/classrooms/${id}/attempts/${id}/submit-answers`,
        { method: 'POST', headers: { ...headers, 'x-submitted-at': '2000-01-01' } }, res => {
          const parts = []; res.on('data', c => parts.push(c)); res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(Buffer.concat(parts)) }));
        });
      req.on('error', reject); req.write('{"revision":"1",');
      setTimeout(() => { completed = Date.now(); req.end('"confirm":true,"confirmIncomplete":true}'); }, 75);
    });
    assert.equal(result.status, 200); assert.ok(result.body.receivedAt >= completed); assert.ok(result.body.receivedAt - start >= 70);
    assert.deepEqual(result.body.body, { revision: '1', confirm: true, confirmIncomplete: true });
  } finally { server.closeAllConnections(); await new Promise(r => server.close(r)); }
});
