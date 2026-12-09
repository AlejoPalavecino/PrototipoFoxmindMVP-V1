import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { appStylesheets } from './helpers/global-style-fixture.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

const textOf = node => node == null || typeof node === 'boolean' ? '' : typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(textOf).join('') : textOf(node.props?.children);
const sheet = name => {
  const path = appStylesheets().find(item => item.endsWith(name));
  assert.ok(path, `${name} debe formar parte de la cascada real`);
  return readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
};
const selectorsOf = css => [...css.matchAll(/(?:^|[}\n])\s*([^@{}\n][^{}]*?)\s*\{/g)].map(match => match[1].trim()).filter(selector => selector && !selector.startsWith('@'));
export function assertAnchored(css) {
  const selectors = selectorsOf(css);
  assert.ok(selectors.length > 10);
  for (const selector of selectors) {
    let depth = 0, part = '';
    for (const char of `${selector},`) {
      if (char === '(') depth++; if (char === ')') depth--;
      if (char === ',' && depth === 0) { assert.match(part.trim(), /^#foxmind-product#foxmind-product\.fm3d-theme /, part.trim()); part = ''; } else part += char;
    }
  }
}
const sources = dir => readdirSync(dir).flatMap(name => { const path = join(dir, name); return statSync(path).isDirectory() ? sources(path) : /\.(tsx?|mjs)$/.test(name) ? [path] : []; });

test('portadas: cada una de las 7 del catálogo tiene su propia ilustración y las claves heredadas conservan un equivalente', () => {
  const { learningCover } = loadTsModule('apps/shared-ui/parity-assets.ts');
  const { coverCatalog } = loadTsModule('apps/shared-ui/academic-cover.tsx');
  assert.equal(coverCatalog.length, 7);
  const images = coverCatalog.map(cover => learningCover(cover.key));
  assert.equal(new Set(images).size, 7, 'ninguna portada repite imagen');
  for (const image of images) assert.ok(existsSync(join('apps/web/public', image)), image);
  assert.equal(learningCover('create'), learningCover('creative'));
  assert.equal(learningCover('explore'), learningCover('general'));
  assert.equal(learningCover(undefined), learningCover('general'));
});

test('asistente: la hoja Expedición está en la cascada, anclada, y el tilde de la portada elegida no desplaza su nombre', () => {
  const css = sheet('expedition-wizard.css');
  assertAnchored(css);
  assert.match(css, /\.class-cover-option:has\(input:checked\) svg \{[^}]*position: absolute/);
});

test('interior del aula: la hoja está en la cascada y suma #classroom-main al anclaje para ganarle a las hojas del aula', () => {
  const css = sheet('expedition-room.css');
  assertAnchored(css);
  for (const selector of selectorsOf(css)) assert.match(selector, /^#foxmind-product#foxmind-product\.fm3d-theme #classroom-main /, selector);
  // Una regla heredada oculta el ::before del encabezado; el banner necesita mostrarlo para oscurecer la portada.
  assert.match(css, /\.parity-room-header::before \{[^}]*display: block/);
});

// La cabecera del aula pasó al rediseño (5c.1); sus reglas están en rediseno-aulas-cabecera (5c.3).
