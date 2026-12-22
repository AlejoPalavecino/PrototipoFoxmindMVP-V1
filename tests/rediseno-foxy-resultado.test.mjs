import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { encodeFoxyQuiz } from '../src/core/domain/foxy/foxy-quiz.ts';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 9, TASK-007, parte 9f.1: el resultado se ve en una tarjeta dentro del hilo, con «Ver en grande», «Copiar»
// y «Otra versión» (FX-9). El recurso editable se crea recién al editar o al llevarlo a Actividades (FX-12).

const ROOM = '11111111-1111-4111-8111-111111111111';
const option = (text, correct) => ({ text, correct, feedback: correct ? 'Bien.' : 'Revisá.' });
const quiz = { objective: 'Reconocer fases.', instructions: 'Respondé.', questions: [
  { prompt: '¿Qué fase alinea los cromosomas?', options: [option('Metafase', true), option('Anafase', false)] },
  { type: 'DEVELOPMENT', prompt: 'Explicá la anafase.', options: [], criteria: ['Nombra la separación.'] },
] };
const plan = { title: 'Plan de luz', markdown: '## Inicio · 10 minutos\n\nPreguntá qué ven.', references: [], warnings: [], missingInformation: [] };
const turno = (purpose, answer, extra = {}) => ({ id: `turn-${purpose}`, sequence: 1, state: 'READY', purpose, message: `Pedido de ${purpose}`,
  answer, createdAt: '2026-12-10T10:00:00.000Z', citations: [], ...extra });

test('el texto para copiar lleva el título y el contenido; el quiz, sus respuestas marcadas y los criterios', () => {
  const { foxyResultadoTexto } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
  assert.equal(foxyResultadoTexto('Plan de luz', plan.markdown), 'Plan de luz\n\n## Inicio · 10 minutos\n\nPreguntá qué ven.');
  assert.equal(foxyResultadoTexto('Fases', encodeFoxyQuiz(quiz)), [
    'Fases', 'Objetivo: Reconocer fases.', 'Consigna: Respondé.',
    '1. ¿Qué fase alinea los cromosomas?\n   [x] Metafase\n   [ ] Anafase',
    '2. Explicá la anafase.\n   - Criterio: Nombra la separación.',
  ].join('\n\n'));
});

test('la tarjeta muestra el resultado y sus acciones; copiar no crea el recurso y avisa si lo copió', async () => {
  const { ResultadoFoxy } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
  const abiertos = [], traspasos = [], otras = [], copiados = [];
  const props = { turn: turno('ACTIVITY_IDEAS', { ...plan, markdown: encodeFoxyQuiz(quiz) }), answer: { ...plan, markdown: encodeFoxyQuiz(quiz) },
    titulo: 'Fases de la mitosis', destinos: ['3.º B'], onAbrir: () => abiertos.push(1), onHandoff: mode => traspasos.push(mode), onOtra: () => otras.push(1) };
  const html = renderToStaticMarkup(createElement(ResultadoFoxy, props));
  assert.match(html, /Fases de la mitosis/);
  assert.match(html, /1 pregunta de opción única y 1 de desarrollo/);
  assert.match(html, /En 3\.º B/);
  assert.match(html, /<li data-correcta="true">.*Metafase<span class="fmr-solo-lector"> \(correcta\)<\/span><\/li>/);
  assert.match(html, /Criterios de corrección/);
  assert.match(html, /Ver en grande: Fases de la mitosis/);
  assert.match(html, /Editar y guardar/);
  assert.match(html, /Preparar en Actividades/);
  assert.match(html, /Copiar/);
  assert.match(html, /Otra versión/);
  assert.deepEqual(abiertos, []);

  const prior = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async texto => { copiados.push(texto); } } } });
  const view = hookView(ResultadoFoxy, props);
  try {
    await view.flush();
    const respuesta = descendants(view.tree, n => n.type?.name === 'AccionesRespuesta')[0];
    const pie = hookView(respuesta.type, respuesta.props);
    await pie.flush();
    descendants(pie.tree, n => typeof n.props?.onCopiar === 'function')[0].props.onCopiar(); await pie.flush();
    assert.match(copiados[0], /^Fases de la mitosis\n\nObjetivo: Reconocer fases\./);
    assert.match(renderToStaticMarkup(pie.tree), /role="status" aria-live="polite">Copiamos el resultado\./);
    pie.close();
    respuesta.props.onOtra();
    const tarjeta = descendants(view.tree, n => n.type?.name === 'TarjetaResultado')[0];
    const botones = descendants(tarjeta.props.pie, n => n.type?.name === 'Boton');
    botones.forEach(boton => boton.props.onClick());
    assert.deepEqual([abiertos, traspasos, otras], [[1], ['ACTIVITY'], [1]]);
  } finally {
    view.close();
    if (prior) Object.defineProperty(globalThis, 'navigator', prior); else delete globalThis.navigator;
  }

  const markup = renderToStaticMarkup(createElement(ResultadoFoxy, { ...props, turn: turno('RUBRIC', plan), answer: plan, titulo: 'Rúbrica', destinos: [] }));
  assert.match(markup, /Usar rúbrica en una actividad/);
  assert.match(markup, /Preguntá qué ven\./);
  assert.doesNotMatch(markup, /Preparar en Actividades/);
});

