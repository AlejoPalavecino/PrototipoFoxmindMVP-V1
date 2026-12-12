// Corte 11, parte 11d: Mi estudio con el rediseño, en la aplicación real con cuentas sintéticas. Mirar el plan de un
// aula no crea nada (ES-11); confirmar crea el borrador con el plan del aula y abre el asistente del rediseño en la
// revisión (11e).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { withP4IntegrationRuntime } from '../scripts/p4-integration-runtime.mjs';
import { account, api } from './p4-integration-helpers.mjs';
import { classroom } from './p6-integration-helpers.mjs';

const desborda = page => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
const carpetas = async page => (await api(page, 'GET', '/study-folders')).body.items.length;

test('Mi estudio con el rediseño: secciones, vista previa del plan del aula y borrador', { timeout: 300000 }, async t => {
  await withP4IntegrationRuntime(async runtime => {
    const browser = await chromium.launch({ headless: true });
    try {
      const { origin } = runtime;
      const docente = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
      const page = await (await browser.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
      const suffix = Date.now();
      await account(docente, origin, runtime.inbox, `estudio-docente-${suffix}@example.test`, undefined, 'teacher');
      await account(page, origin, runtime.inbox, `estudio-alumno-${suffix}@example.test`, undefined, 'student');
      const errores = [];
      page.on('pageerror', error => errores.push(error.message));
      await classroom(docente, page, 'Aula para estudiar');

      await t.test('la colección usa el menú nuevo y ofrece el aula que todavía no estudia', async () => {
        await page.goto(`${origin}/carpetas-de-estudio`);
        await page.getByRole('heading', { name: 'Mi estudio', level: 1 }).waitFor();
        assert.equal(await page.locator('.fmr .fmr-estudio').count(), 1, 'la colección va en la capa del rediseño');
        assert.equal(await page.locator('#foxmind-product').count(), 0, 'sin el tema anterior');
        await page.getByText('Todavía no tenés carpetas').waitFor();
        const aulas = page.getByRole('region', { name: 'Aulas que todavía no estudiás acá' });
        const fila = aulas.locator('.fmr-coleccion-borrador').filter({ hasText: 'Aula para estudiar' });
        await fila.getByText('Science · 2 temas en el plan del aula').waitFor();
        assert.equal(await desborda(page), false);
      });

      await t.test('«Estudiar esta aula» muestra el plan sin crear la carpeta', async () => {
        await page.getByRole('button', { name: 'Estudiar esta aula', exact: true }).click();
        const vista = page.getByRole('dialog', { name: 'Estudiar Aula para estudiar', exact: true });
        await vista.getByText('First topic', { exact: true }).waitFor();
        await vista.getByText('Second topic', { exact: true }).waitFor();
        await vista.getByText('1 unidad · 2 temas').waitFor();
        assert.equal(await carpetas(page), 0, 'mirar el plan no crea nada');
        await vista.getByRole('button', { name: 'Cancelar', exact: true }).click();
        await vista.waitFor({ state: 'hidden' });
        assert.equal(await carpetas(page), 0);
      });

      await t.test('confirmar copia el plan y abre el asistente en la revisión; «Guardar y salir» deja el borrador', async () => {
        await page.getByRole('button', { name: 'Estudiar esta aula', exact: true }).click();
        const vista = page.getByRole('dialog', { name: 'Estudiar Aula para estudiar', exact: true });
        await vista.getByRole('button', { name: 'Crear mi carpeta con este plan', exact: true }).click();
        const asistente = page.getByRole('dialog', { name: 'Crear una carpeta', exact: true });
        await asistente.getByRole('heading', { name: 'Tu carpeta está a un paso' }).waitFor();
        assert.equal(await page.locator('.fmr dialog.fmr-asist').count(), 1, 'el asistente va en la capa del rediseño');
        assert.equal(await page.locator('#foxmind-product').count(), 0, 'sin el tema anterior');
        await asistente.getByText('First topic · Second topic').waitFor();
        await asistente.getByText('Science', { exact: true }).first().waitFor();
        assert.equal(await carpetas(page), 1, 'el borrador existe desde que confirmó la vista previa');
        await asistente.getByRole('button', { name: 'Guardar y salir', exact: true }).click();
        await page.getByRole('heading', { name: 'Mi estudio', level: 1 }).waitFor();
        const borradores = page.getByRole('region', { name: 'Carpetas a medio crear' });
        await borradores.getByText('Aula para estudiar', { exact: true }).waitFor();
        await borradores.getByText(/^Borrador · quedaste en el paso 4, «Todo listo» · guardado hoy$/).waitFor();
        assert.equal(await page.getByRole('region', { name: 'Aulas que todavía no estudiás acá' }).count(), 0, 'el aula ya tiene su borrador');
        assert.equal(await carpetas(page), 1);
      });

      await t.test('la búsqueda encuentra el borrador; descartarlo se puede deshacer y se confirma al cerrar el aviso (11m)', async () => {
        await page.getByLabel('Buscar carpeta').fill('zzz');
        await page.getByText('No encontramos esa carpeta').waitFor();
        await page.getByRole('button', { name: 'Limpiar búsqueda', exact: true }).click();
        const tacho = page.getByRole('button', { name: 'Eliminar borrador Aula para estudiar', exact: true });
        await tacho.click();
        const aviso = page.getByRole('status').filter({ hasText: 'Descartamos «Aula para estudiar»' });
        await aviso.getByRole('button', { name: 'Deshacer', exact: true }).click();
        await tacho.waitFor();
        assert.equal(await carpetas(page), 1, 'deshacer no envía nada');
        await tacho.click();
        await page.getByText('Todavía no tenés carpetas').waitFor();
        await aviso.getByRole('button', { name: 'Cerrar aviso', exact: true }).click();
        await aviso.waitFor({ state: 'hidden' });
        for (let intento = 0; intento < 50 && await carpetas(page) > 0; intento++) await page.waitForTimeout(100);
        assert.equal(await carpetas(page), 0);
      });

      await t.test('en 375, 1024 y 1440 px la colección no desborda', async () => {
        for (const [ancho, alto] of [[375, 812], [1024, 768], [1440, 900]]) {
          await page.setViewportSize({ width: ancho, height: alto });
          await page.goto(`${origin}/carpetas-de-estudio`);
          await page.getByRole('heading', { name: 'Mi estudio', level: 1 }).waitFor();
          assert.equal(await desborda(page), false, `${ancho} px`);
        }
      });

      assert.deepEqual(errores, []);
    } finally { await browser.close(); }
  }, { classrooms: true });
});
