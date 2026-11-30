import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// B9 and B10 of the 2026-11-26 audit (TASK-006 of odd/tasks/audit-closure.md). Applied migrations are never renamed:
// Prisma identifies them by directory name, so renaming would break every existing database. The rules apply to
// migrations from 202611300001 on; the four duplicated prefixes before that are a reviewed, frozen list.
const FIRST_RULED = '202611300001';
const FROZEN_DUPLICATE_PREFIXES = ['202610230001', '202610280001', '202611080001', '202611160001'];
const migrations = readdirSync('prisma/migrations', { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
const prefix = name => name.slice(0, 12);

export function migrationFindings(entries) {
  const findings = [], seen = new Map();
  for (const { name, sql } of entries) {
    if (!/^\d{12}_[a-z0-9_]+$/u.test(name)) findings.push(`${name}: name must be <12-digit prefix>_<snake_case>`);
    const ruled = prefix(name) >= FIRST_RULED;
    if (seen.has(prefix(name)) && (ruled || !FROZEN_DUPLICATE_PREFIXES.includes(prefix(name)))) findings.push(`${name}: prefix already used by ${seen.get(prefix(name))}`);
    seen.set(prefix(name), name);
    if (!ruled) continue;
    // A new CHECK on an existing table goes in NOT VALID and is validated separately, so adding it does not hold
    // an exclusive lock while every row is scanned.
    for (const match of sql.matchAll(/ADD\s+CONSTRAINT\s+(\w+)\s+CHECK\b[^;]*;/giu)) {
      if (!/\bNOT\s+VALID\b/iu.test(match[0])) findings.push(`${name}: CHECK ${match[1]} must be added NOT VALID`);
      else if (!entries.some(other => other.name >= name && new RegExp(`VALIDATE\\s+CONSTRAINT\\s+${match[1]}\\b`, 'iu').test(other.sql)))
        findings.push(`${name}: CHECK ${match[1]} is never validated`);
    }
  }
  return findings;
}

test('applied migrations keep their names; new ones have a unique prefix and add CHECKs NOT VALID then VALIDATE', () => {
  const entries = migrations.map(name => ({ name, sql: readFileSync(`prisma/migrations/${name}/migration.sql`, 'utf8') }));
  assert.deepEqual(migrationFindings(entries), []);
  const duplicated = [...new Set(migrations.map(prefix).filter((value, index, all) => all.indexOf(value) !== index))].sort();
  assert.deepEqual(duplicated, FROZEN_DUPLICATE_PREFIXES, 'the frozen list matches the history exactly');
});

test('the rules reject a reused prefix and a CHECK added without NOT VALID or never validated', () => {
  const findings = migrationFindings([
    { name: '202612010001_one', sql: 'SELECT 1;' },
    { name: '202612010001_two', sql: 'ALTER TABLE t ADD CONSTRAINT direct_check CHECK (x > 0);' },
    { name: '202612010002_three', sql: 'ALTER TABLE t ADD CONSTRAINT lazy_check CHECK (x > 0) NOT VALID;' },
    { name: '202612010003_four', sql: 'ALTER TABLE t ADD CONSTRAINT good_check CHECK (x > 0) NOT VALID; ALTER TABLE t VALIDATE CONSTRAINT good_check;' },
    { name: '202612010004_Bad-Name', sql: '' },
  ]);
  assert.deepEqual(findings, [
    '202612010001_two: prefix already used by 202612010001_one',
    '202612010001_two: CHECK direct_check must be added NOT VALID',
    '202612010002_three: CHECK lazy_check is never validated',
    '202612010004_Bad-Name: name must be <12-digit prefix>_<snake_case>',
  ]);
});
