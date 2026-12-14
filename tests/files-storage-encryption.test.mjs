import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createFileInfrastructure, readFilesConfiguration } from '../apps/api/src/modules/files/custody/infrastructure/configuration.ts';
import { S3Storage } from '../apps/api/src/modules/files/custody/infrastructure/storage.ts';

// NC3 of the 2026-12-13 audit: object storage can be told to encrypt every object it writes.
const environment = {
  FILES_ENABLED: '1', FILES_SCANNER_PORT: '13311', FILES_DRAFT_QUOTA_BYTES: '1000', FILES_S3_ENDPOINT: 'http://127.0.0.1:18334',
  FILES_S3_REGION: 'us-east-1', FILES_S3_BUCKET: 'foxmind-private', FILES_S3_ACCESS_KEY_ID: 'a'.repeat(32),
  FILES_S3_SECRET_ACCESS_KEY: 'b'.repeat(64), FILES_SCANNER_HOST: '127.0.0.1',
};
function recordingStorage(options) {
  const sent = [];
  const storage = new S3Storage({ send: async command => { sent.push(command.input); return {}; }, destroy() {} },
    'foxmind-private', 1000, 1000, options);
  return { storage, sent };
}

test('NC3 FILES_S3_SERVER_SIDE_ENCRYPTION is optional and only accepts AES256 or aws:kms', () => {
  assert.equal(readFilesConfiguration(environment).infrastructure.serverSideEncryption, undefined);
  for (const mode of ['AES256', 'aws:kms'])
    assert.equal(readFilesConfiguration({ ...environment, FILES_S3_SERVER_SIDE_ENCRYPTION: mode }).infrastructure.serverSideEncryption, mode);
  for (const bad of ['', 'aes256', 'aws:kms:dsse', 'none'])
    assert.throws(() => readFilesConfiguration({ ...environment, FILES_S3_SERVER_SIDE_ENCRYPTION: bad }), { message: 'SERVICE_UNAVAILABLE' }, bad);
});

test('NC3 every write asks for the configured server-side encryption', async () => {
  const { storage, sent } = recordingStorage({ serverSideEncryption: 'AES256' });
  await storage.put(`p4/${randomUUID()}/content`, Buffer.from('bytes'));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].ServerSideEncryption, 'AES256');
});

test('NC3 without the option the write keeps its current shape', async () => {
  const { storage, sent } = recordingStorage();
  await storage.put(`p4/${randomUUID()}/content`, Buffer.from('bytes'));
  assert.equal(Object.hasOwn(sent[0], 'ServerSideEncryption'), false);
});

test('NC3 an invalid mode never builds a storage client', () => {
  assert.throws(() => recordingStorage({ serverSideEncryption: 'none' }), { message: 'SERVICE_UNAVAILABLE' });
  const configuration = readFilesConfiguration({ ...environment, FILES_S3_SERVER_SIDE_ENCRYPTION: 'aws:kms' }).infrastructure;
  const infrastructure = createFileInfrastructure(configuration);
  assert.equal(infrastructure.storage.serverSideEncryption, 'aws:kms');
  infrastructure.close();
});
