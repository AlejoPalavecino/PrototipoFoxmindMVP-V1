import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { inspectSqlInterpolation, checkSqlInterpolation } from '../scripts/check-sql-interpolation.mjs';

// B7 of the 2026-11-26 audit (TASK-005 of odd/tasks/audit-closure.md): SQL text is code, never input.
const brand = `declare const b: unique symbol; type SqlFragment = string & { readonly __sqlFragment: typeof b };
  declare function sqlFragment(text: string): SqlFragment; declare function sqlIdentifier(name: string): SqlFragment;
  declare const tx: { query(sql: string, ...values: unknown[]): Promise<unknown[]> };`;
function findings(body) {
  const file = '/fixture/query.ts', text = `${brand}\n${body}`;
  const host = ts.createCompilerHost({ strict: true, noEmit: true });
  const read = host.getSourceFile.bind(host);
  host.getSourceFile = (name, version) => name === file ? ts.createSourceFile(file, text, version, true) : read(name, version);
  return inspectSqlInterpolation(ts.createProgram([file], { strict: true, noEmit: true }, host));
}

test('static text, literal unions, numbers and fragments are accepted', () => {
  assert.deepEqual(findings(`
    const columns = 'id,title'; const order = true ? 'ASC' : 'DESC';
    function lock(write: boolean, table: 'a' | 'b', limit: number, extra: SqlFragment) {
      return tx.query(\`SELECT \${columns} FROM \${table} \${extra} ORDER BY id \${order} LIMIT \${limit} \${write ? 'FOR UPDATE' : ''}\`, 1);
    }
    const name = sqlIdentifier(process.argv[2] ?? 'x'); tx.query(\`SELECT * FROM \${name}\`);
    const fixed = sqlFragment(\`a.id=\${columns}\`); tx.query(\`SELECT 1 WHERE \${fixed}\`);`), []);
});

test('input-shaped strings in a query or a fragment are rejected', () => {
  const result = findings(`
    function search(term: string, column: string) {
      tx.query(\`SELECT * FROM users WHERE name='\${term}'\`);
      tx.query(\`SELECT \${column} FROM users\`);
      return sqlFragment(\`name='\${term}'\`);
    }`);
  assert.equal(result.length, 3, result.join('\n'));
  assert.equal(result.filter(line => line.startsWith('unsafe SQL fragment')).length, 1);
});

test('the API passes the guard', { timeout: 120000 }, () => {
  assert.deepEqual(checkSqlInterpolation(), []);
});
