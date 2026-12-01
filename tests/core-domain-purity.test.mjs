import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

// D9 of the 2026-11-26 audit (TASK-010 of odd/tasks/audit-closure.md): src/core/domain holds rules without I/O.
// Prompts and provider calls belong to the application layer of the module that uses them; the domain has no async
// function, no provider port and no `.generate(` call.
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sources(path) : /\.tsx?$/u.test(entry.name) && !/\.test\./u.test(entry.name) ? [path] : [];
  });
}

test('src/core/domain has no async functions, provider ports or provider calls', () => {
  const findings = [];
  for (const path of sources('src/core/domain')) {
    const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
    const visit = node => {
      const at = () => `${path}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`;
      if (ts.canHaveModifiers(node) && ts.getModifiers(node)?.some(modifier => modifier.kind === ts.SyntaxKind.AsyncKeyword))
        findings.push(`async function: ${at()}`);
      if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node))
        if (/Provider$/u.test(node.name.text)) findings.push(`provider port ${node.name.text}: ${at()}`);
      if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'generate')
        findings.push(`provider call: ${at()}`);
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  assert.deepEqual(findings, []);
});
