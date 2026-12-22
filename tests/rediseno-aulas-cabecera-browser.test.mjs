// Corte 5, parte 5c.1: el aula en el menú del rediseño, con su cabecera y sus pestañas, en la aplicación real con cuentas sintéticas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { withP4IntegrationRuntime } from '../scripts/p4-integration-runtime.mjs';
import { account } from './p4-integration-helpers.mjs';
import { classroom } from './p6-integration-helpers.mjs';

const desborda = page => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

test('El aula con el rediseño: menú, cabecera, pestañas y su contenido sin el tema anterior', { timeout: 300000 }, async t => {
  await withP4IntegrationRuntime(async runtime => {
    const browser = await chromium.launch({ headless: true });
    try {
      const { origin } = runtime, suffix = Date.now();
      const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
      const student = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
      await account(page, origin, runtime.inbox, `cabecera-docente-${suffix}@example.test`, undefined, 'teacher');
      await account(student, origin, runtime.inbox, `cabecera-alumno-${suffix}@example.test`, undefined, 'student');
      const errores = [];
      for (const actor of [page, student]) actor.on('pageerror', error => errores.push(error.message));
      const room = await classroom(page, student, 'Aula con cabecera');
      const pestanas = actor => actor.getByRole('navigation', { name: 'Secciones del aula' });

      await t.test('el docente entra al aula con el menú nuevo y una sola zona principal', async () => {
        await page.goto(`${origin}/aulas/${room.id}/plan`);
        await page.getByRole('heading', { name: 'Aula con cabecera', level: 1 }).waitFor();
        assert.equal(await page.locator('main').count(), 1, 'un solo <main>');
        assert.equal(await page.locator('#aula-principal').count(), 1);
        assert.equal(await page.locator('.fm-navbar-private').count(), 0, 'sin el menú anterior');
        // 7e: el aula ya no tiene isla con el tema anterior.
        assert.equal(await page.locator('#foxmind-product, #classroom-main, .fmr-aula-isla').count(), 0, 'sin la isla del tema anterior');
        const aula = page.getByRole('navigation', { name: 'Tus aulas' }).getByRole('link', { name: /Aula con cabecera/ });
        assert.equal(await aula.getAttribute('aria-current'), 'page', 'el menú marca el aula abierta');
        // Las entregas por corregir llegan con el resumen de actividades: hasta entonces se ve «—», como antes.
        await page.locator('.fmr-aula-datos').filter({ hasText: /0\s*entregas por corregir/ }).waitFor();
        assert.match(await page.locator('.fmr-aula-datos').innerText(), /1\s*estudiante[\s\S]*0 de \d+\s*temas dados[\s\S]*0\s*entregas por corregir/);
        assert.ok(await page.getByRole('button', { name: 'Invitar estudiantes', exact: true }).first().isEnabled());
        assert.equal(await pestanas(page).getByRole('button', { name: 'Plan', exact: true }).getAttribute('aria-current'), 'page');
      });

      await t.test('cambiar de pestaña cambia la dirección y muestra el contenido de esa pestaña', async () => {
        await pestanas(page).getByRole('button', { name: 'Muro', exact: true }).click();
        await page.waitForURL(`**/aulas/${room.id}/muro`);
        await page.getByRole('region', { name: 'Muro del aula', exact: true }).waitFor();
        assert.equal(await pestanas(page).getByRole('button', { name: 'Muro', exact: true }).getAttribute('aria-current'), 'page');
        await pestanas(page).getByRole('button', { name: 'Ajustes', exact: true }).click();
        await page.waitForURL(`**/aulas/${room.id}/ajustes`);
        await page.getByRole('textbox', { name: 'Nombre', exact: true }).waitFor();
        await page.goBack();
        await page.waitForURL(`**/aulas/${room.id}/muro`);
        assert.equal(await pestanas(page).getByRole('button', { name: 'Muro', exact: true }).getAttribute('aria-current'), 'page', 'atrás vuelve a la pestaña');
      });

      await t.test('invitar abre el diálogo de siempre desde la cabecera', async () => {
        await page.locator('.fmr-aula-cab').getByRole('button', { name: 'Invitar estudiantes', exact: true }).click();
        await page.getByRole('dialog').first().waitFor();
        await page.keyboard.press('Escape');
      });

      await t.test('crear una actividad toma el lugar del aula: sin cabecera ni pestañas hasta volver, con el menú a la vista', async () => {
        await page.goto(`${origin}/aulas/${room.id}/actividades`);
        const activities = page.getByRole('region', { name: 'Actividades del aula', exact: true });
        await activities.locator(':scope > header').getByRole('button', { name: 'Crear actividad', exact: true }).click();
        await page.getByRole('dialog', { name: 'Nueva actividad', exact: true }).getByRole('button', { name: /^Crear a mano/ }).click();
        // El editor ocupa el lugar de Actividades, en modo de foco.
        await page.getByRole('region', { name: 'Editar actividad', exact: true }).waitFor();
        assert.equal(await page.locator('[data-activity-focus]').count(), 1);
        for (const zona of ['.fmr-aula-volver', '.fmr-aula-cab', '.fmr-aula-pestanas']) assert.equal(await page.locator(zona).isVisible(), false, zona);
        assert.equal(await page.locator('.fmr-nav').isVisible(), true, 'el menú queda');
        await page.getByRole('button', { name: 'Volver a Actividades', exact: true }).click();
        await pestanas(page).waitFor();
        for (const zona of ['.fmr-nav', '.fmr-aula-cab']) assert.equal(await page.locator(zona).isVisible(), true, zona);
      });

      await t.test('«Volver a Mis aulas» sale del aula', async () => {
        await page.getByRole('button', { name: 'Volver a Mis aulas', exact: true }).click();
        await page.waitForURL('**/mis-aulas');
        await page.getByRole('heading', { name: 'Mis aulas', level: 1 }).waitFor();
      });

      await t.test('el estudiante, en celular: sus cifras, su carpeta de estudio, «Mi progreso» y sin desbordes', async () => {
        await student.goto(`${origin}/aulas/${room.id}/plan`);
        await student.getByRole('heading', { name: 'Aula con cabecera', level: 1 }).waitFor();
        assert.match(await student.locator('.fmr-aula-datos').innerText(), /docente[\s\S]*temas dados[\s\S]*actividades abiertas/);
        assert.equal(await student.getByRole('button', { name: 'Invitar estudiantes' }).count(), 0);
        assert.equal(await desborda(student), false, 'la página no se desborda a 375 px');
        // La cabecera lleva a Mi estudio; con temas en el plan ofrece crear la carpeta. El progreso está en su pestaña.
        assert.equal(await student.locator('.fmr-aula-cab').getByRole('button', { name: 'Mi progreso' }).count(), 0);
        await pestanas(student).getByRole('button', { name: 'Mi progreso', exact: true }).click();
        await student.waitForURL(`**/aulas/${room.id}/progreso`);
        assert.equal(await pestanas(student).getByRole('button', { name: 'Mi progreso', exact: true }).getAttribute('aria-current'), 'page');
        assert.equal(await desborda(student), false);
      });

      assert.deepEqual(errores, []);
    } finally { await browser.close(); }
  }, { classrooms: true });
});
