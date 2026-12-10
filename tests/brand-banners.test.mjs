import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { appStylesheets } from './helpers/global-style-fixture.mjs';

// Banners clay de Foxy (guía de marca v0.3, sección 4): una escena por pantalla,
// a dos tamaños, que se ve entera a cualquier ancho y se apoya sobre crema.
const sheets = appStylesheets();
const bannerSheet = sheets.find(file => file.endsWith('brand-banners.css'));
const css = bannerSheet ? readFileSync(bannerSheet, 'utf8') : '';
// Mis aulas usa el rediseño desde el corte 5 (5b): su banner y sus escenas se retiraron en la 5b.2c.
// Agenda, desde el corte 12: su banner y sus escenas se retiraron en la 12a.2.
// Notificaciones, desde el corte 13: su banner y su escena se retiraron en la 13a.
const BANNERS = ['estudio', 'perfil', 'configuracion'];

test('banners: la hoja de banners está en la cascada real y carga última', () => {
  assert.ok(bannerSheet, 'brand-banners.css debe estar en la cascada real');
  assert.equal(sheets.at(-1), bannerSheet, 'tiene que ganarle a las hojas Expedición');
});

test('banners: cada pantalla usa su escena clay a 2400 px y 1200 px en celular', () => {
  for (const name of BANNERS) {
    for (const size of ['2400', '1200']) {
      const file = `/brand/banners/${name}-${size}.webp`;
      assert.ok(css.includes(`url('${file}')`), `${name} usa ${file}`);
      assert.ok(existsSync(`apps/web/public${file}`), `${file} existe`);
    }
  }
  assert.ok(css.includes("url('/brand/banners/asistente-720.webp')"));
  assert.ok(existsSync('apps/web/public/brand/banners/asistente-720.webp'));
  assert.match(css, /@media \(max-width: 760px\)[\s\S]*-1200\.webp/);
});

test('banners: la escena se ve entera y anclada a la derecha, sobre crema', () => {
  assert.match(css, /background-size:\s*auto 100%/);
  assert.match(css, /background-position:\s*right center/);
  assert.match(css, /background-color:\s*var\(--fm-crema\)/);
});

test('banners: en celular la escena va como franja arriba del texto y sin velo', () => {
  const mobile = css.slice(css.indexOf('@media (max-width: 760px)'));
  for (const selector of ['.study-collection-banner', '.entry-profile .page-heading', ':has(.password-section) .page-heading'])
    assert.ok(mobile.includes(`${selector}::before`), `${selector} quita el velo en celular`);
  assert.match(mobile, /--banner-strip:\s*\d+px/);
  assert.match(mobile, /padding-top:\s*calc\(var\(--banner-strip\)/);
  assert.match(mobile, /background-size:\s*auto var\(--banner-strip\)/);
  assert.match(mobile, /display:\s*none/);
});

test('banners: el riel del asistente muestra la escena entre los pasos y la vista previa', () => {
  // La escena ocupa el ancho del riel desde arriba, así Foxy y el sendero caen en el hueco libre
  // y no detrás de la tarjeta. El velo cubre los pasos hasta 385 px (texto ≥ 6:1 medido) y se abre debajo.
  const rail = css.match(/\.class-builder-rail \{([^}]*)\}/)?.[1] ?? '';
  assert.match(rail, /url\('\/brand\/banners\/asistente-720\.webp'\) center 24px \/ 100% auto no-repeat/);
  const veil = css.match(/\.class-builder-rail::before \{([^}]*)\}/)?.[1] ?? '';
  assert.match(veil, /rgba\(27, 58, 82, \.9\) 385px/);
  assert.match(veil, /rgba\(27, 58, 82, 0\) 435px/);
});

test('banners: las hojas Expedición ya no pintan las escenas que brand-banners reemplaza', () => {
  const sheet = name => readFileSync(sheets.find(file => file.endsWith(name)), 'utf8');
  const retired = {
    'expedition-collection.css': /welcome-learn/,
    'expedition-account.css': /scenes\/(profile|security)/,
    'expedition-wizard.css': /ambient-960/,
  };
  for (const [name, pattern] of Object.entries(retired)) assert.doesNotMatch(sheet(name), pattern, name);
  for (const orphan of ['agenda-hero-1600', 'agenda-banner-1600', 'agenda-banner-800', 'agenda-foxy-note-640'])
    assert.ok(!existsSync(`apps/web/public/foxmind-3d/agenda-reference/${orphan}.webp`), `${orphan} no tiene uso`);
  // El Inicio del rediseño usa sus escenas de /rediseno/; las del Inicio anterior se retiraron (corte 4, 4d.3c).
  for (const orphan of ['agenda-1200', 'agenda-2400', 'aulas-1200', 'aulas-2400', 'notificaciones-1200', 'notificaciones-2400', 'inicio-docente-1200', 'inicio-docente-2400', 'inicio-estudiante-1200', 'inicio-estudiante-2400'])
    assert.ok(!existsSync(`apps/web/public/brand/banners/${orphan}.webp`), `${orphan} no tiene uso`);
});

test('banners: cubre cada banner que hoy pinta una escena Expedición', () => {
  for (const selector of ['.study-collection-banner', '.entry-profile .page-heading',
    ':has(.password-section) .page-heading', '.pf-account > span:first-child', '.class-builder-rail'])
    assert.ok(css.includes(selector), `brand-banners.css cubre ${selector}`);
});
