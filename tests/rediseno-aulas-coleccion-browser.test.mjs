// Corte 5, parte 5b.1: Mis aulas e ingreso con código con el rediseño, en la aplicación real con cuentas sintéticas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { withP4IntegrationRuntime } from '../scripts/p4-integration-runtime.mjs';
import { account, api } from './p4-integration-helpers.mjs';
import { classroom } from './p6-integration-helpers.mjs';

const desborda = page => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

test('Mis aulas con el rediseño: colección, borradores, ingreso con código e invitaciones', { timeout: 300000 }, async t => {
  await withP4IntegrationRuntime(async runtime => {
    const browser = await chromium.launch({ headless: true });
    try {
      const { origin } = runtime;
      const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
      const student = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
      const invitada = await (await browser.newContext({ viewport: { width: 1024, height: 800 } })).newPage();
      const suffix = Date.now();
      const correoInvitada = `coleccion-invitada-${suffix}@example.test`;
      await account(page, origin, runtime.inbox, `coleccion-docente-${suffix}@example.test`, undefined, 'teacher');
      await account(student, origin, runtime.inbox, `coleccion-alumno-${suffix}@example.test`, undefined, 'student');
      await account(invitada, origin, runtime.inbox, correoInvitada, undefined, 'student');
      const errores = [];
      for (const actor of [page, student, invitada]) actor.on('pageerror', error => errores.push(error.message));
      const room = await classroom(page, undefined, 'Aula de la colección');

      await t.test('el docente ve el menú nuevo, una sola acción de crear y sus aulas en tarjetas', async () => {
        await page.goto(`${origin}/mis-aulas`);
        await page.getByRole('heading', { name: 'Mis aulas', level: 1 }).waitFor();
        assert.equal(await page.locator('.fmr').count() > 0, true, 'la página usa la capa del rediseño');
        assert.equal(await page.locator('#foxmind-product').count(), 0, 'sin el tema anterior');
        assert.equal(await page.getByRole('button', { name: 'Crear aula', exact: true }).count(), 1);
        assert.match(await page.locator('.fmr-coleccion-cabecera p').innerText(), /^1 aula activa/);
        const tarjeta = page.getByRole('link', { name: 'Entrar al aula Aula de la colección', exact: true });
        assert.equal(await tarjeta.getAttribute('href'), `/aulas/${room.id}/plan`);
        const pestanas = page.getByRole('tablist', { name: 'Estado de las aulas' });
        await pestanas.getByRole('tab', { name: /^Activas/ }).focus();
        await page.keyboard.press('ArrowRight');
        assert.equal(await pestanas.getByRole('tab', { name: /^Borradores/ }).getAttribute('aria-selected'), 'true', 'las flechas cambian de pestaña');
        await page.getByRole('tab', { name: /^Activas/ }).click();
        await page.getByLabel('Buscar aula').fill('no existe');
        await page.getByText('No encontramos esa aula').waitFor();
        await page.getByRole('button', { name: 'Limpiar búsqueda', exact: true }).click();
        await tarjeta.waitFor();
        assert.equal(await desborda(page), false);
      });

      await t.test('crear abre el asistente con el rediseño y «Guardar y salir» vuelve a Borradores', async () => {
        await page.getByRole('button', { name: 'Crear aula', exact: true }).click();
        const asistente = page.getByRole('dialog', { name: 'Crear un aula', exact: true });
        await asistente.waitFor();
        assert.equal(await page.locator('#foxmind-product').count(), 0, 'el asistente ya no usa el tema anterior (5h)');
        assert.equal(await page.locator('.fmr dialog.fmr-asist').count(), 1, 'el asistente va en la capa del rediseño');
        assert.equal(await asistente.getByRole('list', { name: 'Pasos para crear el aula' }).getByRole('button').count(), 4);
        await asistente.getByLabel('Nombre del aula', { exact: true }).fill('Borrador de la colección');
        await asistente.getByRole('button', { name: 'Guardar y salir', exact: true }).click();
        await asistente.waitFor({ state: 'hidden' });
        await page.getByText('Borrador guardado. Podés retomarlo cuando quieras.').waitFor();
        assert.equal(await page.getByRole('tab', { name: /^Borradores/ }).getAttribute('aria-selected'), 'true');
        const fila = page.locator('.fmr-coleccion-borrador').filter({ hasText: 'Borrador de la colección' });
        await fila.getByText(/^Borrador · quedaste en el paso 1, «Tu aula»$/).waitFor();
        await fila.getByRole('button', { name: 'Retomar', exact: true }).click();
        assert.equal(await asistente.getByLabel('Nombre del aula', { exact: true }).inputValue(), 'Borrador de la colección');
        await asistente.getByRole('button', { name: 'Guardar y salir', exact: true }).click();
        await asistente.waitFor({ state: 'hidden' });
      });

      await t.test('eliminar un borrador pide confirmación y devuelve el foco a Borradores', async () => {
        const fila = page.locator('.fmr-coleccion-borrador').filter({ hasText: 'Borrador de la colección' });
        await fila.getByRole('button', { name: 'Eliminar borrador Borrador de la colección', exact: true }).click();
        const confirmar = page.getByRole('dialog', { name: '¿Eliminar este borrador?', exact: true });
        await confirmar.getByText(/Esta acción no se puede deshacer/).waitFor();
        await confirmar.getByRole('button', { name: 'Cancelar', exact: true }).click();
        await confirmar.waitFor({ state: 'hidden' });
        assert.equal(await fila.count(), 1, 'cancelar no borra');
        await fila.getByRole('button', { name: 'Eliminar borrador Borrador de la colección', exact: true }).click();
        await confirmar.getByRole('button', { name: 'Eliminar borrador', exact: true }).click();
        await page.getByText('Pendiente eliminado.').waitFor();
        await fila.waitFor({ state: 'detached' });
        await page.waitForFunction(() => document.activeElement?.id === 'mis-aulas-tab-pending');
        await page.getByText('No tenés aulas a medio crear').waitFor();
      });

      await t.test('el estudiante sin aulas tiene una sola acción de unirse y entra con el código en dos pasos', async () => {
        await student.goto(`${origin}/mis-aulas`);
        await student.getByText('Todavía no estás en ningún aula').waitFor();
        assert.equal(await student.getByRole('button', { name: 'Ingresar con un código', exact: true }).count(), 1);
        assert.equal(await student.getByRole('link', { name: 'Ir a Mi estudio', exact: true }).getAttribute('href'), '/carpetas-de-estudio');
        assert.equal(await student.getByRole('tablist').count(), 0);
        assert.equal(await desborda(student), false);
        await student.getByRole('button', { name: 'Ingresar con un código', exact: true }).click();
        const dialogo = student.getByRole('dialog', { name: 'Ingresar a un aula', exact: true });
        const campo = dialogo.getByLabel('Código del aula', { exact: true });
        await campo.pressSequentially('zzzz9zzz');
        assert.equal(await campo.inputValue(), 'ZZZZ-9ZZZ', 'el campo agrupa lo escrito');
        await dialogo.getByRole('button', { name: 'Buscar aula', exact: true }).click();
        await dialogo.locator('[aria-invalid="true"]').waitFor();
        assert.equal(await campo.inputValue(), 'ZZZZ-9ZZZ', 'un error conserva lo escrito');
        await campo.fill('');
        await campo.pressSequentially(room.code.toLowerCase());
        await dialogo.getByRole('button', { name: 'Buscar aula', exact: true }).click();
        await dialogo.getByRole('heading', { name: 'Aula de la colección', exact: true }).waitFor();
        assert.equal(await student.getByRole('link', { name: /Entrar al aula/ }).count(), 0, 'ver el aula todavía no inscribe');
        await dialogo.getByRole('button', { name: 'Sumarme a esta aula', exact: true }).click();
        await dialogo.waitFor({ state: 'hidden' });
        await student.getByText('Ya sos parte de Aula de la colección. La encontrás en tus aulas.').waitFor();
        await student.getByRole('link', { name: /^Entrar al aula Aula de la colección · Docente: / }).waitFor();
        assert.equal(await student.locator('.fmr-coleccion-cabecera p').innerText(), 'Estás en 1 aula');
        assert.equal(await desborda(student), false);
      });

      await t.test('una invitación se ve en su tarjeta: «Ahora no» la oculta sin rechazarla y «Sumarme» la acepta', async () => {
        const invitacion = await api(page, 'POST', `/classrooms/${room.id}/invitations`, { email: correoInvitada });
        assert.equal(invitacion.status < 300, true, `invitar: ${invitacion.status}`);
        await invitada.goto(`${origin}/mis-aulas`);
        const tarjeta = invitada.getByRole('region', { name: 'Invitaciones pendientes' }).locator('.fmr-invitacion');
        await tarjeta.getByText('Te invitaron a «Aula de la colección»').waitFor();
        await tarjeta.getByText(/^Podés sumarte hasta el \d+ de \w+\.$/).waitFor();
        await tarjeta.getByRole('button', { name: 'Ahora no', exact: true }).click();
        await tarjeta.waitFor({ state: 'detached' });
        await invitada.reload();
        await tarjeta.getByRole('button', { name: 'Sumarme', exact: true }).click();
        await invitada.getByText('Ya sos parte de Aula de la colección. La encontrás en tus aulas.').waitFor();
        await invitada.getByRole('link', { name: /^Entrar al aula Aula de la colección/ }).waitFor();
        assert.equal(await tarjeta.count(), 0);
      });

      await t.test('en 375, 1024 y 1440 px la colección no desborda', async () => {
        for (const [ancho, alto] of [[375, 812], [1024, 768], [1440, 900]]) {
          await page.setViewportSize({ width: ancho, height: alto });
          await page.goto(`${origin}/mis-aulas`);
          await page.getByRole('heading', { name: 'Mis aulas', level: 1 }).waitFor();
          assert.equal(await desborda(page), false, `${ancho} px`);
        }
      });

      assert.deepEqual(errores, []);
    } finally { await browser.close(); }
  }, { classrooms: true });
});
