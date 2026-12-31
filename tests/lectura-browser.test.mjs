// Issue #235, etapa 3: «Escuchar» en la aplicación real, con una voz simulada (este entorno no tiene voces instaladas).
// Cuentas sintéticas y base propia; Foxy y la carpeta de estudio son respuestas de prueba de la API, sin proveedor ni gasto.
// Oír una voz de verdad en cada navegador lo hace una persona: docs/verification/accesibilidad-guiones-lector.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createActivity, publishSavedGrade, startPublic, withJourney } from './p9-journey-helpers-current.mjs';
import { editorHeaders, ok, rootOf } from './p9-journey-helpers.mjs';
import { password } from './p4-integration-helpers.mjs';
import { diagramSamples } from './helpers/diagram-samples.mjs';
import { escuchar, llegarConTab, revisarPantalla, usar } from './helpers/lector.mjs';
import { medirPagina } from './helpers/rediseno/verificar-accesibilidad.mjs';
import { VOCES, oirTodo, simularVoz } from './helpers/voz.mjs';

const json = cuerpo => ({ status: 200, contentType: 'application/json', body: JSON.stringify(cuerpo) });
const boton = (lugar, name) => lugar.getByRole('button', { name, exact: typeof name === 'string' });
const reproductor = lugar => lugar.getByRole('group', { name: 'Lectura en voz alta', exact: true });
const ultima = page => page.evaluate(() => window.voz.dichas.at(-1));
const terminar = page => page.evaluate(() => window.voz.terminar());
/** En la página: el comienzo de la oración que suena no quedó debajo de una barra ni fuera de la pantalla. */
const seVeLaOracion = () => { const [rango] = CSS.highlights.get('fmr-oracion') ?? [], caja = rango?.getClientRects()[0];
  return Boolean(caja) && rango.startContainer.parentElement.contains(document.elementFromPoint(caja.left + 3, caja.top + caja.height / 2)); };
const abrir = async (page, url) => { await page.goto(url, { waitUntil: 'networkidle' }); await page.getByRole('heading', { level: 1 }).first().waitFor(); };
/** Toca «Escuchar», lee todo y devuelve lo que dijo. */
async function leer(page, control) { await page.evaluate(() => { window.voz.dichas.length = 0; }); await control.click(); await page.waitForFunction(() => window.voz.dichas.length); return oirTodo(page); }

const respuesta = { schemaVersion: 'foxy-answer-v1', title: 'La luz', warnings: [], missingInformation: [],
  markdown: '## Cómo viaja\n\nLa luz viaja en **línea recta**. ¿Y si algo la frena?\n\n1. Se refleja\n2. Se refracta\n\n| Medio | Velocidad |\n| --- | --- |\n| Agua | Menor |\n| Aire | |\n\nListo.' };
const DICHO = ['Cómo viaja', 'La luz viaja en línea recta.', '¿Y si algo la frena?', '1: Se refleja', '2: Se refracta', 'Medio: Agua', 'Velocidad: Menor', 'Medio: Aire', 'Listo.'];

