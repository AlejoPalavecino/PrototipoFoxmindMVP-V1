import ts from 'typescript';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * B5 (TASK-008 of odd/tasks/audit-closure.md): the SQL text the API sends that can be known without running it. Static
 * query arguments (literals, templates of literals and same-file literal constants) are returned with their location,
 * so a test can PREPARE each one against a migrated database: a renamed or dropped table or column then fails a test
 * even though TypeScript cannot see inside the string. Templates with run-time fragments are covered by their own
 * database tests.
 *
 * D1 (TASK-009): the `sql` tag, `sqlFragment`, `sqlIdentifier` and the classroom access builders are evaluated with
 * their real implementation when every argument is static, so moving SQL into those fragments keeps it covered.
 * `dynamic` lists the query calls whose text is not static, so a test can freeze their number.
 */
const QUERY = /(?:\.query|\$queryRawUnsafe|\$executeRawUnsafe)$/u;
const MODULES = ['src/core/contracts/sql-fragment.ts', 'apps/api/src/modules/classrooms/access/application/access-sql.ts'];
const NAMES = ['sql', 'sqlFragment', 'sqlIdentifier', 'taughtBy', 'taughtClassroomExists', 'taughtClassroomRow', 'teacherOf',
  'currentPeriodJoin', 'currentEnrollment', 'studiedClassroomExists'];

export async function staticSqlReport(root = process.cwd(), project = 'apps/api/tsconfig.json') {
  const builders = {};
  for (const path of MODULES) Object.assign(builders, await import(pathToFileURL(resolve(root, path)).href));
  const config = ts.getParsedCommandLineOfConfigFile(resolve(root, project), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => { throw new Error('config'); } });
  const found = [], dynamic = [];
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
      if (ts.isIdentifier(node) && consts.has(node.text) && !seen.has(node.text)) { seen.add(node.text); return text(consts.get(node.text), new Set(seen)); }
      if (ts.isTaggedTemplateExpression(node) && ts.isIdentifier(node.tag) && node.tag.text === 'sql') return text(node.template, seen);
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && NAMES.includes(node.expression.text)) {
        const args = node.arguments.map(argument => text(argument, seen));
        return args.includes(null) ? null : String(builders[node.expression.text](...args));
      }
      return null;
    };
    const visit = node => {
      if (ts.isCallExpression(node) && QUERY.test(node.expression.getText(source)) && node.arguments[0]) {
        const sql = text(node.arguments[0]);
        const at = { file: fileName.replace(`${resolve(root)}/`, ''), line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1 };
        if (sql !== null) found.push({ ...at, sql }); else dynamic.push(at);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return { found, dynamic };
}

export async function staticSql(root, project) {
  return (await staticSqlReport(root, project)).found;
}