test('en Foxy, el resultado va en el hilo y «Otra versión» repite el pedido con los temas y fuentes de la creación', async () => {
  const { FoxyWorkspace } = componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', {});
  const conversation = { id: 'chat', title: 'Luz', context: { kind: 'CLASSROOM', classroomId: ROOM }, revision: '0' };
  const units = [{ id: 'u1', title: 'Óptica', topics: [{ id: 't1', name: 'Luz' }] }];
  const turn = turno('LESSON_PLAN', plan);
  const state = { current: conversation, conversations: [conversation], nextConversationCursor: null, turns: [turn], activeTurn: null, nextAfterSequence: null,
    pending: null, busy: false, error: null, capabilities: { textGeneration: { enabled: true } }, curriculum: { canGenerate: true, units, classroomTitle: 'Luz' },
    selection: { mode: 'ALL_CLASSROOM', topicIds: [], sourceIds: [] } };
  const selection = { topicIds: ['t1'], sourceIds: ['material:x'] };
  const creation = { id: 'c1', kind: 'PLAN', title: 'Plan renombrado', selection, context: conversation.context, conversationId: 'chat', turnId: turn.id,
    visualJobId: null, assetId: null, createdAt: turn.createdAt, status: 'PUBLISHED', destinations: [{ kind: 'MATERIAL', classroomId: ROOM, classroomName: 'Luz', id: 'm1', state: 'PUBLISHED' }] };
  const sent = [], resolved = [], opened = [];
  const controller = { send: async (...args) => (sent.push(args), 'accepted'), resolveToolSelection: async (ids, base) => (resolved.push([ids, base]), { topicIds: ids, sourceIds: base.sourceIds }) };
  const catalog = { conversations: { items: [], next: null }, creations: { items: [creation], next: null } };
  const view = hookView(FoxyWorkspace, { state, controller, catalog, classrooms: [{ id: ROOM, name: 'Luz' }],
    onOpenResource: (...args) => opened.push(args) });
  try {
    await view.flush();
    const resultado = () => descendants(view.tree, n => n.type?.name === 'ResultadoFoxy')[0];
    assert.equal(resultado().props.titulo, 'Plan renombrado');
    assert.deepEqual(resultado().props.destinos, ['Luz']);
    assert.equal(resultado().props.otraDeshabilitada, false);
    assert.deepEqual(opened, []);
    resultado().props.onOtra(); await view.flush();
    assert.deepEqual(resolved, [[['t1'], selection]]);
    assert.deepEqual(sent, [['LESSON_PLAN', 'Pedido de LESSON_PLAN', { topicIds: ['t1'], sourceIds: ['material:x'] }]]);
    resultado().props.onAbrir();
    assert.deepEqual(opened, [['chat', turn.id]]);
  } finally { view.close(); }
});

