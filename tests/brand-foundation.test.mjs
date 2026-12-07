import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { appStylesheets } from './helpers/global-style-fixture.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Guía de marca FoxMind v0.3 (FoxMind/brand/README.md, secciones 5 y 6).
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
const sheet = name => { const path = appStylesheets().find(file => file.endsWith(name)); assert.ok(path, `${name} debe estar en la cascada real`); return readFileSync(path, 'utf8'); };
const token = (css, name) => css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})\\b`, 'i'))?.[1].toLowerCase();
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
function* styleFiles(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) { if (entry !== 'node_modules' && entry !== '.next') yield* styleFiles(path); }
    else if (/\.(css|tsx?)$/.test(entry)) yield path;
  }
}

test('marca: los tokens de la guía forman parte de la cascada real', () => {
  const brand = sheet('brand-tokens.css');
  assert.equal(token(brand, '--fm-naranja'), '#ff782d');
  assert.equal(token(brand, '--fm-brasa'), '#b8420a');
  assert.equal(token(brand, '--fm-crema'), '#fdf6ee');
  assert.doesNotMatch(brand, /@font-face|@import/, 'la app no agrega tipografías de comunicación');
});

test('marca: Expedición toma sus colores de la guía', () => {
  const brand = sheet('brand-tokens.css'), app = sheet('expedition-tokens.css');
  for (const [appToken, brandToken] of [['--xp-orange', '--fm-naranja'], ['--xp-orange-button', '--fm-brasa'], ['--xp-orange-ink', '--fm-brasa'],
    ['--xp-canvas', '--fm-crema'], ['--xp-lake', '--fm-lago'], ['--xp-pine', '--fm-pino'], ['--xp-sun', '--fm-sol'], ['--xp-trail', '--fm-sendero']])
    assert.equal(token(app, appToken), token(brand, brandToken), `${appToken} debe valer ${brandToken}`);
});

test('marca: el fondo de las vistas privadas es crema', () => {
  const css = sheet('parity-foundation.css');
  assert.equal(token(css, '--fm-canvas'), '#fdf6ee');
  assert.match(css, /:has\(\.fm-navbar-private\) \.p5-app\[class\]\{background:var\(--fm-crema\)/);
  for (const name of ['parity-home.css', 'parity-catalog-fidelity.css']) assert.equal(token(sheet(name), '--ground'), '#fdf6ee', name);
});

test('marca: no quedan los naranjas retirados en los estilos de la app', () => {
  const retired = /#(e8590c|c4490a|b74710|b8490c)\b/i;
  const offenders = [...styleFiles('apps/web/src'), ...styleFiles('apps/shared-ui')].filter(path => retired.test(readFileSync(path, 'utf8')));
  assert.deepEqual(offenders, []);
});

test('marca: Brasa y los textos atenuados son legibles sobre blanco y crema', () => {
  for (const surface of ['#ffffff', '#fdf6ee']) {
    assert.ok(contrast('#b8420a', surface) >= 4.5, `Brasa sobre ${surface}`);
    assert.ok(contrast(token(sheet('expedition-tokens.css'), '--xp-muted'), surface) >= 4.5, `--xp-muted sobre ${surface}`);
    assert.ok(contrast('#47566a', surface) >= 4.5, `texto atenuado de Inicio sobre ${surface}`);
  }
});

test('marca: la barra privada muestra el logo oficial, no un wordmark escrito con fuente', () => {
  const { AppNavbar } = loadTsModule('apps/shared-ui/AppNavbar.tsx');
  const html = render(AppNavbar, { logoHref: '/inicio', displayName: 'Docente', links: [{ href: '/inicio', label: 'Inicio', current: true }, { href: '/mis-aulas', label: 'Mis aulas' }] });
  const brand = html.match(/<a[^>]*class="fm3d-shell-brand"[^>]*>([\s\S]*?)<\/a>/)[1];
  assert.match(brand, /src="\/brand\/foxy-mark-128\.webp"/);
  assert.match(brand, /src="\/brand\/wordmark-crema\.svg"/);
  assert.doesNotMatch(brand, /Fox<em>|\/foxmind\/logo\.webp/);
  assert.doesNotMatch(brand, /alt="[^"]+"/, 'el enlace ya se nombra FoxMind; las imágenes son decorativas');
});

test('marca: el acceso usa el logo horizontal oficial sobre claro y su versión de fondo oscuro', () => {
  const { FoxmindBrand } = loadTsModule('apps/shared-ui/FoxmindBrand.tsx');
  assert.match(render(FoxmindBrand, { decorative: true }), /src="\/brand\/foxmind-logo-horizontal\.webp"/);
  assert.match(render(FoxmindBrand, { variant: 'inverse' }), /src="\/brand\/foxmind-logo-horizontal-fondo-oscuro\.webp"/);
  assert.match(render(FoxmindBrand, { variant: 'mark' }), /src="\/brand\/foxy-mark-256\.webp"/);
});

test('marca: el acceso del rediseño muestra la marca de Foxy y el wordmark oficial, no un texto escrito', () => {
  const source = readFileSync('apps/web/src/features/identity/authentication/access-frame.tsx', 'utf8');
  const brand = source.match(/<Link className=[^>]*href="\/sign-in">([\s\S]*?)<\/Link>/)[1];
  assert.match(brand, /<img src="\/brand\/foxy-mark-128\.webp" alt=""/);
  assert.match(brand, /<img src=\{`\/brand\/\$\{wordmark\}\.svg`\} alt="FoxMind"/);
  assert.doesNotMatch(brand, /foxy-logotipo-redondo|>FoxMind</);
  for (const file of ['wordmark.svg', 'wordmark-crema.svg']) assert.ok(existsSync(`apps/web/public/brand/${file}`), file);
});

test('marca: la pestaña del navegador usa los favicons de la guía', () => {
  const source = readFileSync('apps/web/pages/_document.tsx', 'utf8');
  for (const [file, size] of [['favicon-cara-16.png', '16x16'], ['favicon-cara-32.png', '32x32'], ['favicon-48.png', '48x48']])
    assert.match(source, new RegExp(`rel="icon"[^>]*sizes="${size}"[^>]*href="/brand/${file.replace('.', '\\.')}"`));
  assert.match(source, /rel="apple-touch-icon"[^>]*href="\/brand\/apple-touch-icon-180\.png"/);
  for (const file of ['favicon-cara-16.png', 'favicon-cara-32.png', 'favicon-48.png', 'apple-touch-icon-180.png', 'foxy-mark-128.webp', 'foxy-mark-256.webp', 'wordmark.svg', 'wordmark-crema.svg'])
    assert.ok(existsSync(`apps/web/public/brand/${file}`), file);
});
