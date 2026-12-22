import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import postcss from 'postcss';
import { appStylesheets } from './helpers/global-style-fixture.mjs';

// Controles, diálogos y preferencias que protegía el tema anterior, comprobados en los componentes que los reemplazaron.
const read = path => existsSync(path) ? readFileSync(path, 'utf8') : '';
const componentes = postcss.parse(read('apps/shared-ui/rediseno/componentes.css'));
function rule(selectorPart, property, value) {
  let found = false;
  componentes.walkRules(node => {
    if (!node.selector.includes(selectorPart)) return;
    node.walkDecls(property, declaration => { if (declaration.value === value) found = true; });
  });
  assert.ok(found, `${selectorPart}: ${property}: ${value}`);
}

test('la cascada real empieza por la base y no carga hojas heredadas ni «glass»', () => {
  const sheets = appStylesheets().map(path => path.replaceAll('\\', '/'));
  const index = suffix => sheets.findIndex(path => path.endsWith(suffix));
  assert.ok(index('shared-ui/rediseno/base.css') >= 0);
  assert.ok(index('shared-ui/rediseno/componentes.css') > index('shared-ui/rediseno/base.css'));
  assert.ok(sheets.every(path => !/heredado-/.test(path)), 'las hojas del tema anterior se retiraron');
  assert.ok(sheets.every(path => !/glass\.css$/i.test(path)));
  assert.doesNotMatch(read('apps/web/pages/_app.tsx'), /import\s+['"][^'"]*glass\.css/);
});

test('el renderizador independiente usa la misma cascada que Next', () => {
  const sheets = appStylesheets('apps/p5-preview/main.tsx').map(path => path.replaceAll('\\', '/'));
  assert.ok(sheets.some(path => path.endsWith('shared-ui/rediseno/componentes.css')), 'carga las hojas del producto');
  assert.ok(sheets.every(path => !/glass\.css$/i.test(path)));
});

test('las casillas y los radios no heredan el ancho de los campos de texto', () => {
  rule('.fmr-marca input', 'width', '20px');
  rule('.fmr-marca-caja', 'width', '20px');
  rule('.fmr-entrada', 'width', '100%');
  rule('.fmr-entrada', 'min-height', '44px');
  assert.doesNotMatch(read('apps/shared-ui/rediseno/controles.tsx').match(/export function Marca[\s\S]*?\n\}/)[0], /fmr-entrada/);
});

test('un campo o una casilla deshabilitados se distinguen y conservan su estado', () => {
  rule('.fmr-entrada:disabled', 'opacity', '.6');
  rule('fieldset:disabled .fmr-entrada', 'opacity', '.6');
  rule('.fmr-marca input:disabled', 'cursor', 'not-allowed');
  rule('.fmr-entrada[aria-invalid="true"]', 'border-color', 'var(--fmr-error)');
});

test('los diálogos siguen siendo nativos, centrados, con desplazamiento y título que corta palabras', () => {
  rule('.fmr-dialogo', 'margin', 'auto');
  rule('.fmr-dialogo', 'max-height', 'calc(100dvh - 24px)');
  rule('.fmr-dialogo .fmr-capa-caja', 'max-height', 'calc(100dvh - 24px)');
  assert.match(componentes.toString(), /\.fmr-capa-cuerpo\s*\{[^}]*overflow(?:-y)?:\s*auto/);
  rule('.fmr-icono', 'flex', 'none');
  assert.match(read('apps/shared-ui/rediseno/capas.tsx'), /<dialog/);
});

test('la base respeta el movimiento reducido y ninguna hoja conserva clases del tema anterior', () => {
  assert.match(read('apps/shared-ui/rediseno/base.css'), /prefers-reduced-motion:\s*reduce[\s\S]*animation-duration/);
  for (const path of appStylesheets()) assert.doesNotMatch(read(path), /\.(?:fmr-h-|folder-cover|entry-|classroom-|parity-)/, path);
});

test('la página de archivos se retiró (AU-15)', () => {
  assert.equal(existsSync('apps/web/pages/files.tsx'), false);
});