test('una respuesta libre de Foxy se copia y se pide de nuevo; con el saldo agotado abre su detalle y no envía', async () => {
  const { FoxyWorkspace } = componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', {});
  const conversation = { id: 'chat', title: 'Luz', context: { kind: 'GENERAL' }, revision: '0' }, selection = { topicIds: [], sourceIds: [] };
  const turn = turno('CHAT', { ...plan, markdown: 'La luz viaja en **línea recta**.\n' });
  const state = { current: conversation, conversations: [conversation], nextConversationCursor: null, turns: [turn], activeTurn: null, nextAfterSequence: null,
    pending: null, busy: false, error: null, capabilities: { textGeneration: { enabled: true } }, curriculum: null, selection };
  const sent = [], controller = { send: async (...args) => (sent.push(args), 'accepted'), resolveToolSelection: async () => selection };
  for (const [queda, enviados] of [[2, 1], [0, 0]]) {
    sent.length = 0; let detalle = 0;
    const saldo = { estado: { snapshot: { limitMicrousd: 5, consumedMicrousd: 5 - queda, reservedMicrousd: 0, remainingMicrousd: queda, tools: [] }, connected: true }, ver: () => { detalle += 1; } };
    const view = hookView(FoxyWorkspace, { state, controller, classrooms: [], saldo });
    try {
      await view.flush();
      const acciones = descendants(view.tree, n => n.type?.name === 'AccionesRespuesta')[0];
      assert.equal(acciones.props.texto, 'La luz viaja en **línea recta**.');
      acciones.props.onOtra(); await view.flush();
      assert.deepEqual([sent.length, detalle], [enviados, 1 - enviados]);
      if (enviados) assert.deepEqual(sent[0], ['CHAT', 'Pedido de CHAT', selection]);
    } finally { view.close(); }
  }
});

test('la tarjeta pide las citas una vez y muestra las fuentes numeradas con su extracto', async () => {
  const { ResultadoFoxy, fuentesDeCitas } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
  const citas = [
    { id: 'c1', sourceKind: 'MATERIAL', sourceTitle: 'Óptica.pdf', documentTitle: 'Guía', page: 3, availability: 'AVAILABLE', excerpt: 'La luz viaja en línea recta.', href: null },
    { id: 'c2', sourceKind: 'PLAN', sourceTitle: null, documentTitle: null, page: null, availability: 'TEXT_ONLY', excerpt: null, href: null },
  ];
  assert.deepEqual(fuentesDeCitas(citas), [
    { id: 'c1', nombre: 'Óptica.pdf', donde: 'Guía · página 3', extracto: 'La luz viaja en línea recta.' },
    { id: 'c2', nombre: 'Fuente', donde: undefined, extracto: 'Foxy no citó un fragmento exacto de esta fuente.' },
  ]);
  const pedidos = [];
  const props = { turn: turno('LESSON_PLAN', plan), answer: plan, titulo: 'Plan de luz', onAbrir: () => {}, onCargarFuentes: () => pedidos.push(1) };
  const view = hookView(ResultadoFoxy, props);
  try {
    await view.flush(); await view.flush();
    assert.deepEqual(pedidos, [1]);
    assert.equal(descendants(view.tree, n => n.type?.name === 'FuentesChat').length, 0);
  } finally { view.close(); }
  const html = renderToStaticMarkup(createElement(ResultadoFoxy, { ...props, fuentes: citas }));
  assert.match(html, /Se apoyó en/);
  assert.match(html, /aria-label="Fuente 1: Óptica"/);
  assert.match(html, /aria-label="Fuente 2: Fuente"/);
});

// Terminación: PDF, Word y «Convertir en actividad» en la tarjeta del resultado.
test('el plan de clase se descarga en PDF y Word y se convierte en actividad por el traspaso de siempre', () => {
  const { ResultadoFoxy } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
  const props = { turn: turno('LESSON_PLAN', plan), answer: plan, titulo: 'Plan de luz', onAbrir: () => {}, onHandoff: () => {}, puedeActividad: true };
  const html = renderToStaticMarkup(createElement(ResultadoFoxy, props));
  for (const rotulo of ['Ver el PDF', 'Descargar Word', 'Convertir en actividad', 'Editar y guardar']) assert.match(html, new RegExp(rotulo), rotulo);
  assert.doesNotMatch(html, /Preparar en Actividades/, 'no duplica el acceso de los cuestionarios');
});

