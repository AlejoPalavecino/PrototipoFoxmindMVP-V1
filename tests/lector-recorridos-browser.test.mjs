// Issue #235, etapa 2: las tareas completas, sin mouse, y las pantallas con contenido. Cuentas sintéticas y base propia; las
// conversaciones de Foxy y la carpeta de estudio son respuestas de prueba de la API, sin proveedor de IA ni gasto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createActivity, withJourney } from './p9-journey-helpers-current.mjs';
import { request } from './p9-journey-helpers.mjs';
import { diagramSamples } from './helpers/diagram-samples.mjs';
import { escuchar, llegarConTab, revisarPantalla, revisarVentana, usar } from './helpers/lector.mjs';

const json = cuerpo => ({ status: 200, contentType: 'application/json', body: JSON.stringify(cuerpo) });
const parrafo = 'La luz viaja en **línea recta** hasta que algo la frena o la desvía.\n\n';
const boton = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });

const temas = [{ id: 't1', title: 'Ecuaciones' }, { id: 't2', title: 'Fracciones' }];
const pregunta = (id, topicId, type = 'SINGLE') => ({ id, topicId, type, prompt: `¿Cuánto vale x en ${id}?`, explanation: 'Se despeja x.',
  options: type === 'TRUE_FALSE' ? [{ id: 'a', text: 'Verdadero' }, { id: 'b', text: 'Falso' }] : [{ id: 'a', text: 'Tres' }, { id: 'b', text: 'Cuatro' }], correctOptionIds: ['a'] });
const practica = { id: 'p1', kind: 'QUIZ', status: 'IN_PROGRESS', title: 'Ecuaciones y fracciones', answers: {}, settings: { difficulty: 'MEDIUM', correctionMode: 'IMMEDIATE', questionTypes: ['SINGLE'] },
  questions: [pregunta('q1', 't1'), pregunta('q2', 't2'), pregunta('q3', 't2', 'TRUE_FALSE')] };
const terminada = { ...practica, id: 'p2', attemptNumber: 1, status: 'FINALIZED', answers: { q1: 'a', q2: 'b', q3: 'b' }, finalizedAt: '2026-12-20T10:00:00.000Z',
  result: { questions: [{ id: 'q1', topicId: 't1', score: 1 }, { id: 'q2', topicId: 't2', score: 0 }, { id: 'q3', topicId: 't2', score: 0 }] } };
const carpeta = id => ({ folder: { id, name: 'Matemática', status: 'ACTIVE', academicYear: 2026, bannerKey: 'math', revision: '1', linkedClassroomId: null, planFileId: null, materials: [],
  units: [{ id: 'u1', title: 'Álgebra', topics: temas }] }, sources: [], exams: [], scheduledReviewSessions: [], memory: {}, practices: [practica, terminada], imageGenerationAvailable: false,
  creations: [{ id: 'e1', title: 'Digestión', kind: 'OUTLINE', markdown: '', conversationId: 'chat', diagram: diagramSamples.PROCESS }],
  conversations: [{ id: 'chat', title: 'Para la prueba', turns: [{ id: 'm1', role: 'user', content: 'Quiero practicar' }, { id: 'm2', role: 'assistant', practiceId: 'p1' },
    { id: 'm3', role: 'assistant', practiceId: 'p2' }, { id: 'm4', role: 'assistant', creationId: 'e1' }, { id: 'm5', role: 'assistant', content: parrafo }] }] });

