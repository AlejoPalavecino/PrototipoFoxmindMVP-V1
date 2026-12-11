import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { appStylesheets } from './helpers/global-style-fixture.mjs';

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const sheet = name => { const path = appStylesheets().find(item => item.endsWith(name)); assert.ok(path, `${name} debe formar parte de la cascada real`); return readFileSync(path, 'utf8'); };
const token = (css, name) => css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];

test('barra: la hoja de la barra Expedición se retiró con el menú anterior (16c)', () => {
  assert.equal(existsSync('apps/web/src/application/navigation/styles/expedition-navigation.css'), false);
  assert.ok(!appStylesheets().some(item => item.endsWith('expedition-navigation.css')), 'fuera de la cascada');
});

test('barra: los colores sobre el lago son legibles y el foco se ve', () => {
  const tokens = sheet('expedition-tokens.css');
  const lake = token(tokens, '--xp-lake');
  assert.ok(contrast(token(tokens, '--xp-lake-soft'), lake) >= 4.5, 'texto de navegación');
  assert.ok(contrast(token(tokens, '--xp-lake-muted'), lake) >= 4.5, 'etiquetas de sección');
  assert.ok(contrast(token(tokens, '--xp-sun'), lake) >= 3, 'anillo de foco sobre el lago');
  assert.ok(contrast(token(tokens, '--xp-lake'), '#ffffff') >= 4.5, 'sección actual: lago sobre blanco');
});
