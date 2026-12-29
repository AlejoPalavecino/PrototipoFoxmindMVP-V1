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
  assert.equal(foxyResultadoTexto('Plan de luz', plan.markdown), 'Plan de luz\n\nInicio · 10 minutos\n\nPreguntá qué ven.');
  assert.equal(foxyResultadoTexto('Fases', encodeFoxyQuiz(quiz)), [
    'Fases', 'Objetivo: Reconocer fases.', 'Consigna: Respondé.',
    '1. ¿Qué fase alinea los cromosomas?\n   a) Metafase (correcta)\n   b) Anafase',
    '2. Explicá la anafase.\n   • Criterio: Nombra la separación.',
  ].join('\n\n'));
});

test('la tarjeta muestra el resultado y sus acciones; copiar no crea el recurso y avisa si lo copió', async () => {
  const { ResultadoFoxy } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
  const abiertos = [], otras = [], copiados = [];
  const props = { turn: turno('ACTIVITY_IDEAS', { ...plan, markdown: encodeFoxyQuiz(quiz) }), answer: { ...plan, markdown: encodeFoxyQuiz(quiz) },
    titulo: 'Fases de la mitosis', destinos: ['3.º B'], onAbrir: () => abiertos.push(1), onLlevar: () => {}, onOtra: () => otras.push(1) };
  const html = renderToStaticMarkup(createElement(ResultadoFoxy, props));
  assert.match(html, /Fases de la mitosis/);
  assert.match(html, /1 pregunta de opción única y 1 de desarrollo/);
  assert.match(html, /En 3\.º B/);
  assert.match(html, /<li data-correcta="true">.*Metafase<span class="fmr-solo-lector"> \(correcta\)<\/span><\/li>/);
  assert.match(html, /Criterios de corrección/);
  assert.match(html, /Ver en grande: Fases de la mitosis/);
  assert.match(html, /Editar y guardar/);
  assert.match(html, /Llevar al aula/);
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
  } finally {
    view.close();
    if (prior) Object.defineProperty(globalThis, 'navigator', prior); else delete globalThis.navigator;
  }

  const markup = renderToStaticMarkup(createElement(ResultadoFoxy, { ...props, turn: turno('RUBRIC', plan), answer: plan, titulo: 'Rúbrica', destinos: [] }));
  assert.match(markup, /Llevar al aula/);
  assert.match(markup, /Preguntá qué ven\./);
  assert.doesNotMatch(markup, /Convertir en actividad/);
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
      assert.equal(acciones.props.texto, 'La luz viaja en línea recta.');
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

// PDF, Word y «Llevar al aula» en la tarjeta del resultado: un solo acceso para la actividad y para la biblioteca.
test('el plan de clase se descarga en PDF y Word y se lleva al aula; sin un aula activa no se ofrece', async () => {
  const { ResultadoFoxy } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
  const llevados = [], props = { turn: turno('LESSON_PLAN', plan), answer: plan, titulo: 'Plan de luz', onAbrir: () => {}, onLlevar: () => llevados.push(1) };
  const html = renderToStaticMarkup(createElement(ResultadoFoxy, props));
  for (const rotulo of ['Ver el PDF', 'Descargar Word', 'Llevar al aula', 'Editar y guardar']) assert.match(html, new RegExp(rotulo), rotulo);
  assert.equal(html.match(/Llevar al aula/g).length, 1, 'un solo acceso');
  assert.doesNotMatch(renderToStaticMarkup(createElement(ResultadoFoxy, { ...props, onLlevar: undefined })), /Llevar al aula/);
  const cuestionario = { ...plan, markdown: encodeFoxyQuiz(quiz) };
  const quizHtml = renderToStaticMarkup(createElement(ResultadoFoxy, { ...props, turn: turno('ACTIVITY_IDEAS', cuestionario), answer: cuestionario }));
  assert.match(quizHtml, /Llevar al aula/); assert.doesNotMatch(quizHtml, /Ver el PDF/);
  const view = hookView(ResultadoFoxy, props);
  try {
    await view.flush();
    descendants(view.tree, n => n.type?.name === 'Boton' && JSON.stringify(n.props.children).includes('Llevar al aula'))[0].props.onClick();
    assert.deepEqual(llevados, [1]);
  } finally { view.close(); }
});

test('el objetivo del plan se lee antes que los momentos de la clase', () => {
  const { PlanCuerpo } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado-cuerpo.tsx');
  const markdown = '## Objetivo\n\nReconocer sombras.\n\n## Inicio · 10 minutos\n\nPreguntá qué ven.\n\n## Cierre · 5 minutos\n\nRepasá.\n\n## Ticket de salida\n\nUna pregunta.';
  const html = renderToStaticMarkup(createElement(PlanCuerpo, { markdown }));
  const orden = ['Reconocer sombras', 'Preguntá qué ven', 'Repasá', 'Una pregunta'].map(texto => html.indexOf(texto));
  assert.ok(orden.every(lugar => lugar >= 0)); assert.deepEqual(orden, [...orden].sort((a, b) => a - b));
});

test('una respuesta libre también se lleva al aula, sólo si hay aula y contenido', async () => {
  const { renderFoxyTranscript } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-transcript.tsx');
  const conversation = { id: 'chat', title: 'Luz', context: { kind: 'GENERAL' }, revision: '0' }, llevados = [];
  const hilo = (turn, cambios = {}) => renderFoxyTranscript({ state: { current: conversation, turns: [turn], activeTurn: null, pending: null, busy: false, error: null },
    visualTimeline: undefined, welcome: null, onOpenResource: () => {}, onOtraVersion: () => {}, puedeActividad: true,
    onLlevar: (...args) => llevados.push(args), controller: {}, ...cambios });
  const respuesta = turno('CHAT', { ...plan, markdown: 'Pedí que comparen dos sombras.' });
  const html = nodo => renderToStaticMarkup(createElement('div', null, nodo));
  assert.match(html(hilo(respuesta)), /Copiar.*Otra versión.*Llevar al aula/s);
  for (const cambios of [{ puedeActividad: false }, { onLlevar: undefined }]) assert.doesNotMatch(html(hilo(respuesta, cambios)), /Llevar al aula/);
  assert.doesNotMatch(html(hilo(turno('CHAT', { ...plan, markdown: '', missingInformation: ['Falta el tema.'] }))), /Llevar al aula/);
  assert.doesNotMatch(html(hilo({ ...respuesta, state: 'FAILED', answer: null })), /Llevar al aula/);
  const mensaje = descendants(createElement('div', null, hilo(respuesta)), n => n.type?.name === 'RespuestaFoxy')[0];
  const view = hookView(mensaje.type, mensaje.props);
  try {
    await view.flush();
    descendants(view.tree, n => n.type?.name === 'Boton' && JSON.stringify(n.props.children).includes('Llevar al aula'))[0].props.onClick();
    assert.deepEqual(llevados, [['chat', respuesta.id, 'act']]);
  } finally { view.close(); }
});