test('escuchar: en cada texto largo, con la voz del dispositivo, y la velocidad acompaña a la cuenta', { timeout: 300000 }, async () => {
  await withJourney('lectura', async world => {
    const { T, S, runtime: { origin }, room, browser } = world, raiz = rootOf(room), aula = seccion => `${origin}/aulas/${room.id}/${seccion}`;
    const cuestionario = await createActivity(world, 'QUESTIONNAIRE'), practico = await createActivity(world, 'ASSIGNMENT');
    const { attempt, editor } = await startPublic(world, practico);
    await ok(S.page, 'POST', `${raiz}/attempts/${attempt.id}/submit-practical`, { revision: attempt.revision, confirm: true }, editorHeaders(editor));
    await publishSavedGrade(world, attempt.id, '8', 'Muy claro. Falta un ejemplo.');
    for (const { page } of [T, S]) await page.context().addInitScript(simularVoz, VOCES);
    await Promise.all([docente(T.page, origin), (async () => {
      const page = S.page;
      await page.setViewportSize({ width: 1280, height: 900 });
      // La consigna y cada pregunta de un cuestionario, con sus opciones.
      await abrir(page, aula(`actividades/${cuestionario.id}`));
      assert.deepEqual(await leer(page, boton(page, 'Escuchar la consigna')), ['Joined original instructions']);
      await boton(page, 'Empezar').click();
      await boton(page.getByRole('navigation', { name: 'Preguntas', exact: true }), /^Pregunta 2, /).click();
      assert.deepEqual(await leer(page, boton(page, 'Escuchar la pregunta')), ['Choose the first option', 'Selected single answer', 'Hidden single distractor']);
      assert.equal(await page.getByRole('radio').first().isChecked(), false, 'escuchar no responde');
      await boton(page, 'Escuchar la pregunta').click();
      await boton(page.getByRole('navigation', { name: 'Preguntas', exact: true }), /^Pregunta 3, /).click();
      await page.waitForFunction(() => !window.voz.actual);
      assert.equal((await leer(page, boton(page, 'Escuchar la pregunta')))[0], 'Choose two of three correct options', 'pasar a otra pregunta corta la anterior');

      // La devolución publicada, por secciones.
      await abrir(page, aula(`actividades/${practico.id}`));
      await boton(page, 'Ver devolución').first().click();
      const dicho = await leer(page, boton(page, 'Escuchar la devolución'));
      assert.deepEqual(dicho.slice(-2), ['Muy claro.', 'Falta un ejemplo.']);

      // Un material de texto de la biblioteca.
      const [unidad] = (await ok(page, 'GET', raiz)).units;
      const material = { id: randomUUID(), title: 'La célula', fileId: randomUUID(), fileName: 'celula.pdf', extension: 'pdf', sizeBytes: '10', unitId: unidad.id, topicId: unidad.topics[0].id,
        ready: true, previewable: false, linked: false, deleted: false, deletionPending: false, contentKind: 'TEXT', body: 'Primer renglón\nSegundo renglón. Fin.' };
      await page.route(url => url.pathname === `/api/v1${raiz}/library`, route => route.fulfill(json([material])));
      await abrir(page, aula('biblioteca'));
      await boton(page, 'Abrir material: La célula').click();
      assert.deepEqual(await leer(page, boton(page, 'Escuchar el material')), ['Primer renglón', 'Segundo renglón.', 'Fin.']);
      await estudio(page, origin);
    })()]);

    // La velocidad vuelve al entrar en otro equipo; la voz elegida es de cada equipo.
    assert.equal((await ok(T.page, 'GET', '/account')).accessibility.readingSpeed, '1.5');
    const contexto = await browser.newContext({ viewport: { width: 1280, height: 900 } }), otro = await contexto.newPage();
    await contexto.addInitScript(simularVoz, VOCES);
    await otro.goto(`${origin}/sign-in`);
    await otro.getByLabel('Correo electrónico', { exact: true }).fill(T.email);
    await otro.getByLabel('Contraseña', { exact: true }).fill(password);
    await boton(otro, 'Iniciar sesión').click();
    await otro.waitForURL(url => url.pathname !== '/sign-in');
    await boton(otro, 'Accesibilidad').first().click();
    const grupo = otro.getByRole('group', { name: 'Leer en voz alta', exact: true });
    await grupo.getByRole('radio', { name: '1,5×', exact: true, checked: true }).waitFor();
    assert.equal(await grupo.getByRole('combobox', { name: 'Voz', exact: true }).inputValue(), 'mexico');

    // Sin una voz en español instalada no se ofrece, y el panel dice por qué y cómo sumarla.
    await contexto.addInitScript(simularVoz, VOCES.slice(0, 2));
    await abrir(otro, aula('actividades'));
    assert.equal(await boton(otro, /^Escuchar/).count(), 0);
    await boton(otro, 'Accesibilidad').first().click();
    await grupo.getByText('Este navegador no tiene una voz en español instalada.', { exact: true }).waitFor();
    assert.equal(await grupo.getByRole('radio').count(), 0);
    assert.deepEqual(await revisarPantalla(otro), []);
    await contexto.close();
  });
});

