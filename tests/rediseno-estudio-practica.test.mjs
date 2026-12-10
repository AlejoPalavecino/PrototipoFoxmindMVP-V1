import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const { TarjetaPractica, ultimoIntento } = loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-card.tsx');
const temas = [{ id: 't1', title: 'Ecuaciones' }, { id: 't2', title: 'Fracciones' }];
const pregunta = (id, topicId, type = 'SINGLE') => ({ id, topicId, type, prompt: `Pregunta ${id}`, explanation: `Por qué ${id}`,
  options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], correctOptionIds: ['a'] });
const abierta = { id: 'p1', kind: 'QUIZ', status: 'IN_PROGRESS', title: 'Ecuaciones y fracciones', answers: {},
  settings: { difficulty: 'MEDIUM', correctionMode: 'IMMEDIATE', questionTypes: ['SINGLE'] },
  questions: [pregunta('q1', 't1'), pregunta('q2', 't2'), pregunta('q3', 't2', 'TRUE_FALSE')] };
const terminada = { ...abierta, id: 'p2', previousPracticeId: 'p1', attemptNumber: 2, status: 'FINALIZED', unsureQuestionIds: ['q3'],
  result: { questions: [{ id: 'q1', topicId: 't1', score: 1 }, { id: 'q2', topicId: 't2', score: 0 }, { id: 'q3', topicId: 't2', score: 0 }] } };

/** Expande la tarjeta hasta TarjetaResultado, que tiene estado propio, y devuelve sus props. */
function tarjeta(props) {
  let nodo = TarjetaPractica(props);
  while (nodo.type?.name !== 'TarjetaResultado') nodo = nodo.type(nodo.props);
  return nodo.props;
}
const botones = pie => descendants(pie, nodo => nodo.type?.name === 'Boton');
const texto = boton => [boton.props.children].flat().filter(parte => typeof parte === 'string').join('');
const acciones = () => { const hechas = []; return { hechas, props: {
  deshabilitado: false, onAbrir: id => hechas.push(['abrir', id]), onPracticeMissed: ids => hechas.push(['fallé', ids]),
  onReviewTopic: id => hechas.push(['repasar', id]), onPlanReview: ids => hechas.push(['agendar', ids]) } }; };

test('11j: antes de terminar, la tarjeta presenta la práctica y la abre en su ventana', () => {
  const { hechas, props } = acciones();
  const res = tarjeta({ practice: abierta, practices: [abierta], topics: temas, ...props });
  assert.equal(res.tipo, 'Práctica');
  assert.equal(res.titulo, 'Ecuaciones y fracciones');
  assert.deepEqual(res.meta, ['3 preguntas', 'Intermedia', 'Corrección al momento']);
  const [empezar] = botones(res.pie);
  assert.equal(texto(empezar), 'Empezar la práctica');
  empezar.props.onClick();
  assert.deepEqual(hechas, [['abrir', 'p1']]);
  const html = renderToStaticMarkup(TarjetaPractica({ practice: abierta, practices: [abierta], topics: temas, ...props }));
  assert.match(html, /Se abre en una ventana aparte, una pregunta por vez/);
  assert.match(html, /Opción única/);
  assert.match(html, /Verdadero o falso/);
  const empezada = tarjeta({ practice: { ...abierta, answers: { q1: ['a'] } }, practices: [], topics: temas, ...props });
  assert.equal(texto(botones(empezada.pie)[0]), 'Seguir con la práctica', 'con respuestas guardadas se retoma');
  const simulacro = tarjeta({ practice: { ...abierta, kind: 'MOCK_EXAM', settings: undefined }, practices: [], topics: temas, ...props });
  assert.equal(simulacro.tipo, 'Simulacro');
  assert.ok(simulacro.meta.includes('Corrección al final'), 'el simulacro se corrige al final');
});

test('11j: al terminar, la tarjeta del chat pasa a ser el informe del último intento', () => {
  const { hechas, props } = acciones();
  assert.equal(ultimoIntento(abierta, [abierta, terminada]).id, 'p2', 'sigue al intento más reciente');
  const res = tarjeta({ practice: abierta, practices: [abierta, terminada], topics: temas, ...props });
  assert.equal(res.tipo, 'Informe de la práctica');
  assert.equal(res.titulo, '1 de 3 bien');
  assert.deepEqual(res.meta, ['2 temas', '2 para repasar']);
  const pie = botones(res.pie);
  assert.deepEqual(pie.map(texto), ['Practicar sólo lo que fallé', 'Repasar este tema', 'Agendar un repaso', 'Ver tus respuestas']);
  pie.forEach(boton => boton.props.onClick());
  assert.deepEqual(hechas, [['fallé', ['t2']], ['repasar', 't2'], ['agendar', ['t2']], ['abrir', 'p2']]);
  const html = renderToStaticMarkup(TarjetaPractica({ practice: abierta, practices: [abierta, terminada], topics: temas, ...props }));
  assert.match(html, /Por tema/);
  assert.match(html, /aria-label="Fracciones"/);
  assert.match(html, /Con duda y para repasar/);
  assert.match(html, /Ver las 2 preguntas para repasar/);
  assert.doesNotMatch(html.replace(/<[^>]*>/g, ' '), /\bnota\b/i, 'el informe nunca habla de nota (D2)');
});

