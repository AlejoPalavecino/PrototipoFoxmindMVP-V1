import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { complexity } from '../scripts/complexity.mjs';
import { commandedFolderStatus, createdFolderStatus, folderAcceptsCommand, patchedFolderStatus }
  from '../apps/api/src/modules/study/domain/folder-status.ts';

// D8 of the 2026-11-26 audit (TASK-012 of odd/tasks/audit-closure.md): no function goes over a cyclomatic complexity of
// 30. The functions already over it are frozen in scripts/complexity-baseline.json at their current value; an entry
// can only go down, and leaves the file once it is at 30 or less.
const CAP = 30;
const baseline = JSON.parse(readFileSync('scripts/complexity-baseline.json', 'utf8'));

test('no function goes over the complexity cap outside the frozen baseline', () => {
  const over = complexity().filter(entry => entry.complexity > CAP);
  const pending = [...baseline], unexpected = [];
  for (const entry of over) {
    const index = pending.findIndex(frozen => frozen.file === entry.file && frozen.name === entry.name && entry.complexity <= frozen.complexity);
    if (index < 0) unexpected.push(`${entry.file}:${entry.line} ${entry.name} (${entry.complexity})`);
    else pending.splice(index, 1);
  }
  assert.deepEqual(unexpected, [], `over ${CAP}: split these functions`);
  assert.deepEqual(pending, [], 'these baseline entries are at the cap or gone: remove them');
});

test('runStudy is split by phase and no part is over the cap', () => {
  const engine = complexity().filter(entry => entry.file.endsWith('study/generation/application/study-engine.ts'));
  assert.ok(engine.some(entry => entry.name === 'runStudy'));
  assert.ok(engine.every(entry => entry.complexity <= CAP), JSON.stringify(engine.filter(entry => entry.complexity > CAP)));
});

test('the study folder state machine lives in one place', () => {
  assert.equal(createdFolderStatus(undefined), 'DRAFT');
  assert.throws(() => createdFolderStatus('ARCHIVED'), { code: 'INVALID_INPUT' });
  assert.equal(patchedFolderStatus('DRAFT', 'ACTIVE'), 'ACTIVE');
  assert.equal(patchedFolderStatus('ARCHIVED', 'ACTIVE'), 'ACTIVE');
  assert.throws(() => patchedFolderStatus('ACTIVE', 'DRAFT'), { code: 'CONFLICT' });
  assert.throws(() => patchedFolderStatus('ARCHIVED', undefined), { code: 'CONFLICT' });
  assert.throws(() => patchedFolderStatus('ACTIVE', 'DELETED'), { code: 'INVALID_INPUT' });
  assert.equal(folderAcceptsCommand('ARCHIVED', 'ARCHIVE'), false);
  assert.equal(folderAcceptsCommand('ARCHIVED', 'REACTIVATE'), true);
  assert.deepEqual(['CONFIRM_FOLDER', 'ARCHIVE', 'DELETE', 'REACTIVATE'].map(commandedFolderStatus), ['ACTIVE', 'ARCHIVED', 'DELETED', 'ACTIVE']);
  const sources = ['service.ts', 'commands.ts'].map(name => readFileSync(`apps/api/src/modules/study/folders/application/${name}`, 'utf8')).join('\n');
  // Transitions and guards go through folder-status.ts; reacting to the new status (cancelling Agenda) stays here.
  assert.doesNotMatch(sources, /(?:r|row)\.status === 'ARCHIVED'|r\.status = '/u);
});