async function docente(page, origin) {
  const id = randomUUID(), turno = randomUUID(), conversacion = { id, title: 'La luz', context: { kind: 'GENERAL' }, revision: '1', updatedAt: '2026-12-30T10:00:00.000Z' };
  const turnos = [{ id: turno, sequence: 1, purpose: 'CHAT', message: '¿Cómo viaja la luz?', errorCode: null, createdAt: '2026-12-30T10:00:00.000Z', state: 'READY', answer: respuesta }];
  await page.route(url => url.pathname.startsWith('/api/v1/foxy-ai/conversations'), route => {
    const ruta = new URL(route.request().url()).pathname.slice('/api/v1/foxy-ai/conversations'.length);
    if (ruta === `/${id}`) return route.fulfill(json(conversacion));
    if (ruta === `/${id}/turns`) return route.fulfill(json({ items: turnos, nextAfterSequence: null }));
    if (ruta.endsWith('/citations')) return route.fulfill(json([]));
    return route.fulfill(json({ items: ruta ? [] : [conversacion], next: null, nextAfterId: null }));
  });
  await page.setViewportSize({ width: 1280, height: 700 });
  await abrir(page, `${origin}/foxy-ai/${id}`);
  const control = boton(page, 'Escuchar');
  await control.waitFor();
  // Con el teclado: el foco queda en el mismo botón, que pasa a pausar.
  await escuchar(page);
  await usar(page, control);
  await reproductor(page).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Pausar');
  assert.deepEqual(await ultima(page), { texto: DICHO[0], voz: 'mexico', idioma: 'es-MX', velocidad: 1 });
  await terminar(page);
  assert.equal((await ultima(page)).texto, DICHO[1]);
  assert.equal(await page.evaluate(() => window.voz.marcada()), DICHO[1], 'la oración que suena queda marcada');
  await page.waitForFunction(seVeLaOracion);
  assert.deepEqual(await page.evaluate(() => window.oido), [], 'mientras suena no se anuncia nada');
  assert.deepEqual(await revisarPantalla(page), []);

  // Pausar y seguir retoman la oración; la velocidad cambia en el momento y se guarda en la cuenta.
  await usar(page, boton(page, 'Pausar'));
  assert.equal(await page.evaluate(() => window.voz.actual), null);
  await usar(page, boton(page, 'Seguir'));
  assert.equal((await ultima(page)).texto, DICHO[1]);
  const guardado = page.waitForResponse(r => new URL(r.url()).pathname === '/api/v1/account' && r.request().method() === 'PATCH');
  await reproductor(page).getByRole('radio', { name: '1,5', exact: true }).check({ force: true });
  assert.deepEqual(await ultima(page), { texto: DICHO[1], voz: 'mexico', idioma: 'es-MX', velocidad: 1.5 });
  assert.equal((await guardado).status(), 200);

  // Detener devuelve el foco a «Escuchar»; leída entera dice lo que se ve, sin signos de formato.
  await usar(page, boton(page, 'Detener'));
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Escuchar');
  assert.equal(await page.evaluate(() => CSS.highlights.has('fmr-oracion')), false);
  assert.deepEqual(await leer(page, control), DICHO);
  await control.waitFor();

  // Las acciones no heredan el ancho del panel «Accesibilidad»: en escritorio el reproductor entra en un renglón.
  await control.click();
  assert.ok((await reproductor(page).boundingBox()).height < 60);
  await boton(page, 'Detener').click();

  // Un celular con la letra al máximo: el reproductor entra y nada desborda.
  await page.setViewportSize({ width: 375, height: 700 });
  await control.click();
  assert.ok((await reproductor(page).boundingBox()).height < 100, 'no tapa lo que se lee');
  assert.equal(await boton(page, 'Copiar').count(), 0, 'mientras lee, sólo sus controles');
  for (const tamano of ['100', '150']) {
    await page.evaluate(valor => { document.documentElement.dataset.fmTextSize = valor; }, tamano);
    assert.equal((await page.evaluate(medirPagina)).sobra, 0, `a 375 px con ${tamano} %`);
    await terminar(page); await page.waitForFunction(seVeLaOracion);
  }
  await page.setViewportSize({ width: 1280, height: 900 });

  // Si la voz falla lo dice, y cambiar de pantalla corta la lectura.
  await page.evaluate(() => window.voz.fallar());
  await page.getByText('No pudimos leerlo con la voz de tu dispositivo.', { exact: true }).waitFor();
  await control.click();
  assert.ok(await page.evaluate(() => Boolean(window.voz.actual)));
  await page.getByRole('navigation').getByRole('link', { name: 'Agenda', exact: true }).first().click();
  await page.waitForURL('**/agenda');
  assert.deepEqual(await page.evaluate(() => [window.voz.actual, CSS.highlights.has('fmr-oracion')]), [null, false]);
}

