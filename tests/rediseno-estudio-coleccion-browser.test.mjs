// Corte 11, parte 11d: Mi estudio con el rediseño, en la aplicación real con cuentas sintéticas. Mirar el plan de un
// aula no crea nada (ES-11); confirmar abre el asistente con el aula elegida, que sigue en el tema anterior hasta 11e.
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

      await t.test('confirmar abre el asistente con el aula y «Guardar y salir» deja el borrador en su sección', async () => {
        await page.getByRole('button', { name: 'Estudiar esta aula', exact: true }).click();
        const vista = page.getByRole('dialog', { name: 'Estudiar Aula para estudiar', exact: true });
        await vista.getByRole('button', { name: 'Crear mi carpeta con este plan', exact: true }).click();
        await page.getByRole('heading', { name: 'Dale identidad a tu carpeta' }).waitFor();
        assert.equal(await page.locator('#foxmind-product').count(), 1, 'el asistente sigue en el tema anterior hasta 11e');
        await page.getByLabel('Nombre de la carpeta').fill('Ciencias para repasar');
        await page.getByRole('button', { name: 'Guardar y salir', exact: true }).click();
        await page.getByRole('heading', { name: 'Mi estudio', level: 1 }).waitFor();
        const borradores = page.getByRole('region', { name: 'Carpetas a medio crear' });
        await borradores.getByText('Ciencias para repasar', { exact: true }).waitFor();
        await borradores.getByText(/^Borrador · quedaste en el paso 1, «Tu carpeta» · guardado hoy$/).waitFor();
        assert.equal(await carpetas(page), 1);
      });

      await t.test('la búsqueda encuentra el borrador y eliminarlo pide confirmación', async () => {
        await page.getByLabel('Buscar carpeta').fill('zzz');
        await page.getByText('No encontramos esa carpeta').waitFor();
        await page.getByRole('button', { name: 'Limpiar búsqueda', exact: true }).click();
        await page.getByRole('button', { name: 'Eliminar borrador Ciencias para repasar', exact: true }).click();
        const confirmar = page.getByRole('dialog', { name: '¿Eliminar este borrador?', exact: true });
        await confirmar.getByRole('button', { name: 'Eliminar borrador', exact: true }).click();
        await confirmar.waitFor({ state: 'hidden' });
        await page.getByText('Todavía no tenés carpetas').waitFor();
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
