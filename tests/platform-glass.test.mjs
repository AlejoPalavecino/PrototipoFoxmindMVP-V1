import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import postcss from 'postcss';
import { appStylesheets } from './helpers/global-style-fixture.mjs';

// Reglas de controles nativos, diálogos y contenido largo que sobrevivieron al tema anterior.
// Desde la terminación del rediseño viven en las hojas heredado-* (clases fmr-h-*, valores literales).
const read = path => existsSync(path) ? readFileSync(path, 'utf8') : '';
const platform = postcss.parse(read('apps/shared-ui/rediseno/heredado-carpetas.css'));
const academic = read('apps/shared-ui/rediseno/heredado-academico.css');
function rule(selectorPart, property, value) {
  let found = false;
  platform.walkRules(node => {
    if (!node.selector.includes(selectorPart)) return;
    node.walkDecls(property, declaration => { if (declaration.value === value) found = true; });
  });
  assert.ok(found, `${selectorPart}: ${property}: ${value}`);
}

test('la cascada real carga las hojas heredadas después de la base y ninguna hoja «glass»', () => {
  const sheets = appStylesheets().map(path => path.replaceAll('\\', '/'));
  const index = suffix => sheets.findIndex(path => path.endsWith(suffix));
  assert.ok(index('shared-ui/rediseno/base.css') >= 0);
  assert.ok(index('shared-ui/rediseno/heredado-academico.css') > index('shared-ui/rediseno/base.css'));
  assert.ok(index('shared-ui/rediseno/heredado-carpetas.css') > index('shared-ui/rediseno/heredado-academico.css'));
  assert.ok(sheets.every(path => !/glass\.css$/i.test(path)));
  assert.doesNotMatch(read('apps/web/pages/_app.tsx'), /import\s+['"][^'"]*glass\.css/);
});

test('el renderizador independiente usa la misma cascada que Next', () => {
  const sheets = appStylesheets('apps/p5-preview/main.tsx').map(path => path.replaceAll('\\', '/'));
  assert.ok(sheets.some(path => path.endsWith('shared-ui/rediseno/heredado-carpetas.css')), 'carga las hojas del producto');
  assert.ok(sheets.every(path => !/glass\.css$/i.test(path)));
});

test('checkboxes and radios never inherit full-width text input sizing', () => {
  assert.match(academic + platform.toString(), /input:not\(\[type='radio'\]\):not\(\[type='checkbox'\]\)/);
  rule("input[type='checkbox']", 'width', '20px');
  rule("input[type='radio']", 'min-height', '20px');
  rule('.fmr-h-choice', 'min-height', '44px');
  rule('.fmr-h-check', 'flex-direction', 'row');
  rule('textarea', 'resize', 'vertical');
  rule('select', 'font', 'inherit');
  rule('::file-selector-button', 'color', '#202522');
});

test('disabled native text controls retain their state after the shared base rule', () => {
  let baseIndex = -1, disabledIndex = -1;
  const selector = ":is(input:not([type='radio']):not([type='checkbox']), select, textarea)";
  platform.nodes.forEach((node, index) => {
    if (node.type !== 'rule') return;
    if (node.selector.includes(selector) && !node.selector.includes(':disabled')) baseIndex = index;
    if (node.selector.includes(`${selector}:disabled`)) {
      disabledIndex = index;
      assert.ok(node.nodes.some(declaration => declaration.prop === 'background'));
      assert.ok(node.nodes.some(declaration => declaration.prop === 'color'));
    }
  });
  assert.ok(baseIndex >= 0 && disabledIndex > baseIndex, 'Disabled rule must match base specificity and follow it');
});

test('dialogs remain native, centered, scrollable and keyboard-visible', () => {
  rule('.fmr-h-dialog', 'margin', 'auto');
  rule('.fmr-h-dialog', 'overflow-y', 'auto');
  rule('.fmr-h-dialog', 'max-height', 'calc(100dvh - 32px)');
  rule(':focus-visible', 'outline', '3px solid #214fbd');
  assert.doesNotMatch(platform.toString(), /display:\s*(?:block|flex|grid)[^}]*\}[\s\S]*?\.fmr-h-dialog\[open\]/);
  assert.match(read('apps/shared-ui/rediseno/capas.tsx'), /<dialog/);
});

test('academic and dialog subheadings keep a compact hierarchy after the host heading reset', () => {
  for (const [heading, size, weight] of [['h3', '1.15rem', '750'], ['h4', '1rem', '700'], ['h5', '.9375rem', '700']]) {
    for (const scope of ['.fmr-h-main', '.fmr-h-dialog']) {
      rule(`${scope} ${heading}`, 'font-size', size);
      rule(`${scope} ${heading}`, 'font-weight', weight);
    }
  }
  rule('.fmr-h-dialog > header h2', 'min-width', '0');
  rule('.fmr-h-dialog > header h2', 'overflow-wrap', 'anywhere');
});

test('long content, mobile layouts and user accessibility preferences are retained', () => {
  rule('.fmr-h-actions', 'white-space', 'normal');
  rule('.fmr-h-dialog > header', 'min-width', '0');
  assert.match(platform.toString(), /@media\s*\(max-width:\s*600px\)/);
  assert.match(platform.toString(), /prefers-reduced-transparency:\s*reduce/);
  assert.match(platform.toString(), /forced-colors:\s*active/);
  assert.match(platform.toString(), /prefers-reduced-motion:\s*reduce/);
  rule('[aria-invalid', 'border-color', '#8c281c');
  rule(':disabled', 'cursor', 'not-allowed');
});

test('la página de archivos se retiró (AU-15)', () => {
  assert.equal(existsSync('apps/web/pages/files.tsx'), false);
});