test('recorridos: entregar, corregir, conversar con Foxy y practicar, sin mouse', { timeout: 600000 }, async () => {
  await withJourney('recorridos', async world => {
    const { T, S, runtime: { origin }, room } = world, fallas = [];
    const anotar = (lugar, lista) => { for (const falla of lista) fallas.push(`${lugar}: ${falla}`); };
    const aula = seccion => `${origin}/aulas/${room.id}/${seccion}`;
    const abrir = async (page, url) => { await page.goto(url, { waitUntil: 'networkidle' }); await page.getByRole('heading', { level: 1 }).first().waitFor(); };
    const actividad = await createActivity(world, 'QUESTIONNAIRE'), hoy = new Date().toISOString().slice(0, 10);
    for (const [title, desde, hasta, category] of [['Clase de Historia', '09:00', '10:00', 'CLASS'], ['Parcial', '14:00', '15:00', 'EVALUATION'], ['Reunión de área', '16:00', '17:00', 'MEETING']])
      await request(T.page, 'PUT', `/agenda/events/${randomUUID()}`, { title, description: '', category, repeat: { kind: 'NONE' },
        schedule: { kind: 'TIMED', timeZone: 'UTC', startLocal: `${hoy}T${desde}`, endLocal: `${hoy}T${hasta}` } });

    // El estudiante responde y entrega.
    let page = S.page;
    await page.setViewportSize({ width: 1280, height: 900 });
    await abrir(page, aula(`actividades/${actividad.id}`));
    await usar(page, boton(page, 'Empezar'));
    await llegarConTab(page, page.getByRole('textbox', { name: 'Respuesta a la pregunta 1', exact: true }));
    anotar('responder', await revisarPantalla(page));
    await llegarConTab(page, page.getByRole('textbox', { name: 'Respuesta a la pregunta 1', exact: true }));
    await page.keyboard.type('Se despeja la incógnita.');
    const preguntas = page.getByRole('navigation', { name: 'Preguntas', exact: true });
    await usar(page, preguntas.getByRole('button', { name: /^Pregunta 2, / }));
    await usar(page, page.getByRole('radio').first(), 'Space');
    await usar(page, preguntas.getByRole('button', { name: /^Pregunta 3, / }));
    await usar(page, page.getByRole('checkbox', { name: 'Selected multiple A', exact: true }), 'Space');
    await usar(page, boton(page, 'Revisar respuestas'));
    await page.getByRole('heading', { name: 'Revisá antes de entregar', exact: true }).waitFor();
    anotar('confirmar la entrega', await revisarPantalla(page));
    await usar(page, boton(page, 'Entregar cuestionario'));
    await page.getByRole('heading', { name: 'Listo, tu trabajo llegó.', exact: true }).waitFor();
    anotar('entregado', await revisarPantalla(page));

    // El docente corrige y publica.
    page = T.page;
    await abrir(page, aula(`actividades/${actividad.id}`));
    await usar(page, page.getByRole('group', { name: 'Vista de la actividad' }).getByRole('button', { name: /^Entregas/ }));
    await boton(page, 'Corregir · Intento 1').waitFor();
    anotar('entregas', await revisarPantalla(page));
    await usar(page, boton(page, 'Corregir · Intento 1'));
    const mesa = page.getByRole('region', { name: 'Corrección privada del intento', exact: true });
    await llegarConTab(page, mesa.getByLabel('Puntos de la pregunta 1', { exact: true }));
    await page.keyboard.type('1,50');
    anotar('corregir', await revisarPantalla(page));
    await usar(page, mesa.getByRole('button', { name: 'Guardar borrador', exact: true }));
    await page.waitForResponse(r => r.url().endsWith('/grading') && r.request().method() === 'POST');
    await usar(page, mesa.getByRole('button', { name: 'Publicar devolución', exact: true }));
    anotar('confirmar la publicación', await revisarPantalla(page));
    await usar(page, mesa.getByRole('button', { name: 'Confirmar publicación', exact: true }));
    await mesa.getByText('Calificación publicada · solo consulta.', { exact: true }).waitFor();
    anotar('publicada', await revisarPantalla(page));
    await abrir(S.page, aula(`actividades/${actividad.id}`));
    anotar('devolución', await revisarPantalla(S.page));
    for (const [quien, p, seccion] of [['docente', T.page, 'progreso'], ['docente', T.page, 'estudiantes'], ['estudiante', S.page, 'progreso']]) {
      await abrir(p, aula(seccion)); anotar(`${quien} ${seccion} con notas`, await revisarPantalla(p));
    }

    // Agenda: las flechas recorren el mes y cada día dice qué tiene.
    await abrir(page, `${origin}/agenda`);
    const hoyCelda = page.locator(`.fmr-ag-celda[data-dia="${hoy}"]`);
    await hoyCelda.getByText('Clase de Historia').waitFor();
    assert.match(await hoyCelda.getAttribute('aria-label'), /, hoy, 3 eventos: Clase de Historia, Parcial y 1 más\. Ver el día$/u);
    await llegarConTab(page, hoyCelda);
    // Las flechas no salen de la grilla: en la primera semana visible no hay una anterior, así que se va a la siguiente. Después se vuelve a hoy.
    const semana = pasos => new Date(Date.parse(hoy) + pasos * 7 * 86400000).toISOString().slice(0, 10), enfocado = () => page.evaluate(() => document.activeElement.dataset.dia);
    const hayAnterior = await page.locator(`.fmr-ag-celda[data-dia="${semana(-1)}"]`).count() === 1, [ida, vuelta] = hayAnterior ? ['ArrowUp', 'ArrowDown'] : ['ArrowDown', 'ArrowUp'];
    await page.keyboard.press(ida);
    assert.equal(await enfocado(), semana(hayAnterior ? -1 : 1));
    await page.keyboard.press(vuelta);
    assert.equal(await enfocado(), hoy);
    for (const vista of ['Mes', 'Semana', 'Día']) { await page.getByRole('tab', { name: vista, exact: true }).click(); await page.waitForTimeout(300); anotar(`agenda ${vista}`, await revisarPantalla(page)); }
    await page.locator('.fmr-ag-ficha').first().getByText('Clase', { exact: true }).waitFor();

    // Las ventanas y los menús principales.
    const ventanas = async (p, ruta, nombres) => { for (const nombre of nombres) { await abrir(p, ruta); anotar(`ventana «${nombre}»`, await revisarVentana(p, p.locator('main').getByRole('button', { name: nombre }).first())); } };
    await Promise.all([
      (async () => {
        await ventanas(T.page, `${origin}/agenda`, [/^Crear evento$/, 'Cambiar colores']);
        await ventanas(T.page, `${origin}/foxy-ai`, ['Herramientas', 'Historial', /^Planificar una clase/, /^Pensar una rúbrica/]);
        await ventanas(T.page, aula('biblioteca'), ['Subir material']);
        await ventanas(T.page, aula('actividades'), ['Crear actividad', 'Invitar estudiantes']);
        await abrir(T.page, `${origin}/mis-aulas`);
        await usar(T.page, boton(T.page, 'Crear aula'));
        await T.page.locator('dialog[open]').waitFor(); await T.page.waitForTimeout(400);
        anotar('asistente del aula', await revisarPantalla(T.page));
        await T.page.keyboard.press('Escape');
        await T.page.locator('dialog[open]').waitFor({ state: 'detached' });
        await T.page.waitForFunction(() => document.activeElement?.id.endsWith('-tab-pending'));
      })(),
      (async () => {
        await ventanas(S.page, `${origin}/carpetas-de-estudio`, [/^Crear carpeta/]);
        await ventanas(S.page, `${origin}/mis-aulas`, ['Ingresar con un código']);
        // Un error de formulario se dice en el momento y queda unido a su campo.
        await usar(S.page, boton(S.page, 'Ingresar con un código'));
        const codigo = S.page.getByLabel('Código del aula', { exact: true });
        await llegarConTab(S.page, codigo); await escuchar(S.page); await S.page.keyboard.type('ZZZZZZZZ'); await S.page.keyboard.press('Enter');
        await S.page.locator('#codigo-aula[aria-invalid=true]').waitFor();
        const motivo = await S.page.locator('#codigo-aula-error').textContent();
        assert.ok((await codigo.getAttribute('aria-describedby')).split(' ').includes('codigo-aula-error'));
        assert.ok((await S.page.evaluate(() => window.oido)).includes(motivo.trim()), 'el error del código se anuncia');
        anotar('código equivocado', await revisarPantalla(S.page));
        await ventanas(S.page, `${origin}/profile`, ['Cambiar avatar', 'Cambiar accesibilidad']);
        await ventanas(S.page, aula('plan'), ['Más acciones del aula']);
      })(),
    ]);

    // Una conversación de Foxy con su respuesta y una carpeta de estudio con práctica, informe y esquema.
    await Promise.all([foxy(T.page, origin, abrir, anotar), estudio(S.page, origin, abrir, anotar)]);
    assert.deepEqual(fallas, []);
  });
});

