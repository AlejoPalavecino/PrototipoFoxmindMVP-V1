import ts from 'typescript';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * B7 of the 2026-11-26 audit: every `${}` in a SQL template must be code, never input. A query template is the first
 * argument of `.query(`, `$queryRawUnsafe(` or `$executeRawUnsafe(`. Each interpolated expression must be:
 *  - static: a literal, a literal conditional, a template of static parts, or a const of this file that is static;
 *  - or typed safe: a string literal, a union of them, a number, a boolean literal, or `SqlFragment`
 *    (src/core/contracts/sql-fragment.ts, re-exported by apps/api/src/platform/database/sql.ts).
 * The argument of `sqlFragment(...)` must itself be static or typed safe, so a fragment cannot wrap input.
 */
const QUERY = /(?:\.query|\$queryRawUnsafe|\$executeRawUnsafe)$/u;

export function inspectSqlInterpolation(program) {
  const checker = program.getTypeChecker(), findings = [];
  const safeType = type => {
    if (type.flags & (ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLike | ts.TypeFlags.BooleanLiteral)) return true;
    if (type.isUnion()) return type.types.every(safeType);
    return type.getProperties().some(property => property.getName() === '__sqlFragment');
  };
  for (const source of program.getSourceFiles()) {
    if (source.isDeclarationFile || /node_modules|\.test\.[cm]?tsx?$/u.test(source.fileName)) continue;
    const consts = new Map();
    for (const statement of source.statements) if (ts.isVariableStatement(statement) && statement.declarationList.flags & ts.NodeFlags.Const)
      for (const declaration of statement.declarationList.declarations)
        if (ts.isIdentifier(declaration.name) && declaration.initializer) consts.set(declaration.name.text, declaration.initializer);
    const allowed = (node, seen = new Set()) => {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isNumericLiteral(node)) return true;
      if (ts.isTaggedTemplateExpression(node) && node.tag.getText(source) === 'String.raw' && ts.isNoSubstitutionTemplateLiteral(node.template)) return true;
      if (ts.isParenthesizedExpression(node)) return allowed(node.expression, seen);
      if (ts.isConditionalExpression(node)) return allowed(node.whenTrue, seen) && allowed(node.whenFalse, seen);
      if (ts.isTemplateExpression(node)) return node.templateSpans.every(span => allowed(span.expression, seen));
      if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) return allowed(node.left, seen) && allowed(node.right, seen);
      if (ts.isIdentifier(node) && consts.has(node.text) && !seen.has(node.text)) { seen.add(node.text); if (allowed(consts.get(node.text), seen)) return true; }
      return safeType(checker.getTypeAtLocation(node));
    };
    const report = (node, kind) => {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
      findings.push(`${kind}: ${source.fileName}:${line + 1} ${node.getText(source).replace(/\s+/gu, ' ').slice(0, 100)}`);
    };
    const visit = node => {
      if (ts.isCallExpression(node)) {
        const callee = node.expression.getText(source), [first] = node.arguments;
        if (QUERY.test(callee) && first && ts.isTemplateExpression(first))
          for (const span of first.templateSpans) if (!allowed(span.expression)) report(span.expression, 'unsafe SQL interpolation');
        if (/(?:^|\.)sqlFragment$/u.test(callee) && first && !allowed(first)) report(first, 'unsafe SQL fragment');
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return findings.sort();
}

export function checkSqlInterpolation(root = process.cwd(), project = 'apps/api/tsconfig.json') {
  const config = ts.getParsedCommandLineOfConfigFile(resolve(root, project), {}, {
    ...ts.sys, onUnRecoverableConfigFileDiagnostic: diagnostic => { throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')); } });
  return inspectSqlInterpolation(ts.createProgram(config.fileNames, config.options))
    .map(finding => finding.replace(`${resolve(root)}/`, ''));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const findings = checkSqlInterpolation();
  if (findings.length) { console.error(findings.join('\n')); console.error(`${findings.length} SQL interpolation finding(s)`); process.exitCode = 1; }
  else console.log('SQL interpolation guard passed');
}
