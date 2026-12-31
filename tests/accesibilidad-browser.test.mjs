// Issue #235, etapa 1: las preferencias de accesibilidad en la aplicación real, con cuentas sintéticas y base propia.
// Lo elegido en el panel se guarda en la cuenta y vuelve en otro equipo; la página ya sale dibujada con eso, sin
// parpadeo; cerrar la sesión deja el equipo de fábrica; el docente no recibe lo que eligió el estudiante; y con todo
// al máximo las pantallas principales no desbordan a 375 ni a 1280 px. Las capturas quedan en la carpeta del recorrido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { withJourney } from './p9-journey-helpers-current.mjs';
import { ok } from './p9-journey-helpers.mjs';
import { password, trackPageErrors } from './p4-integration-helpers.mjs';
import { medirPagina } from './helpers/rediseno/verificar-accesibilidad.mjs';

const atributos = page => page.evaluate(() => Object.fromEntries(Object.entries(document.documentElement.dataset).filter(([clave]) => /^fm[A-Z]/.test(clave))));
const TODO = { fmTextSize: '150', fmContrast: 'high', fmFont: 'dyslexia', fmSpacing: 'wide' };
const guardado = page => page.waitForResponse(r => new URL(r.url()).pathname === '/api/v1/account' && r.request().method() === 'PATCH');
async function elegir(page, opciones) {
  await page.getByRole('button', { name: 'Accesibilidad', exact: true }).first().click();
  const panel = page.getByRole('dialog', { name: 'Accesibilidad', exact: true });
  for (const [grupo, opcion] of opciones) await panel.getByRole('group', { name: grupo, exact: true }).getByRole('radio', { name: opcion }).check({ force: true });
  const respuesta = guardado(page);
  await panel.getByRole('button', { name: 'Cerrar panel', exact: true }).click();
  assert.equal((await respuesta).status(), 200);
}
async function entrar(page, origin, email) {
  await page.goto(`${origin}/sign-in`);
  await page.getByLabel('Correo electrónico', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await page.waitForURL(url => url.pathname !== '/sign-in');
}

test('accesibilidad: lo elegido acompaña a la cuenta, sin parpadeo, y no pasa a quien use después el equipo', { timeout: 300000 }, async () => {
  await withJourney('accesibilidad', async ({ T, S, runtime, scratch, browser, room, errors }) => {
    const { origin } = runtime, alumno = S.page;
    await alumno.goto(`${origin}/inicio`);
    await alumno.getByRole('heading', { level: 1 }).waitFor();
    assert.deepEqual(await atributos(alumno), {}, 'una cuenta nueva empieza con los valores de fábrica');
    await elegir(alumno, [['Tamaño', '150 %'], ['Contraste', 'Alto'], ['Fuente', 'Para dislexia'], ['Espaciado', 'Amplio']]);
    assert.deepEqual(await atributos(alumno), TODO);
    assert.deepEqual((await ok(alumno, 'GET', '/account')).accessibility,
      { textSize: '150', contrast: 'high', font: 'dyslexia', spacing: 'wide', motion: 'auto', readingSpeed: '1' });

    // Sin parpadeo: cuando aparece <body> ya está elegido, y no cambia más en toda la carga.
    await alumno.addInitScript(() => {
      window.__pasos = [];
      const anotar = () => { const valor = document.documentElement.dataset.fmTextSize ?? 'de fábrica'; if (document.body && window.__pasos.at(-1) !== valor) window.__pasos.push(valor); };
      new MutationObserver(anotar).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-fm-text-size'] });
    });
    await alumno.goto(`${origin}/inicio`, { waitUntil: 'networkidle' });
    assert.deepEqual(await alumno.evaluate(() => window.__pasos), ['150'], 'la página se dibuja una sola vez, ya con lo elegido');

    // Otro equipo: la pantalla de acceso está de fábrica y al entrar llega lo de la cuenta.
    const contexto = await browser.newContext({ viewport: { width: 1280, height: 900 } }), otro = await contexto.newPage();
    trackPageErrors(otro, errors);
    await otro.goto(`${origin}/sign-in`);
    assert.deepEqual(await atributos(otro), {});
    await entrar(otro, origin, S.email);
    await otro.waitForFunction(() => document.documentElement.dataset.fmFont === 'dyslexia');
    assert.deepEqual(await atributos(otro), TODO);

    // Las pantallas principales con todo al máximo, a los dos anchos.
    const fallas = [];
    const recorrer = async (quien, page, rutas) => {
      for (const ancho of [375, 1280]) for (const ruta of rutas) {
        await page.setViewportSize({ width: ancho, height: 900 });
        await page.goto(`${origin}${ruta}`, { waitUntil: 'networkidle' });
        await page.getByRole('heading', { level: 1 }).first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        const { sobra, ...listas } = await page.evaluate(medirPagina);
        if (sobra) {
          const culpables = await page.evaluate(() => [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
            .slice(0, 4).map(e => `${e.tagName}.${e.className} «${(e.textContent ?? '').slice(0, 20)}»`));
          fallas.push(`${quien} ${ruta} a ${ancho} px desborda ${sobra} px: ${culpables.join(', ')}`);
        }
        for (const [que, donde] of Object.entries(listas)) if (donde.length) fallas.push(`${quien} ${ruta} a ${ancho} px ${que}: ${donde.slice(0, 5).join(', ')}`);
        await page.screenshot({ path: join(scratch, `${quien}${ruta.replaceAll('/', '-').replace(room.id, 'aula')}-${ancho}.png`), fullPage: true });
      }
    };
    const aula = ['plan', 'actividades', 'muro', 'biblioteca'].map(seccion => `/aulas/${room.id}/${seccion}`);
    await recorrer('estudiante', otro, ['/inicio', '/mis-aulas', '/carpetas-de-estudio', '/agenda', '/notificaciones', '/profile', ...aula]);

    // El docente no recibe lo que eligió el estudiante: ninguna respuesta de la API lo nombra, salvo las de su propia cuenta.
    const nombradas = [], lecturas = [];
    // `requestfinished` y no `response`: el canal de avisos en vivo no termina nunca y no se puede leer entero.
    T.page.on('requestfinished', pedido => {
      const { pathname } = new URL(pedido.url());
      if (!pathname.startsWith('/api/v1/') || ['/api/v1/account', '/api/v1/auth/session'].includes(pathname)) return;
      lecturas.push(pedido.response().then(respuesta => respuesta.text()).then(texto => { if (/accessibility|dyslexia/.test(texto)) nombradas.push(pathname); }, () => {}));
    });
    await T.page.goto(`${origin}/inicio`);
    // De fábrica, en el celular el chat entra justo debajo de la barra de arriba, sin desplazar la página.
    await T.page.setViewportSize({ width: 375, height: 800 });
    await T.page.goto(`${origin}/foxy-ai`, { waitUntil: 'networkidle' });
    assert.equal(await T.page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 0, 'el chat no desplaza la página');
    await elegir(T.page, [['Tamaño', '150 %'], ['Contraste', 'Alto'], ['Fuente', 'Para dislexia'], ['Espaciado', 'Amplio']]);
    await recorrer('docente', T.page, ['/inicio', '/mis-aulas', '/foxy-ai', '/agenda', ...aula, `/aulas/${room.id}/estudiantes`, `/aulas/${room.id}/progreso`]);
    await Promise.all(lecturas);
    assert.ok(lecturas.length > 5);
    assert.deepEqual(nombradas, []);
    assert.deepEqual(fallas, []);

    // Mi perfil dice lo elegido; cerrar la sesión deja el equipo de fábrica, y la cuenta lo conserva.
    await otro.goto(`${origin}/profile`);
    await otro.getByText('Tamaño: 150 % · Contraste: Alto · Fuente: Para dislexia · Espaciado: Amplio', { exact: true }).waitFor();
    await otro.getByRole('region', { name: 'Tu cuenta', exact: true }).getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
    await otro.waitForURL(url => url.pathname === '/sign-in');
    assert.deepEqual(await atributos(otro), {}, 'quien use después este equipo no hereda lo elegido');
    await entrar(otro, origin, S.email);
    await otro.waitForFunction(() => document.documentElement.dataset.fmFont === 'dyslexia');
    await contexto.close();
  });
});