async function foxy(page, origin, abrir, anotar) {
  const id = randomUUID(), turno = randomUUID(), conversacion = { id, title: 'La luz', context: { kind: 'GENERAL' }, revision: '1', updatedAt: '2026-12-30T10:00:00.000Z' };
  const respuesta = { schemaVersion: 'foxy-answer-v1', title: 'La luz', markdown: parrafo.repeat(3), warnings: [], missingInformation: [] };
  const base = { id: turno, sequence: 1, purpose: 'CHAT', message: '¿Cómo viaja la luz?', errorCode: null, createdAt: '2026-12-30T10:00:00.000Z', answer: null };
  let lecturas = 0;
  const actual = () => { lecturas++; return lecturas < 6 ? { ...base, state: 'RUNNING', partialMarkdown: parrafo.repeat(Math.ceil(lecturas / 2)) } : { ...base, state: 'READY', answer: respuesta }; };
  await page.route(url => url.pathname.startsWith('/api/v1/foxy-ai/conversations'), route => {
    const ruta = new URL(route.request().url()).pathname.slice('/api/v1/foxy-ai/conversations'.length);
    if (ruta === '') return route.fulfill(json({ items: [conversacion], next: null }));
    if (ruta === `/${id}`) return route.fulfill(json(conversacion));
    if (ruta === `/${id}/turns`) return route.fulfill(json({ items: [actual()], nextAfterSequence: null }));
    if (ruta === `/${id}/turns/${turno}`) return route.fulfill(json(actual()));
    if (ruta.endsWith('/citations')) return route.fulfill(json([]));
    if (ruta.endsWith('/visuals')) return route.fulfill(json({ items: [], nextAfterId: null }));
    return route.fulfill(json({ items: [], next: null, nextAfterId: null }));
  });
  await page.goto(`${origin}/foxy-ai/${id}`);
  await page.locator('.fmr-chat-parcial').waitFor();
  await escuchar(page);
  await page.getByRole('button', { name: /^Copiar/ }).first().waitFor({ timeout: 40000 }); await page.waitForTimeout(300);
  const oido = await page.evaluate(() => window.oido);
  if (!oido.includes('Respuesta de Foxy lista para leer.')) anotar('Foxy', [`no avisa que terminó: ${oido.join(' | ').slice(0, 300)}`]);
  if (oido.some(texto => texto.includes('línea recta'))) anotar('Foxy', ['lee la respuesta de a pedazos']);
  anotar('conversación con Foxy', await revisarPantalla(page));
}