async function estudio(page, origin) {
  const id = randomUUID(), apunte = '# La célula\n\nEs la unidad de la vida.\n\n## Para comprobar\n\n¿Qué es?';
  const detalle = { folder: { id, name: 'Biología', status: 'ACTIVE', academicYear: 2026, bannerKey: 'math', revision: '1', linkedClassroomId: null, planFileId: null, materials: [],
    units: [{ id: 'u1', title: 'Célula', topics: [{ id: 't1', title: 'Partes' }] }] }, sources: [], exams: [], scheduledReviewSessions: [], memory: {}, practices: [], imageGenerationAvailable: false,
  creations: [{ id: 'e1', title: 'Digestión', kind: 'OUTLINE', markdown: '', conversationId: 'chat', diagram: diagramSamples.PROCESS }, { id: 'n1', title: 'La célula', kind: 'NOTE', markdown: apunte, conversationId: 'chat' }],
  conversations: [{ id: 'chat', title: 'Para la prueba', turns: [{ id: 'm1', role: 'user', content: 'Un esquema' }, { id: 'm2', role: 'assistant', creationId: 'e1' }, { id: 'm3', role: 'assistant', creationId: 'n1' }] }] };
  await page.route(url => url.pathname.startsWith(`/api/v1/study-folders/${id}`), route =>
    route.fulfill(json(new URL(route.request().url()).pathname.endsWith('/progress-sharing') ? { enabled: false, consentVersion: null } : detalle)));
  await abrir(page, `${origin}/carpetas-de-estudio/${id}`);
  const controles = boton(page, 'Escuchar');
  await controles.nth(1).waitFor();
  // El esquema se escucha como lista: cada parte con su explicación, y nada de los botones que lo rodean.
  const esquema = await leer(page, controles.first()), { nodes } = diagramSamples.PROCESS;
  assert.equal(esquema[0], 'Digestión');
  for (const { label } of nodes) assert.ok(esquema.some(oracion => oracion.includes(label)), `falta ${label}: ${esquema.join(' | ')}`);
  assert.ok(!esquema.some(oracion => /Ponete a prueba|Leer como lista|Exportar|Oración \d/u.test(oracion)), esquema.join(' | '));
  const nota = await leer(page, controles.nth(1));
  assert.ok(nota.includes('Es la unidad de la vida.') && !nota.some(oracion => oracion.includes('#')), nota.join(' | '));
  await llegarConTab(page, controles.nth(1));
}
