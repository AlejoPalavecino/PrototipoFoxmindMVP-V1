// Evidencia en navegador de los componentes del rediseño: anchos, teclado y estilos calculados.
// Uso: node tests/helpers/rediseno/verificar.mjs  (levanta la galería descartable, la recorre y la apaga).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { PORT, prepare } from './harness.mjs';

const { app, url } = prepare();
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', app, '--webpack', '--hostname', '127.0.0.1', '--port', String(PORT)], { stdio: 'ignore' });
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'ok  ' : 'FALLA'} ${name}${detail ? ` · ${detail}` : ''}`); };
let browser;
try {
  for (let attempt = 0; ; attempt++) {
    try { if ((await fetch(url)).ok) break; } catch { /* todavía no levantó */ }
    assert.ok(attempt < 120, 'la galería no levantó');
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  for (const width of [375, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(url, { waitUntil: 'networkidle' });
    // Con la fuente de reserva el texto es más angosto: hay que medir con las fuentes reales ya cargadas.
    await page.evaluate(() => Promise.all([document.fonts.load("800 16px 'Nunito'"), document.fonts.load("800 16px 'Bricolage Grotesque'")]).then(() => document.fonts.ready));
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`${width} px sin desborde horizontal`, overflow <= 0, `sobra ${overflow}px`);
    if (width === 375) check('a 375 px las pestañas se desplazan dentro de su barra', await page.locator('.fmr-pestanas').evaluate(barra => barra.scrollWidth > barra.clientWidth && barra.clientWidth <= 375));
  }
  await page.evaluate(() => document.fonts.ready);
  const css = (selector, property) => page.locator(selector).first().evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
  check('el título usa Bricolage Grotesque', (await css('h1', 'font-family')).includes('Bricolage Grotesque'), await css('h1', 'font-family'));
  check('la fuente de títulos cargó', await page.evaluate(() => document.fonts.check("800 28px 'Bricolage Grotesque'")));
  check('el título no hereda márgenes de globals.css', await css('h1', 'margin-top') === '0px');
  check('el fondo es crema', await css('.fmr', 'background-color') === 'rgb(253, 246, 238)');

  // Casilla: Tab llega, Espacio marca, el foco se ve en la caja dibujada.
  await page.keyboard.press('Tab');
  check('Tab llega a la casilla', await page.evaluate(() => document.activeElement?.getAttribute('name')) === 'avisar');
  check('la casilla enfocada muestra el aro', (await css('.fmr-marca-caja', 'box-shadow')) !== 'none');
  await page.keyboard.press('Space');
  check('Espacio marca la casilla', await page.locator('input[name=avisar]').isChecked());
  await page.waitForTimeout(300); // termina la transición
  check('la casilla marcada se pinta de brasa', await css('.fmr-marca-caja', 'background-color') === 'rgb(184, 66, 10)');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  check('la flecha cambia de opción', await page.locator('input[value=trabajo]').isChecked());

  // Pestañas: un solo Tab entra a la lista; las flechas mueven foco y selección.
  await page.keyboard.press('Tab');
  check('Tab entra a la pestaña activa', await page.evaluate(() => document.activeElement?.id) === 'aula-tab-plan');
  check('la pestaña activa enfocada muestra el aro', (await css('#aula-tab-plan', 'box-shadow')).includes('rgb(27, 58, 82)'));
  await page.keyboard.press('ArrowRight');
  check('la flecha elige la pestaña siguiente y le pasa el foco', await page.evaluate(() => document.activeElement?.id === 'aula-tab-muro' && document.activeElement.getAttribute('aria-selected') === 'true'));
  check('se ve el panel de la pestaña elegida', await page.locator('#aula-panel-muro').isVisible() && await page.locator('#aula-panel-plan').count() === 0);
  await page.keyboard.press('End');
  check('Fin va a la última', await page.evaluate(() => document.activeElement?.id) === 'aula-tab-ajustes');
  await page.keyboard.press('ArrowRight');
  check('desde la última vuelve a la primera', await page.evaluate(() => document.activeElement?.id) === 'aula-tab-plan');
  await page.keyboard.press('Tab');
  check('el Tab siguiente sale de la lista hacia el panel', await page.evaluate(() => document.activeElement?.id) === 'aula-panel-plan');

  // Avisos: no desplazan el contenido, «Deshacer» se alcanza con teclado y el foco pausa el cierre.
  const antes = await page.locator('[data-qa=archivar]').boundingBox();
  await page.locator('[data-qa=archivar]').focus();
  await page.keyboard.press('Enter');
  await page.locator('.fmr-aviso').waitFor();
  const despues = await page.locator('[data-qa=archivar]').boundingBox();
  check('el aviso no desplaza el contenido', antes.y === despues.y && antes.x === despues.x);
  check('el aviso es un estado', await page.locator('.fmr-aviso').getAttribute('role') === 'status');
  check('la acción cambió el estado', await page.locator('[data-qa=estado]').textContent() === 'archivada');
  await page.locator('.fmr-aviso-accion').focus();
  await page.waitForTimeout(4600);
  check('con el foco encima el aviso no se cierra', await page.locator('.fmr-aviso').count() === 1);
  check('el foco dentro del aviso usa el aro sol', (await css('.fmr-aviso-accion', 'box-shadow')).includes('rgb(255, 201, 77)'));
  await page.keyboard.press('Enter');
  check('«Deshacer» revierte y cierra el aviso', await page.locator('[data-qa=estado]').textContent() === 'activa' && await page.locator('.fmr-aviso').count() === 0);
  for (let i = 0; i < 4; i++) await page.locator('[data-qa=fallar]').click();
  check('se ven tres avisos como máximo', await page.locator('.fmr-aviso').count() === 3);
  check('un error es una alerta', await page.locator('.fmr-aviso').first().getAttribute('role') === 'alert');
  await page.waitForTimeout(5800);
  check('sin foco ni puntero los avisos se cierran solos', await page.locator('.fmr-aviso').count() === 0);

  await page.setViewportSize({ width: 375, height: 800 });
  await page.locator('[data-qa=fallar]').click();
  const dentro = await page.locator('.fmr-aviso').evaluate(element => new Promise(resolve => { // se mide durante toda la entrada
    let ok = true; const fin = performance.now() + 500;
    (function mirar() { const caja = element.getBoundingClientRect(); ok &&= caja.left >= 0 && caja.right <= innerWidth; performance.now() < fin ? requestAnimationFrame(mirar) : resolve(ok); })();
  }));
  check('a 375 px el aviso no se sale del ancho mientras entra', dentro);
  const aviso = await page.locator('.fmr-aviso').boundingBox();
  check('a 375 px el aviso entra en pantalla', aviso.x >= 0 && aviso.x + aviso.width <= 375, `x ${aviso.x}, ancho ${aviso.width}`);
  check('sin errores en la consola', errors.length === 0, errors.join(' | ').slice(0, 300));
  if (process.argv[2]) { await page.setViewportSize({ width: 1024, height: 900 }); await page.screenshot({ path: process.argv[2], fullPage: true }); }
} finally {
  await browser?.close();
  server.kill();
}
const failed = results.filter(result => !result.ok).length;
console.log(`${results.length - failed} de ${results.length} comprobaciones pasan`);
process.exit(failed ? 1 : 0);
