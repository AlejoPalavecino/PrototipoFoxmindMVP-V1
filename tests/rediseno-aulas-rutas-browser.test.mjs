// Corte 5, parte 5a: cada pestaña del aula tiene su dirección, en la aplicación real con cuentas sintéticas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { withP4IntegrationRuntime } from '../scripts/p4-integration-runtime.mjs';
import { account } from './p4-integration-helpers.mjs';
import { classroom } from './p6-integration-helpers.mjs';

const ruta = page => { const url = new URL(page.url()); return url.pathname + url.search; };
const pestana = page => page.locator('[aria-label="Secciones del aula"] [aria-current="page"]').getAttribute('data-section');
const esperarPestana = async (page, section) => {
  await page.locator(`[aria-label="Secciones del aula"] [data-section="${section}"][aria-current="page"]`).waitFor();
};

test('cada pestaña del aula tiene su dirección y las viejas redirigen', { timeout: 240000 }, async t => {
  await withP4IntegrationRuntime(async runtime => {
    const browser = await chromium.launch({ headless: true });
    try {
      const { origin } = runtime;
      const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
      const student = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
      const suffix = Date.now();
      await account(page, origin, runtime.inbox, `aulas-rutas-docente-${suffix}@example.test`, undefined, 'teacher');
      await account(student, origin, runtime.inbox, `aulas-rutas-alumno-${suffix}@example.test`, undefined, 'student');
      const room = await classroom(page, student, 'Aula con direcciones');
      const errores = [];
      for (const actor of [page, student]) actor.on('pageerror', error => errores.push(error.message));

      await t.test('la dirección vieja redirige del lado del servidor a la pestaña de su destino', async () => {
        const respuesta = await page.request.get(`${origin}/mis-aulas?aula=${room.id}`, { maxRedirects: 0 });
        assert.equal(respuesta.status(), 307);
        assert.equal(respuesta.headers().location, `/aulas/${room.id}/plan`);
        assert.equal(respuesta.headers()['cache-control'], 'no-store');
        await page.goto(`${origin}/mis-aulas?aula=${room.id}&destino=classroom&section=wall`);
        assert.equal(ruta(page), `/aulas/${room.id}/muro?destino=classroom&section=wall`);
        await esperarPestana(page, 'wall');
      });

      await t.test('cambiar de pestaña cambia la dirección sin volver a cargar el aula', async () => {
        await page.goto(`${origin}/aulas/${room.id}/plan`);
        await esperarPestana(page, 'plan');
        let detalles = 0;
        page.on('request', request => { if (new URL(request.url()).pathname === `/api/v1/classrooms/${room.id}`) detalles++; });
        await page.evaluate(() => { window.__sinRecarga = true; });
        await page.locator('[data-section="wall"]').click();
        await page.waitForURL(`**/aulas/${room.id}/muro`);
        await page.locator('[data-section="library"]').click();
        await page.waitForURL(`**/aulas/${room.id}/biblioteca`);
        await esperarPestana(page, 'library');
        assert.equal(await page.evaluate(() => window.__sinRecarga), true, 'no hubo recarga de página');
        assert.equal(detalles, 0, 'el aula no se volvió a pedir');
        await page.goBack();
        await page.waitForURL(`**/aulas/${room.id}/muro`);
        await esperarPestana(page, 'wall');
        await page.goForward();
        await esperarPestana(page, 'library');
        await page.reload();
        await esperarPestana(page, 'library');
        assert.equal(ruta(page), `/aulas/${room.id}/biblioteca`);
      });

      await t.test('después de Atrás la pestaña sigue la dirección aunque Next no termine la navegación', async () => {
        // Next cancela las dos navegaciones si el historial se mueve mientras otra está pendiente, y el aula puede no
        // enterarse de la vuelta. Se simula ese resultado: la dirección real vuelve al muro y Next no lo procesa (un
        // `popstate` sin estado sólo reescribe su entrada). La pestaña sigue al `popstate` sin sumar entradas.
        await page.goto(`${origin}/aulas/${room.id}/muro`);
        await esperarPestana(page, 'wall');
        await page.locator('[data-section="library"]').click();
        await page.waitForURL(`**/aulas/${room.id}/biblioteca`);
        await esperarPestana(page, 'library');
        const entradas = await page.evaluate(() => history.length);
        await page.evaluate(muro => {
          history.replaceState(history.state, '', muro);
          window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
        }, `/aulas/${room.id}/muro`);
        await esperarPestana(page, 'wall');
        assert.equal(ruta(page), `/aulas/${room.id}/muro`);
        assert.equal(await page.evaluate(() => history.length), entradas, 'seguir la dirección no suma entradas al historial');
      });

      await t.test('un estudiante en una pestaña del docente cae en el plan sin dejarla en el historial', async () => {
        await student.goto(`${origin}/aulas/${room.id}/muro`);
        await esperarPestana(student, 'wall');
        await student.goto(`${origin}/aulas/${room.id}/ajustes`);
        await student.waitForURL(`**/aulas/${room.id}/plan`);
        await esperarPestana(student, 'plan');
        await student.goBack();
        await student.waitForURL(`**/aulas/${room.id}/muro`);
        assert.equal(await pestana(student), 'wall');
      });

      await t.test('una pestaña desconocida cae en el plan y un id inválido en la colección', async () => {
        await page.goto(`${origin}/aulas/${room.id}/otra`);
        assert.equal(ruta(page), `/aulas/${room.id}/plan`);
        await page.goto(`${origin}/aulas/no-es-un-aula/plan`);
        assert.equal(ruta(page), '/mis-aulas');
      });

      await t.test('los enlaces al aula usan la dirección nueva', async () => {
        await page.goto(`${origin}/mis-aulas`);
        const tarjeta = page.getByRole('link', { name: /Entrar al aula Aula con direcciones/ });
        assert.equal(await tarjeta.getAttribute('href'), `/aulas/${room.id}/plan`);
        await tarjeta.click();
        await page.waitForURL(`**/aulas/${room.id}/plan`);
        await esperarPestana(page, 'plan');
      });

      await t.test('sin sesión, iniciar sesión vuelve a la misma pestaña', async () => {
        const anonima = await (await browser.newContext()).newPage();
        await anonima.goto(`${origin}/aulas/${room.id}/muro`);
        await anonima.waitForURL('**/sign-in?**');
        assert.equal(new URL(anonima.url()).searchParams.get('next'), `/aulas/${room.id}/muro`);
      });

      assert.deepEqual(errores, []);
    } finally { await browser.close(); }
  }, { classrooms: true });
});
