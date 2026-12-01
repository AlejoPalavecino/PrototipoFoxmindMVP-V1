import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// D7 of the 2026-11-26 audit (TASK-011 of odd/tasks/audit-closure.md): the application layer receives a typed
// RequestContext (src/core/contracts/request-context.ts), not `request: unknown`, and nothing keeps a side table keyed by
// the request.
// Every module is converted: the count is zero everywhere. The domain ports in src/core/domain keep `request: unknown`,
// because the domain does not import contracts; their implementations type the parameter as RequestContext.
const BASELINE = {};
const UNTYPED = /\b(?:request|req)\s*:\s*unknown\b/gu;
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sources(path) : /\.ts$/u.test(entry.name) && !/\.test\./u.test(entry.name) ? [path] : [];
  });
}

test('application layers take a RequestContext; the untyped count per module only goes down', () => {
  const counts = {};
  for (const module of readdirSync('apps/api/src/modules')) {
    const count = sources(join('apps/api/src/modules', module)).filter(path => /\/application\//u.test(path))
      .reduce((total, path) => total + (readFileSync(path, 'utf8').match(UNTYPED)?.length ?? 0), 0);
    if (count) counts[module] = count;
  }
  for (const [module, count] of Object.entries(counts))
    assert.ok(count <= (BASELINE[module] ?? 0), `${module} has ${count} untyped requests (frozen at ${BASELINE[module] ?? 0})`);
  assert.deepEqual(counts, BASELINE, 'a module went down: lower its frozen count');
});

// The two side tables that were keyed by the request now travel on it as RequestContext fields.
test('the submission receipt and the admitted account travel on the request, not in a WeakMap', () => {
  for (const path of ['apps/api/src/modules/participation/attempts/infrastructure/submission-receipt.ts', 'apps/api/src/bootstrap/files-host.ts'])
    assert.doesNotMatch(readFileSync(path, 'utf8'), /WeakMap/u, path);
});
