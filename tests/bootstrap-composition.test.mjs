import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

// D6 of the 2026-11-26 audit (TASK-010 of odd/tasks/audit-closure.md): bootstrap composes. SQL belongs to module
// infrastructure, schedulers to the module that owns the work, and test fixtures to the tests.
const BOOTSTRAP = 'apps/api/src/bootstrap';
const files = readdirSync(BOOTSTRAP, { withFileTypes: true }).filter(entry => entry.isFile() && /\.ts$/u.test(entry.name)
  && !/\.test\./u.test(entry.name)).map(entry => join(BOOTSTRAP, entry.name));
const SQL = /\b(?:SELECT\s+[\w*]|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b/iu;

test('bootstrap holds no SQL text and no raw client calls', () => {
  const findings = [];
  for (const path of files) {
    const text = readFileSync(path, 'utf8'), source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
    if (/\$queryRawUnsafe|\$executeRawUnsafe/u.test(text)) findings.push(`raw client: ${path}`);
    const visit = node => {
      if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node)
        || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) && SQL.test(node.text)) findings.push(`SQL text: ${path}`);
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  assert.deepEqual([...new Set(findings)], []);
});

// Lifecycles that stay in the host, frozen: the AI quota stream samples one open response, and the Foxy recovery,
// identity purge and identity mail loops are host lifecycles of runtimes that own no module of their own yet.
const TIMERS = ['ai-quota-http.ts', 'foxy-runtime.ts', 'identity-controls-purge.ts', 'identity-mail-lifecycle.ts'];
test('bootstrap schedules nothing beyond its frozen lifecycles', () => {
  const timers = files.filter(path => /\bset(?:Interval|Timeout)\(/u.test(readFileSync(path, 'utf8')))
    .map(path => path.slice(BOOTSTRAP.length + 1)).sort();
  assert.deepEqual(timers, TIMERS);
});

test('the academic handler and host take the services grouped by capability, with no fixture branch', () => {
  for (const name of ['academic-http.ts', 'academic-host.ts']) {
    const text = readFileSync(join(BOOTSTRAP, name), 'utf8');
    assert.doesNotMatch(text, /AcademicHttpServices \| ClassroomsHttpOperations|'catalog' in input/u, name);
  }
});
