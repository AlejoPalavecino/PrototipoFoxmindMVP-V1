import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { backupDatabase, openBackupOutput } from '../scripts/database-backup.mjs';

// NC4 of the 2026-12-13 audit: a dump holds every account's data, so it is never world-readable and never replaces a file.
const target = { container: 'synthetic-db', database: 'foxmind', user: 'postgres', docker: 'foxmind-no-such-docker-binary' };

test('NC4 a backup never replaces an existing file, before running any tool', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'foxmind-backup-'));
  try {
    const file = join(directory, 'existing.dump');
    await writeFile(file, 'previous dump');
    await assert.rejects(backupDatabase({ ...target, file }), { message: 'BACKUP_TARGET_EXISTS' });
    assert.equal(await readFile(file, 'utf8'), 'previous dump');
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('NC4 the dump is opened exclusively and, where the platform has modes, only for its owner', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'foxmind-backup-'));
  try {
    const file = join(directory, 'new.dump.partial');
    const output = openBackupOutput(file);
    await new Promise((resolve, reject) => output.on('open', resolve).on('error', reject));
    output.end('bytes');
    await new Promise(resolve => output.on('close', resolve));
    if (process.platform !== 'win32') assert.equal((await stat(file)).mode & 0o777, 0o600);
    const again = openBackupOutput(file);
    await assert.rejects(new Promise((resolve, reject) => again.on('open', resolve).on('error', reject)), { code: 'EEXIST' });
  } finally { await rm(directory, { recursive: true, force: true }); }
});