test('«Convertir en actividad» sólo la ofrece quien puede crear actividades, y quiz y rúbrica no repiten el acceso', () => {
  const { ResultadoFoxy } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
  const base = { turn: turno('LESSON_PLAN', plan), answer: plan, titulo: 'Plan de luz', onAbrir: () => {}, onHandoff: () => {} };
  assert.doesNotMatch(renderToStaticMarkup(createElement(ResultadoFoxy, base)), /Convertir en actividad/, 'sin permiso, no se ofrece');
  assert.doesNotMatch(renderToStaticMarkup(createElement(ResultadoFoxy, { ...base, puedeActividad: true, onHandoff: undefined })), /Convertir en actividad/);
  const rubrica = renderToStaticMarkup(createElement(ResultadoFoxy, { ...base, puedeActividad: true, turn: turno('RUBRIC', plan), titulo: 'Rúbrica' }));
  assert.match(rubrica, /Ver el PDF/); assert.match(rubrica, /Usar rúbrica en una actividad/); assert.doesNotMatch(rubrica, /Convertir en actividad/);
  const cuestionario = { ...plan, markdown: encodeFoxyQuiz(quiz) };
  const quizHtml = renderToStaticMarkup(createElement(ResultadoFoxy, { ...base, puedeActividad: true, turn: turno('ACTIVITY_IDEAS', cuestionario), answer: cuestionario }));
  assert.match(quizHtml, /Preparar en Actividades/); assert.doesNotMatch(quizHtml, /Convertir en actividad|Ver el PDF/);
});

test('«Convertir en actividad» pide el traspaso a actividad; la pantalla le pasa el permiso de sus aulas', async () => {
  const { ResultadoFoxy } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
  const traspasos = [];
  const view = hookView(ResultadoFoxy, { turn: turno('LESSON_PLAN', plan), answer: plan, titulo: 'Plan de luz', onAbrir: () => {},
    onHandoff: mode => traspasos.push(mode), puedeActividad: true });
  try {
    await view.flush();
    const pie = descendants(view.tree, n => n.type?.name === 'TarjetaResultado')[0].props.pie;
    const convertir = descendants(pie, n => n.type?.name === 'Boton' && JSON.stringify(n.props.children).includes('Convertir en actividad'))[0];
    assert.ok(convertir);
    convertir.props.onClick();
    assert.deepEqual(traspasos, ['ACTIVITY']);
  } finally { view.close(); }
  const { readFileSync } = await import('node:fs');
  const espacio = readFileSync('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', 'utf8');
  assert.match(espacio, /puedeActividad/);
});

test('una respuesta libre se convierte en actividad o se guarda en la biblioteca por el camino de siempre, sólo si hay aula', async () => {
  const { renderFoxyTranscript } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-transcript.tsx');
  const conversation = { id: 'chat', title: 'Luz', context: { kind: 'GENERAL' }, revision: '0' }, traspasos = [];
  const hilo = (turn, cambios = {}) => renderFoxyTranscript({ state: { current: conversation, turns: [turn], activeTurn: null, pending: null, busy: false, error: null },
    visualTimeline: undefined, welcome: null, onOpenResource: () => {}, onOtraVersion: () => {}, puedeActividad: true,
    onActivityHandoff: (...args) => traspasos.push(args), controller: {}, ...cambios });
  const respuesta = turno('CHAT', { ...plan, markdown: 'Pedí que comparen dos sombras.' });
  const html = nodo => renderToStaticMarkup(createElement('div', null, nodo));
  assert.match(html(hilo(respuesta)), /Copiar.*Otra versión.*Convertir en actividad.*Guardar en la biblioteca/s);
  for (const cambios of [{ puedeActividad: false }, { onActivityHandoff: undefined }])
    assert.doesNotMatch(html(hilo(respuesta, cambios)), /Convertir en actividad|Guardar en la biblioteca/);
  const sinContenido = turno('CHAT', { ...plan, markdown: '', missingInformation: ['Falta el tema.'] });
  assert.doesNotMatch(html(hilo(sinContenido)), /Convertir en actividad|Guardar en la biblioteca/);
  assert.doesNotMatch(html(hilo({ ...respuesta, state: 'FAILED' })), /Convertir en actividad/);

  const mensaje = descendants(createElement('div', null, hilo(respuesta)), n => n.type?.name === 'RespuestaFoxy')[0];
  const view = hookView(mensaje.type, mensaje.props);
  try {
    await view.flush();
    for (const rotulo of ['Convertir en actividad', 'Guardar en la biblioteca'])
      descendants(view.tree, n => n.type?.name === 'Boton' && JSON.stringify(n.props.children).includes(rotulo))[0].props.onClick();
    assert.deepEqual(traspasos, [['chat', respuesta.id, 'ACTIVITY'], ['chat', respuesta.id, 'LIBRARY']]);
  } finally { view.close(); }
});