test('11j: sin errores, el informe no ofrece practicar lo que falló y repasar queda como acción principal', () => {
  const { props } = acciones();
  const perfecta = { ...terminada, unsureQuestionIds: [], result: { questions: terminada.questions.map(q => ({ id: q.id, topicId: q.topicId, score: 1 })) } };
  const res = tarjeta({ practice: perfecta, practices: [perfecta], topics: temas, ...props });
  assert.equal(res.titulo, '3 de 3 bien');
  assert.deepEqual(res.meta, ['2 temas', 'Nada para repasar']);
  const pie = botones(res.pie);
  assert.deepEqual(pie.map(texto), ['Repasar este tema', 'Agendar un repaso', 'Ver tus respuestas']);
  assert.equal(pie[0].props.variante, 'primario');
  assert.match(renderToStaticMarkup(TarjetaPractica({ practice: perfecta, practices: [perfecta], topics: temas, ...props })), /No hubo errores/);
});

const ports = { '../../../shared/use-chat-attachments': { useChatAttachments: () => ({ items: [] }) }, '../../../../../shared-ui/use-chat-follow': { useChatFollow: () => ({}) } };
const carpeta = { folder: { id: 'folder', name: 'Matemática', status: 'ACTIVE', bannerKey: 'x', units: [{ id: 'u1', title: 'Unidad', topics: temas }], linkedClassroomId: null },
  sources: [{ id: 's1', version: 'v1', title: 'apunte.pdf', available: true, readable: true, origin: 'OWN', fileId: 'f1' }], exams: [], scheduledReviewSessions: [],
  memory: {}, practices: [abierta, terminada], creations: [], imageGenerationAvailable: false,
  conversations: [{ id: 'chat', title: 'Práctica', turns: [{ id: 'm1', role: 'user', content: 'Quiero practicar' }, { id: 'm2', role: 'assistant', practiceId: 'p1' }] }] };

test('11j: en la carpeta, la práctica del chat es su tarjeta y se resuelve en una ventana', async () => {
  const { StudyWorkspace } = componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx', ports);
  const view = hookView(StudyWorkspace, { detail: carpeta, selectedConversationId: 'chat', catalog: { classrooms: [] }, onReload: async () => {}, run: async () => ({}) });
  const vista = () => descendants(view.tree, nodo => nodo.type?.name === 'StudyPracticeView')[0];
  try {
    await view.flush();
    const [card] = descendants(view.tree, nodo => nodo.type?.name === 'TarjetaResultado');
    assert.equal(card.props.tipo, 'Informe de la práctica', 'el mensaje muestra el informe del último intento');
    assert.equal(vista(), undefined);
    botones(card.props.pie).find(boton => texto(boton) === 'Ver tus respuestas').props.onClick();
    await view.flush();
    const dialogo = descendants(view.tree, nodo => nodo.type?.name === 'Dialogo' && nodo.props.titulo === 'Ecuaciones y fracciones')[0];
    assert.ok(dialogo, 'la práctica se abre en una ventana');
    assert.equal(dialogo.props.sub, 'Práctica · Sólo para vos · Sin nota académica');
    assert.equal(vista().props.practice.id, 'p2');
    assert.equal(vista().props.enVentana, true);
    dialogo.props.onClose();
    await view.flush();
    assert.equal(vista(), undefined, 'cerrar la ventana vuelve al chat');
    botones(descendants(view.tree, nodo => nodo.type?.name === 'TarjetaResultado')[0].props.pie)
      .find(boton => texto(boton) === 'Practicar sólo lo que fallé').props.onClick();
    await view.flush();
    const ventana = descendants(view.tree, nodo => nodo.type?.name === 'StudyToolWindow')[0];
    assert.equal(ventana.props.kind, 'QUIZ');
    assert.deepEqual(ventana.props.ventana.inicial.temas, ['t2'], 'prepara una práctica con los temas que fallaron');
  } finally { view.close(); }
});
