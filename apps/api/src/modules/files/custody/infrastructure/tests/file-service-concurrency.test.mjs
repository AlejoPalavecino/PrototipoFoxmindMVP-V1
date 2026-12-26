import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { FileService, MAX_CONCURRENT_READS, MAX_CONCURRENT_UPLOADS } from '../service.ts';
import { TRANSFER_LIMITS } from '../../../../../platform/http/transfer-gate.ts';

const bytes = Buffer.from('contenido sintetico'), digest = createHash('sha256').update(bytes).digest('hex');
const id = '11111111-1111-4111-8111-111111111111';
const turn = () => new Promise(resolve => setImmediate(resolve));

/** Real service with a synthetic store; storage calls stay open until the test releases them. */
function setup() {
  const gets = [], puts = [];
  const held = list => () => new Promise((resolve, reject) => { list.push({ resolve, reject }); });
  const service = new FileService({
    database: {}, access: { authenticate() {}, authorize() {} }, draftQuotaBytes: 0n, scanner: { async scan() {} },
    storage: { get: held(gets), put: held(puts), async remove() {} },
  });
  const row = phase => ({ id, phase, digest: phase === 'ready' ? digest : null, scanned_digest: digest, validated_digest: digest,
    size_bytes: BigInt(bytes.length), storage_key: `p4/${id}/blob`, extension: 'pdf', original_name: 'apunte.pdf',
    detected_mime_type: 'application/pdf', validation_status: 'APPROVED', scan_status: 'CLEAN', upload_status: 'COMPLETED',
    status: 'COMPLETED', lease_until: null, operation_id: null, deleted_at: null, retired_at: null });
  Object.assign(service.store, {
    transaction: run => run({ query: async () => [] }), now: async () => new Date(),
    loadAuthorized: async (_tx, _request, _id, action) => row(action === 'read' ? 'ready' : 'reserved'),
    load: async () => row('reserved'), lockScope: async () => {},
  });
  return { service, gets, puts };
}

test('two people can read files at the same time', async () => {
  const { service, gets } = setup();
  const reads = [service.read({}, id, 'preview'), service.read({}, id)];
  const settled = Promise.allSettled(reads);
  await turn(); gets.forEach(get => get.resolve(bytes));
  assert.deepEqual((await settled).map(result => result.status), ['fulfilled', 'fulfilled']);
});

test('an upload being processed does not block a read', async () => {
  const { service, gets, puts } = setup();
  const upload = service.receive({}, id, bytes).catch(error => error);
  await turn(); assert.equal(puts.length, 1);
  const read = Promise.allSettled([service.read({}, id)]);
  await turn(); gets.forEach(get => get.resolve(bytes));
  assert.equal((await read)[0].status, 'fulfilled');
  puts[0].reject(new Error('synthetic end')); assert.equal((await upload).code, 'SERVICE_UNAVAILABLE');
});

test('reads keep a ceiling, release it on success or failure, and match the transfer ceiling', async () => {
  assert.equal(MAX_CONCURRENT_READS, TRANSFER_LIMITS.total);
  const { service, gets } = setup();
  const reads = Promise.allSettled(Array.from({ length: MAX_CONCURRENT_READS }, () => service.read({}, id)));
  await turn(); assert.equal(gets.length, MAX_CONCURRENT_READS);
  await assert.rejects(service.read({}, id), { code: 'SERVICE_UNAVAILABLE' });
  assert.equal(gets.length, MAX_CONCURRENT_READS, 'a rejected read never reaches storage');
  gets[0].reject(new Error('synthetic failure')); gets.slice(1).forEach(get => get.resolve(bytes));
  const results = await reads;
  assert.equal(results.filter(result => result.status === 'fulfilled').length, MAX_CONCURRENT_READS - 1);
  const again = Promise.allSettled(Array.from({ length: MAX_CONCURRENT_READS }, () => service.read({}, id)));
  await turn(); gets.slice(MAX_CONCURRENT_READS).forEach(get => get.resolve(bytes));
  assert.ok((await again).every(result => result.status === 'fulfilled'));
});

test('uploads are processed together up to a ceiling, and release it on failure', async () => {
  assert.equal(MAX_CONCURRENT_UPLOADS, 4);
  const { service, puts } = setup();
  const batch = () => Array.from({ length: MAX_CONCURRENT_UPLOADS }, () => service.receive({}, id, bytes).catch(error => error));
  const first = batch();
  await turn(); assert.equal(puts.length, MAX_CONCURRENT_UPLOADS);
  await assert.rejects(service.receive({}, id, bytes), { code: 'SERVICE_UNAVAILABLE' });
  assert.equal(puts.length, MAX_CONCURRENT_UPLOADS, 'a refused upload never reaches storage');
  puts.forEach(put => put.reject(new Error('synthetic end'))); await Promise.all(first);
  const again = batch();
  await turn(); assert.equal(puts.length, MAX_CONCURRENT_UPLOADS * 2);
  puts.slice(MAX_CONCURRENT_UPLOADS).forEach(put => put.reject(new Error('synthetic end'))); await Promise.all(again);
});
