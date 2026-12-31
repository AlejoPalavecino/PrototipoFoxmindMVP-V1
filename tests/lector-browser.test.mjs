// Issue #235, etapa 2: lo que cada pantalla real le entrega a un lector y a quien usa sólo el teclado, con cuentas
// sintéticas y base propia. Mide nombres, títulos, tablas, contraste y foco; escuchar un lector real lo hace una persona.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { createActivity, withJourney } from './p9-journey-helpers-current.mjs';
import { revisarPantalla } from './helpers/lector.mjs';

test('lector: la medición encuentra lo que tiene que encontrar', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const medir = async cuerpo => {
      await page.setContent(`<!doctype html><html lang="es"><head><title>Prueba</title><style>:focus-visible{outline:3px solid #000}.sin:focus-visible{outline:0}</style></head><body><main><h1>Prueba</h1>${cuerpo}</main></body></html>`);
      return revisarPantalla(page);
    };
    assert.deepEqual(await medir('<button>Uno</button><a href="#x">Dos</a><table><caption>Notas</caption><tr><th scope="col">A</th></tr></table>'), []);
    assert.deepEqual(await medir('<button aria-label="Abrir Guía" aria-describedby="d"><b>Guía</b><small id="d">Vence hoy</small></button>'), []);
    for (const [cuerpo, esperado] of [
      ['<table><tr><th scope="col">A</th></tr></table>', /^tabla sin título/],
      ['<span aria-label="3 entregas">3</span>', /^nombre en un elemento sin rol/],
      ['<h3>Salta un nivel</h3>', /^heading-order/],
      ['<button aria-label="Enviar">Guardar</button>', /^label-content-name-mismatch/],
      ['<button aria-label="Abrir Guía">Guía<small>Vence hoy</small></button>', /^label-content-name-mismatch/],
      ['<button class="sin">Sin marca</button>', /^foco sin marca/],
      ['<button id="a">Uno</button><button>Dos</button><script>a.addEventListener("keydown",e=>e.key==="Tab"&&e.preventDefault())</script>', /^el foco queda atrapado/],
      ['<button onfocus="this.blur()">No se queda</button>', /^no llega con Tab/],
    ]) assert.ok((await medir(cuerpo)).some(problema => esperado.test(problema)), `no encontró ${esperado} en ${cuerpo}`);
  } finally { await browser.close(); }
});

test('lector: cada pantalla tiene nombres, títulos, tablas y foco que se pueden seguir sin verla', { timeout: 600000 }, async () => {
  await withJourney('lector', async world => {
    const { T, S, runtime: { origin }, room, browser } = world, fallas = [], titulos = {};
    const actividad = await createActivity(world, 'QUESTIONNAIRE');
    const recorrer = async (quien, page, anchos, rutas) => {
      for (const ancho of anchos) for (const ruta of rutas) {
        await page.setViewportSize({ width: ancho, height: 900 });
        await page.goto(`${origin}${ruta}`, { waitUntil: 'networkidle' });
        await page.getByRole('heading', { level: 1 }).first().waitFor();
        titulos[`${quien} ${ruta}`] = await page.title();
        const lugar = `${quien} ${ruta.replace(room.id, 'aula').replace(actividad.id, 'actividad')} a ${ancho} px`;
        for (const falla of await revisarPantalla(page)) fallas.push(`${lugar}: ${falla}`);
      }
    };
    const aula = seccion => `/aulas/${room.id}/${seccion}`, comunes = ['/inicio', '/mis-aulas', '/agenda', '/notificaciones', '/profile'];
    const delAula = [...['plan', 'actividades', 'muro', 'biblioteca', 'estudiantes', 'progreso'].map(aula), aula(`actividades/${actividad.id}`)];
    const contexto = await browser.newContext(), visita = await contexto.newPage();
    await Promise.all([
      recorrer('visita', visita, [1280], ['/sign-in', '/register', '/forgot-password', '/recover-password', '/verify-email', '/no-existe']),
      recorrer('docente', T.page, [1280, 375], [...comunes, '/foxy-ai', ...delAula, aula('historial'), aula('ajustes')]),
      recorrer('estudiante', S.page, [1280, 375], [...comunes, '/carpetas-de-estudio', ...delAula]),
    ]);
    await contexto.close();
    assert.deepEqual(fallas, []);
    // Al cambiar de sección, el título de la página dice dónde está (WCAG 2.4.2).
    const delTitulo = delAula.map(ruta => titulos[`docente ${ruta}`]).slice(0, 6);
    assert.equal(new Set(delTitulo).size, 6, delTitulo.join(' | '));
    assert.ok(delTitulo.every(titulo => titulo.includes(room.name ?? 'P9 lector classroom') && titulo.endsWith('· FoxMind')), delTitulo.join(' | '));
  });
});
