import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchCsrfToken, fetchJson, readErrorEnvelope, tokenFromSource, withTimeout } from '../src/core/http/request.ts';

class Failure extends Error {
  constructor(status, code, body) { super(String(code)); this.status = status; this.code = code; this.body = body; }
}
const failure = (status, code, body) => new Failure(status, code, body);
const signal = new AbortController().signal;

test('withTimeout joins the caller signal and the deadline', async () => {
  const caller = new AbortController();
  const joined = withTimeout(caller.signal, 60000);
  assert.equal(joined.aborted, false);
  caller.abort();
  assert.equal(joined.aborted, true);
  assert.equal(withTimeout(undefined, 1).aborted, false);
  const short = withTimeout(undefined, 1);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(short.aborted, true);
});

test('readErrorEnvelope keeps only a string code and the quota detail', () => {
  assert.deepEqual(readErrorEnvelope({ error: { code: 'X', quota: { a: 1 } } }), { code: 'X', quota: { a: 1 } });
  assert.deepEqual(readErrorEnvelope({ error: { code: 7 } }), { code: undefined, quota: undefined });
  assert.deepEqual(readErrorEnvelope(null), { code: undefined, quota: undefined });
});

test('fetchJson sends same-origin no-store requests and returns the JSON body', async () => {
  let seen;
  const body = await fetchJson(async (url, init) => { seen = { url, init }; return Response.json({ ok: 1 }); },
    '/api/v1/x', { method: 'POST', headers: { a: 'b' } }, { signal, failure });
  assert.deepEqual(body, { ok: 1 });
  assert.equal(seen.url, '/api/v1/x');
  assert.equal(seen.init.credentials, 'same-origin');
  assert.equal(seen.init.cache, 'no-store');
  assert.equal(seen.init.signal, signal);
  assert.equal(seen.init.method, 'POST');
});

test('fetchJson maps error envelopes, malformed bodies and 204 replies', async () => {
  await assert.rejects(fetchJson(async () => Response.json({ error: { code: 'FORBIDDEN', quota: 1 } }, { status: 403 }), '/x', {}, { signal, failure }),
    { status: 403, code: 'FORBIDDEN' });
  await assert.rejects(fetchJson(async () => Response.json({}, { status: 500 }), '/x', {}, { signal, failure }),
    { status: 500, code: undefined });
  await assert.rejects(fetchJson(async () => new Response('<html>', { status: 200 }), '/x', {}, { signal, failure }),
    { status: 503, code: 'SERVICE_UNAVAILABLE' });
  await assert.rejects(fetchJson(async () => new Response(null, { status: 204 }), '/x', {}, { signal, failure }),
    { status: 503, code: 'SERVICE_UNAVAILABLE' });
  assert.equal(await fetchJson(async () => new Response(null, { status: 204 }), '/x', {}, { signal, failure, allowNoContent: true }), undefined);
});

test('fetchJson lets network errors and aborts propagate unchanged', async () => {
  const offline = new TypeError('offline');
  await assert.rejects(fetchJson(async () => { throw offline; }, '/x', {}, { signal, failure }), error => error === offline);
});

test('fetchCsrfToken reads the token and rejects a reply without one', async () => {
  const options = { signal, failure };
  assert.equal(await fetchCsrfToken(async url => { assert.equal(url, '/api/v1/auth/csrf'); return Response.json({ csrfToken: 't' }); }, options), 't');
  await assert.rejects(fetchCsrfToken(async () => Response.json({}), options), { status: 503, code: 'SERVICE_UNAVAILABLE' });
  await assert.rejects(fetchCsrfToken(async () => Response.json({ error: { code: 'AUTH_REQUIRED' } }, { status: 401 }), options),
    { status: 401, code: 'AUTH_REQUIRED' });
});

test('tokenFromSource maps source failures but never an abort', async () => {
  assert.equal(await tokenFromSource({ token: async () => 'shared', invalidate() {} }, signal, failure), 'shared');
  const coded = { token: async () => { throw Object.assign(new Error('x'), { code: 'AUTH_REQUIRED', status: 401 }); }, invalidate() {} };
  await assert.rejects(tokenFromSource(coded, signal, failure), { status: 401, code: 'AUTH_REQUIRED' });
  const plain = { token: async () => { throw new Error('boom'); }, invalidate() {} };
  await assert.rejects(tokenFromSource(plain, signal, failure), { status: 503, code: undefined });
  const controller = new AbortController();
  controller.abort();
  const reason = new Error('aborted');
  await assert.rejects(tokenFromSource({ token: async () => { throw reason; }, invalidate() {} }, controller.signal, failure), error => error === reason);
});
