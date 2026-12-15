import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { errorCode, publicError, sendJson } from './json-response.ts';

function response() {
  return Object.assign(new EventEmitter(), {
    headers: {}, statusCode: 200, writableEnded: false, destroyed: false, ends: 0,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    getHeader(name) { return this.headers[name.toLowerCase()]; },
    end(value) { this.ends++; this.writableEnded = true; this.body = value; },
  });
}

test('sendJson writes JSON once, with extra headers, BigInt as strings and no body for 204', () => {
  const res = response();
  sendJson(res, 409, { error: { code: 'CONFLICT' }, revision: 7n }, { 'Cache-Control': 'no-store' });
  assert.equal(res.statusCode, 409);
  assert.equal(res.headers['content-type'], 'application/json; charset=utf-8');
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.deepEqual(JSON.parse(res.body), { error: { code: 'CONFLICT', requestId: res.headers['x-request-id'] }, revision: '7' });
  sendJson(res, 500, { again: true });
  assert.equal(res.ends, 1); assert.equal(res.statusCode, 409);
  const empty = response();
  sendJson(empty, 204, { ignored: true });
  assert.equal(empty.statusCode, 204); assert.equal(empty.body, undefined); assert.equal(empty.headers['content-type'], undefined);
  const gone = Object.assign(response(), { destroyed: true });
  sendJson(gone, 200, {});
  assert.equal(gone.ends, 0);
});

test('publicError maps known codes, masks unknown ones as the fallback and reads codes defensively', () => {
  const statuses = { INVALID_INPUT: 400, RATE_LIMITED: 429, SERVICE_UNAVAILABLE: 503, INTERNAL_ERROR: 500 };
  assert.deepEqual(publicError({ code: 'RATE_LIMITED' }, statuses), { code: 'RATE_LIMITED', status: 429 });
  assert.deepEqual(publicError(new Error('boom'), statuses), { code: 'SERVICE_UNAVAILABLE', status: 503 });
  assert.deepEqual(publicError({ code: 'SECRET' }, statuses, 'INTERNAL_ERROR'), { code: 'INTERNAL_ERROR', status: 500 });
  assert.deepEqual(publicError({ code: 'toString' }, statuses), { code: 'SERVICE_UNAVAILABLE', status: 503 });
  assert.deepEqual(publicError(null, {}), { code: 'SERVICE_UNAVAILABLE', status: 503 });
  assert.equal(errorCode('text'), ''); assert.equal(errorCode({ code: 7 }), '7');
});

// P1 of the 2026-12-13 audit: every error leaves as `{ error: { code, requestId, details? } }`, with the request id
// taken from (or written to) the `X-Request-Id` header. `quota` also stays at `error.quota` for one version.
test('sendJson gives every error one envelope with the request id of its header', () => {
  const named = response();
  named.setHeader('X-Request-Id', 'req-1');
  sendJson(named, 409, { error: { code: 'CONFLICT' }, revision: 7n });
  assert.deepEqual(JSON.parse(named.body), { error: { code: 'CONFLICT', requestId: 'req-1' }, revision: '7' });

  const bare = response();
  sendJson(bare, 404, { error: { code: 'NOT_FOUND' } });
  const id = bare.headers['x-request-id'];
  assert.match(id, /^[0-9a-f-]{36}$/u, 'a response without the header gets one');
  assert.deepEqual(JSON.parse(bare.body), { error: { code: 'NOT_FOUND', requestId: id } });

  const quota = response();
  quota.setHeader('X-Request-Id', 'req-2');
  sendJson(quota, 429, { error: { code: 'AI_QUOTA_EXHAUSTED', quota: { remaining: 0 } } });
  assert.deepEqual(JSON.parse(quota.body), { error: { code: 'AI_QUOTA_EXHAUSTED', requestId: 'req-2',
    details: { quota: { remaining: 0 } }, quota: { remaining: 0 } } });

  const detailed = response();
  detailed.setHeader('X-Request-Id', 'req-3');
  sendJson(detailed, 422, { error: { code: 'INVALID_INPUT', requestId: 'stale', details: { field: 'title' } } });
  assert.deepEqual(JSON.parse(detailed.body), { error: { code: 'INVALID_INPUT', requestId: 'req-3', details: { field: 'title' } } });

  const success = response();
  sendJson(success, 200, { error: 'not an envelope', items: [] });
  assert.deepEqual(JSON.parse(success.body), { error: 'not an envelope', items: [] }, 'only error envelopes change');
  assert.equal(success.headers['x-request-id'], undefined);
});
