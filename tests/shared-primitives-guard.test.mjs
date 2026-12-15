import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// D14 of the 2026-11-26 audit (TASK-010 of odd/tasks/audit-closure.md): one transaction adapter, one plain-object
// check and one coded-error base, instead of a copy per module.
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = `${directory}/${entry.name}`; // "/" on every platform, like the lists it is compared with
    return entry.isDirectory() ? sources(path) : /\.tsx?$/u.test(entry.name) && !/\.test\./u.test(entry.name) ? [path] : [];
  });
}
const files = ['apps/api/src', 'src/core'].flatMap(sources).map(path => [path, readFileSync(path, 'utf8')]);
const SHARED = new Set(['src/core/contracts/sql.ts', 'src/core/domain/shared/record.ts', 'src/core/domain/shared/coded-error.ts']);
const matches = pattern => files.filter(([path, text]) => !SHARED.has(path) && pattern.test(text)).map(([path]) => path).sort();

test('raw clients become a SqlTransaction only through sqlTransaction()', () => {
  assert.deepEqual(matches(/query:\s*(?:<\w+>)?\(\s*\w+(?::\s*string)?,\s*\.\.\.\w+(?::\s*unknown\[\])?\)\s*=>\s*\w+\.\$queryRawUnsafe/u), []);
});

test('the plain-object check lives only in src/core/domain/shared/record.ts', () => {
  assert.deepEqual(matches(/typeof (\w+) !== 'object' \|\| Array\.isArray\(\1\)|typeof (\w+) ?=== ?'object' && !Array\.isArray\(\2\)/u), []);
});

// Errors that extend Error directly. A coded module error extends CodedError (src/core/domain/shared/coded-error.ts);
// these keep their own shape: identity's rejection and its two mirrors carry an HTTP status, the outbox and PDF guards
// are internal, and the client and AI errors carry response details. The list only shrinks.
const DIRECT_ERRORS = [
  // A private sentinel that unwinds one account's erasure step.
  'apps/api/src/modules/identity/accounts/infrastructure/account-erasure.ts',
  'apps/api/src/modules/classrooms/access/infrastructure/errors.ts',
  'apps/api/src/modules/files/custody/application/identity-error.ts',
  'apps/api/src/modules/files/custody/infrastructure/document-text/pdf-inflate-guard.ts',
  'apps/api/src/modules/files/domain/policy.ts',
  'apps/api/src/modules/foxy/conversations/infrastructure/conversation-repository.ts',
  'apps/api/src/modules/identity/domain/errors.ts',
  'apps/api/src/modules/identity/domain/security/errors.ts',
  'apps/api/src/modules/identity/mail-delivery/infrastructure/outbox/crypto.ts',
  'apps/api/src/platform/configuration.ts',
  'apps/api/src/platform/http/json-body.ts',
  'src/core/contracts/academic-client.ts',
  'src/core/contracts/ai-error.ts',
  'src/core/contracts/client-error.ts',
];
test('module errors extend CodedError; the frozen list of direct Error subclasses does not grow', () => {
  assert.deepEqual(matches(/class \w+ extends Error\b/u), [...DIRECT_ERRORS].sort());
});
