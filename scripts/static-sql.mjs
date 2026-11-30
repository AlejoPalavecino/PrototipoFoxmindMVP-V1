import ts from 'typescript';
import { resolve } from 'node:path';

/**
 * B5 (TASK-008 of odd/tasks/audit-closure.md): the SQL text the API sends that can be known without running it. Static
 * query arguments (literals, templates of literals and same-file literal constants) are returned with their location,
 * so a test can PREPARE each one against a migrated database: a renamed or dropped table or column then fails a test
 * even though TypeScript cannot see inside the string. Templates with run-time fragments are covered by their own
 * database tests.
 */
const QUERY = /(?:\.query|\$queryRawUnsafe|\$executeRawUnsafe)$/u;
export function staticSql(root = process.cwd(), project = 'apps/api/tsconfig.json') {
  const config = ts.getParsedCommandLineOfConfigFile(resolve(root, project), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => { throw new Error('config'); } });
  const found = [];
  for (const fileName of config.fileNames) {
    if (/\.test\.[cm]?tsx?$/u.test(fileName)) continue;
    const source = ts.createSourceFile(fileName, ts.sys.readFile(fileName), ts.ScriptTarget.Latest, true);
    const consts = new Map();
    for (const statement of source.statements) if (ts.isVariableStatement(statement) && statement.declarationList.flags & ts.NodeFlags.Const)
      for (const declaration of statement.declarationList.declarations)
        if (ts.isIdentifier(declaration.name) && declaration.initializer) consts.set(declaration.name.text, declaration.initializer);
    const text = (node, seen = new Set()) => {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
      if (ts.isTemplateExpression(node)) {
        let out = node.head.text;
        for (const span of node.templateSpans) { const part = text(span.expression, seen); if (part === null) return null; out += part + span.literal.text; }
        return out;
      }
      if (ts.isParenthesizedExpression(node)) return text(node.expression, seen);
      if (ts.isIdentifier(node) && consts.has(node.text) && !seen.has(node.text)) { seen.add(node.text); return text(consts.get(node.text), seen); }
      return null;
    };
    const visit = node => {
      if (ts.isCallExpression(node) && QUERY.test(node.expression.getText(source)) && node.arguments[0]) {
        const sql = text(node.arguments[0]);
        if (sql !== null) found.push({ file: fileName.replace(`${resolve(root)}/`, ''), line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, sql });
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return found;
}
