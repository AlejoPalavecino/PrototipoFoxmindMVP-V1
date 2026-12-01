import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { testBoundaryFindings } from '../scripts/test-boundaries.mjs';

// D10 of the 2026-11-26 audit (TASK-012 of odd/tasks/audit-closure.md): a module's tests import source and reach other
// modules only through their public.ts. What crosses today is frozen per test file in scripts/test-boundaries-baseline.json
// and only goes down. Two tests stay on the compiled build because they boot the Nest application, whose decorators
// Node's type stripping does not compile.
const baseline = JSON.parse(readFileSync('scripts/test-boundaries-baseline.json', 'utf8'));
const NEST_BOOT = [
  'apps/api/src/modules/files/custody/infrastructure/tests/foxy-storage-startup-close.test.mjs',
  'apps/api/src/modules/foxy/turns/infrastructure/tests/foxy-provider-composition.test.mjs',
];

test('module tests stay within their frozen crossings', () => {
  const counts = {};
  for (const finding of testBoundaryFindings()) { const file = finding.split(' -> ')[0]; counts[file] = (counts[file] ?? 0) + 1; }
  for (const [file, count] of Object.entries(counts))
    assert.ok(count <= (baseline[file] ?? 0), `${file} crosses ${count} times (frozen at ${baseline[file] ?? 0})`);
  assert.deepEqual(counts, baseline, 'a test crosses less now: lower its frozen count');
});

test('only the tests that boot the Nest application import the compiled build', () => {
  const build = [...new Set(testBoundaryFindings().filter(finding => finding.includes(' -> compiled build ')).map(finding => finding.split(' -> ')[0]))];
  assert.deepEqual(build.sort(), NEST_BOOT);
});
