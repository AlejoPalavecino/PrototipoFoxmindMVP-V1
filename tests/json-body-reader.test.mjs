import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { readdirSync, readFileSync } from 'node:fs';
import { JsonBodyError, readJsonBody } from '../apps/api/src/platform/http/json-body.ts';

// D3 of the 2026-11-26 audit (TASK-010 of odd/tasks/audit-closure.md): one bounded JSON body reader, in platform/http.
const policy = { limit: 16, mediaType: /^application\/json$/i, rejectEncoding: true, drainRejectedMediaType: false,
  strictUtf8: true, timeoutMs: 1000, afterFailure: 'resume' };
function request(headers, chunks, { end = true } = {}) {
  const stream = new PassThrough();
  stream.headers = headers;
  queueMicrotask(() => { for (const chunk of chunks) stream.write(chunk); if (end) stream.end(); });
  return stream;
}
const json = { 'content-type': 'application/json' };
const failure = promise => promise.then(() => 'resolved', error => error instanceof JsonBodyError ? error.failure : `other: ${error}`);

test('reads a bounded JSON body and reports each failure by kind', async () => {
  assert.deepEqual(await readJsonBody(request(json, ['{"a":', '1}']), policy), { a: 1 });
  assert.equal(await failure(readJsonBody(request({ 'content-type': 'text/plain' }, ['{}']), policy)), 'media-type');
  assert.equal(await failure(readJsonBody(request({ ...json, 'content-encoding': 'gzip' }, ['{}']), policy)), 'media-type');
  assert.equal(await failure(readJsonBody(request(json, ['{"text":"', 'x'.repeat(32), '"}']), policy)), 'too-large');
  assert.equal(await failure(readJsonBody(request(json, ['{nope']), policy)), 'malformed');
  assert.equal(await failure(readJsonBody(request(json, [Buffer.from([0x22, 0xff, 0x22])]), policy)), 'malformed');
  assert.equal(await readJsonBody(request(json, [Buffer.from([0x22, 0xff, 0x22])]), { ...policy, strictUtf8: false }), '�');
  assert.equal(await failure(readJsonBody(request(json, ['{"a"'], { end: false }), { ...policy, timeoutMs: 20 })), 'timeout');
  assert.equal(await failure(readJsonBody(request(json, []), policy)), 'malformed');
  assert.deepEqual(await readJsonBody(request(json, []), { ...policy, empty: { value: {} } }), {});
  let ended = 0;
  await readJsonBody(request(json, ['{}']), { ...policy, onEnd: () => { ended++; } });
  assert.equal(ended, 1);
});

test('a stream error or abort ends the read as aborted', async () => {
  const stream = request(json, ['{"a"'], { end: false });
  const reading = failure(readJsonBody(stream, policy));
  setImmediate(() => stream.emit('aborted'));
  assert.equal(await reading, 'aborted');
});

// The transport layers read request bytes only through platform/http. Uploads are binary streams with their own
// deadline and rate floor (F8), so their two readers stay listed here.
const BINARY_READERS = ['apps/api/src/modules/files/uploads/presentation/http.ts', 'apps/api/src/modules/study/folders/presentation/uploads/http.ts'];
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = `${directory}/${entry.name}`; // "/" on every platform, like the lists it is compared with
    return entry.isDirectory() ? sources(path) : /\.ts$/u.test(entry.name) && !/\.test\./u.test(entry.name) ? [path] : [];
  });
}
test('no transport layer reads request bytes by itself', () => {
  const readers = sources('apps/api/src').filter(path => /\/(?:presentation|bootstrap)\//u.test(path))
    .filter(path => /\.on\('data'|for await \(const chunk of req/u.test(readFileSync(path, 'utf8')));
  assert.deepEqual(readers.sort(), BINARY_READERS);
});