async function estudio(page, origin, abrir, anotar) {
  const id = randomUUID();
  let detalle = carpeta(id), soltar;
  const enviada = new Promise(resolve => { soltar = resolve; });
  await page.route(url => url.pathname.startsWith(`/api/v1/study-folders/${id}`), async route => {
    const ruta = new URL(route.request().url()).pathname;
    if (ruta.includes('/chat-previews/')) return route.fulfill(json({ markdown: parrafo }));
    if (ruta.endsWith('/progress-sharing')) return route.fulfill(json({ enabled: false, consentVersion: null }));
    if (ruta.endsWith('/commands')) {
      const pedido = route.request().postDataJSON();
      if (pedido.action === 'CHAT') {
        await enviada;
        const [chat] = detalle.conversations, conversation = { ...chat, turns: [...chat.turns, { id: 'm6', role: 'user', content: pedido.message }, { id: 'm7', role: 'assistant', content: parrafo.repeat(2), text: parrafo.repeat(2) }] };
        detalle = { ...detalle, folder: { ...detalle.folder, revision: '2' }, conversations: [conversation] };
        return route.fulfill(json({ folder: detalle.folder, result: { status: 'COMPLETE', conversation } }));
      }
      return route.fulfill(json({ folder: detalle.folder, result: { status: 'COMPLETE' } }));
    }
    return route.fulfill(json(detalle));
  });
  await abrir(page, `${origin}/carpetas-de-estudio/${id}`);
  await page.getByText('línea recta').first().waitFor();
  anotar('carpeta de estudio', await revisarPantalla(page));
  for (const nombre of ['Herramientas', 'Historial']) anotar(`estudio, ventana «${nombre}»`, await revisarVentana(page, boton(page, nombre).first()));
  // La respuesta se escribe de a poco y no se lee hasta que termina.
  await escuchar(page);
  await llegarConTab(page, page.getByRole('textbox', { name: 'Mensaje para Foxy' })); await page.keyboard.type('¿Y las fracciones?'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.oido.includes('Foxy está escribiendo…')); await page.waitForTimeout(900); soltar();
  await page.waitForFunction(() => window.oido.includes('Respuesta de Foxy lista para leer.'));
  if (await page.evaluate(() => window.oido.some(texto => texto.includes('línea recta')))) anotar('estudio', ['lee la respuesta de a pedazos']);
  // La práctica, pregunta por pregunta.
  await usar(page, boton(page, /^(Empezar|Resolver|Seguir)/).first());
  await page.locator('dialog[open]').waitFor(); await page.waitForTimeout(400);
  anotar('práctica', await revisarPantalla(page));
  await usar(page, page.locator('dialog[open]').getByRole('radio').first(), 'Space');
  anotar('práctica respondida', await revisarPantalla(page));
}
