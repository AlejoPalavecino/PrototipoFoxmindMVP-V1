import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// P7 of the 2026-12-13 audit: input is read by each domain's own guards (src/core/domain and the modules' domain
// layers), which keep the public error codes and the order the API checks them in. No schema library is added
// (decision of 2026-12-14, issue #166). Some of these packages arrive as dependencies of other packages, so the rule
// is about the project's own code: none of it imports one. Adding one is a user decision; change this test with it.
const SCHEMA_LIBRARIES = ['zod', '@sinclair/typebox', 'yup', 'ajv', 'joi', 'valibot', 'superstruct', 'io-ts', 'class-validator'];
const ROOTS = ['apps/api/src', 'apps/web/src', 'apps/web/pages', 'apps/shared-ui', 'src'];

function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sources(path);
    return /\.[cm]?[jt]sx?$/u.test(entry.name) ? [path] : [];
  });
}

test('the project code imports no schema validation library', () => {
  const names = SCHEMA_LIBRARIES.map(name => name.replace(/[/.]/gu, '\\$&')).join('|');
  const specifier = new RegExp(`(?:from|import|require)\\s*\\(?\\s*['"](?:${names})(?:/[^'"]*)?['"]`, 'u');
  const offenders = ROOTS.flatMap(sources).filter(path => specifier.test(readFileSync(path, 'utf8')));
  assert.deepEqual(offenders, []);
});
