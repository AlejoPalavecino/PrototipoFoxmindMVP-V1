import ts from 'typescript';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

/**
 * D8 of the 2026-11-26 audit: cyclomatic complexity per function, counted on the TypeScript AST. One plus each branch:
 * `if`, `?:`, `case`, loops, `catch`, `&&`, `||` and `??` (also their assignment forms). Nested functions count apart.
 */
const ROOTS = ['apps/api/src', 'src/core'];
const BRANCHES = new Set([ts.SyntaxKind.IfStatement, ts.SyntaxKind.ConditionalExpression, ts.SyntaxKind.CaseClause,
  ts.SyntaxKind.ForStatement, ts.SyntaxKind.ForInStatement, ts.SyntaxKind.ForOfStatement, ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.DoStatement, ts.SyntaxKind.CatchClause]);
const LOGICAL = new Set([ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.AmpersandAmpersandEqualsToken, ts.SyntaxKind.BarBarEqualsToken, ts.SyntaxKind.QuestionQuestionEqualsToken]);
const isFunction = node => ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node)
  || ts.isMethodDeclaration(node) || ts.isConstructorDeclaration(node) || ts.isGetAccessorDeclaration(node) || ts.isSetAccessorDeclaration(node);

function nameOf(node, source) {
  if (node.name && !ts.isComputedPropertyName(node.name)) return node.name.getText(source);
  const parent = node.parent;
  if (parent && (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent) || ts.isPropertyDeclaration(parent)) && parent.name)
    return parent.name.getText(source);
  return '<anonymous>';
}
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sources(path) : /\.tsx?$/u.test(entry.name) && !/\.test\./u.test(entry.name) && !/\.d\.ts$/u.test(entry.name) ? [path] : [];
  });
}
export function complexity(root = process.cwd()) {
  const results = [];
  for (const path of ROOTS.flatMap(directory => sources(resolve(root, directory)))) {
    const file = relative(root, path).replaceAll('\\', '/');
    const source = ts.createSourceFile(file, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
    const measure = fn => {
      let count = 1;
      const walk = node => {
        if (node !== fn && isFunction(node)) return;
        if (BRANCHES.has(node.kind)) count++;
        if (ts.isBinaryExpression(node) && LOGICAL.has(node.operatorToken.kind)) count++;
        ts.forEachChild(node, walk);
      };
      ts.forEachChild(fn, walk);
      return count;
    };
    const visit = node => {
      if (isFunction(node)) results.push({ file, name: nameOf(node, source), line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, complexity: measure(node) });
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return results;
}
