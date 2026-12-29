import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const base = 'apps/web/src/features/study/practice/presentation/';
const { TarjetaPractica } = loadTsModule(`${base}study-practice-card.tsx`);
const { ultimoIntento } = loadTsModule(`${base}study-practice-nombres.ts`);
const temas = [{ id: 't1', title: 'Ecuaciones' }, { id: 't2', title: 'Fracciones' }];
const pregunta = (id, topicId, type = 'SINGLE') => ({ id, topicId, type, prompt: `Pregunta ${id}`, explanation: `Por qué ${id}`,
  options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], correctOptionIds: ['a'] });
const abierta = { id: 'p1', kind: 'QUIZ', status: 'IN_PROGRESS', title: 'Ecuaciones y fracciones', answers: {},
  settings: { difficulty: 'MEDIUM', correctionMode: 'IMMEDIATE', questionTypes: ['SINGLE'] },
  questions: [pregunta('q1', 't1'), pregunta('q2', 't2'), pregunta('q3', 't2', 'TRUE_FALSE')] };
const terminada = { ...abierta, id: 'p2', previousPracticeId: 'p1', attemptNumber: 2, status: 'FINALIZED', unsureQuestionIds: ['q3'],
  result: { questions: [{ id: 'q1', topicId: 't1', score: 1 }, { id: 'q2', topicId: 't2', score: 0 }, { id: 'q3', topicId: 't2', score: 0 }] } };

const tarjeta = props => descendants(TarjetaPractica(props), nodo => nodo.type?.name === 'TarjetaResultado')[0].props;
const botones = pie => descendants(pie, nodo => nodo.type?.name === 'Boton');
const texto = boton => [boton.props.children].flat().filter(parte => typeof parte === 'string').join('');
const visible = props => renderToStaticMarkup(createElement(TarjetaPractica, props)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const acciones = () => { const hechas = []; return { hechas, props: {
  deshabilitado: false, onAbrir: id => hechas.push(['abrir', id]), onPracticeMissed: ids => hechas.push(['fallé', ids]),
  onReviewTopic: id => hechas.push(['repasar', id]), onPlanReview: ids => hechas.push(['agendar', ids]), onNewAttempt: id => hechas.push(['otra vez', id]) } }; };

test('antes de terminar, la tarjeta muestra la hoja de la práctica y la abre en su ventana', () => {
  const { hechas, props } = acciones(), entrada = { practice: abierta, practices: [abierta], topics: temas, ...props };
  const res = tarjeta(entrada);
  assert.deepEqual([res.tipo, res.titulo], ['Práctica', 'Ecuaciones y fracciones']);
  const [empezar] = botones(res.pie);
  assert.equal(texto(empezar), 'Empezar');
  empezar.props.onClick();
  assert.deepEqual(hechas, [['abrir', 'p1']]);
  assert.match(visible(entrada), /3 preguntas Opción única y verdadero o falso\. Dificultad intermedia\. Después de cada una ves si está bien y por qué\./);
  const empezada = { ...entrada, practice: { ...abierta, answers: { q1: ['a'] }, confirmedQuestionIds: ['q1'] }, practices: [] };
  assert.equal(texto(botones(tarjeta(empezada).pie)[0]), 'Seguir', 'con respuestas guardadas se retoma');
  assert.match(visible(empezada), /Respondiste 1 de 3\./);
  const simulacro = { ...entrada, practice: { ...abierta, kind: 'MOCK_EXAM', settings: undefined }, practices: [] };
  assert.equal(tarjeta(simulacro).tipo, 'Simulacro');
  assert.match(visible(simulacro), /Respondés todo y al final ves cómo te fue\. No lleva nota\./, 'el simulacro se corrige al final');
  const { onCambiar, ...sinCambiar } = { ...entrada, onCambiar: () => hechas.push(['cambiar']) };
  botones(tarjeta({ ...sinCambiar, onCambiar }).pie).find(boton => texto(boton) === 'Cambiar el pedido').props.onClick();
  assert.deepEqual(hechas.at(-1), ['cambiar']);
});

test('al terminar, la tarjeta del chat pasa a ser el informe del último intento, con los próximos pasos', () => {
  const { hechas, props } = acciones(), entrada = { practice: abierta, practices: [abierta, terminada], topics: temas, ...props };
  assert.equal(ultimoIntento(abierta, [abierta, terminada]).id, 'p2', 'sigue al intento más reciente');
  const res = tarjeta(entrada);
  assert.deepEqual([res.tipo, res.titulo], ['Informe de la práctica', 'Ecuaciones y fracciones']);
  const pie = botones(res.pie);
  assert.deepEqual(pie.map(texto), ['Practicar lo que falló', 'Repasar este tema', 'Organizar mi repaso', 'Volver a responder']);
  pie.forEach(boton => boton.props.onClick());
  assert.deepEqual(hechas, [['fallé', ['t2']], ['repasar', 't2'], ['agendar', ['t2']], ['otra vez', 'p2']]);
  const html = visible(entrada);
  assert.match(html, /1 de 3 Todavía cuesta\./);
  assert.match(html, /Cómo quedó cada tema Ecuaciones .* Fracciones /);
  assert.match(html, /Para repasar \(2\) Todas \(3\)/);
  assert.match(html, /Pregunta q2 Para repasar Respondiste: Todavía sin responder La correcta: A Por qué q2/);
  assert.doesNotMatch(html, /Por qué q1/, 'lo que salió bien no se repite en lo que hay para repasar');
  assert.match(html, /Fallaste con duda en la pregunta 3\. Tu duda era una buena señal\./);
  assert.doesNotMatch(html, /\bnota\b/i, 'el informe nunca habla de nota (D2)');
});

test('sin errores, el informe no ofrece practicar lo que falló y organizar el repaso queda como acción principal', () => {
  const { props } = acciones();
  const perfecta = { ...terminada, unsureQuestionIds: [], result: { questions: terminada.questions.map(q => ({ id: q.id, topicId: q.topicId, score: 1 })) } };
  const entrada = { practice: perfecta, practices: [perfecta], topics: temas, ...props }, pie = botones(tarjeta(entrada).pie);
  assert.deepEqual(pie.map(texto), ['Organizar mi repaso', 'Volver a responder']);
  assert.equal(pie[0].props.variante, 'primario');
  assert.match(visible(entrada), /3 de 3 Te salió muy bien\..*Para repasar \(0\) Todas \(3\)/, 'muestra todas cuando no hay nada para repasar');
});

test('cómo quedó cada tema: el estado de la carpeta antes y después de esa práctica', () => {
  const { cambiosDeTemas } = loadTsModule(`${base}study-practice-temas.ts`);
  const intento = (id, dias, score) => ({ id, kind: 'QUIZ', status: 'FINALIZED', finalizedAt: new Date(Date.now() - dias * 864e5).toISOString(),
    questions: [1, 2, 3].map(n => pregunta(`${id}-${n}`, 't1')), result: { questions: [1, 2, 3].map(n => ({ id: `${id}-${n}`, topicId: 't1', score })) } });
  const primera = intento('a', 10, 0), segunda = intento('b', 5, 1), tercera = intento('c', 1, 1);
  const [cambio, ...resto] = cambiosDeTemas(primera, [primera, segunda, tercera], temas);
  assert.equal(resto.length, 0, 'sólo los temas de esa práctica');
  assert.deepEqual([cambio.title, cambio.antes], ['Ecuaciones', 'UNPRACTICED'], 'antes de la primera no había nada, aunque después haya más intentos');
  assert.notEqual(cambio.despues, 'UNPRACTICED');
  assert.equal(cambiosDeTemas(segunda, [primera, segunda, tercera], temas)[0].antes, cambio.despues, 'el antes de una es el después de la anterior');
});

const ports = { '../../../shared/use-chat-attachments': { useChatAttachments: () => ({ items: [] }) }, '../../../../../shared-ui/use-chat-follow': { useChatFollow: () => ({}) } };
const carpeta = { folder: { id: 'folder', name: 'Matemática', status: 'ACTIVE', bannerKey: 'x', units: [{ id: 'u1', title: 'Unidad', topics: temas }], linkedClassroomId: null },
  sources: [{ id: 's1', version: 'v1', title: 'apunte.pdf', available: true, readable: true, origin: 'OWN', fileId: 'f1' }], exams: [], scheduledReviewSessions: [],
  memory: {}, practices: [abierta, terminada], creations: [], imageGenerationAvailable: false,
  conversations: [{ id: 'chat', title: 'Práctica', turns: [{ id: 'm1', role: 'user', content: 'Quiero practicar' }, { id: 'm2', role: 'assistant', practiceId: 'p1' }] }] };

test('en la carpeta, la práctica del chat es su tarjeta y se resuelve en una ventana', async () => {
  const { StudyWorkspace } = componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx', ports);
  const view = hookView(StudyWorkspace, { detail: carpeta, selectedConversationId: 'chat', catalog: { classrooms: [] }, onReload: async () => {}, run: async () => ({}) });
  const vista = () => descendants(view.tree, nodo => nodo.type?.name === 'StudyPracticeView')[0];
  try {
    await view.flush();
    const [card] = descendants(view.tree, nodo => nodo.type?.name === 'TarjetaResultado');
    assert.equal(card.props.tipo, 'Informe de la práctica', 'el mensaje muestra el informe del último intento');
    assert.equal(vista(), undefined);
    descendants(view.tree, nodo => nodo.type?.name === 'StudyHilo')[0].props.onPractice('p2');
    await view.flush();
    assert.equal(vista().props.practice.id, 'p2');
    vista().props.onClose();
    await view.flush();
    assert.equal(vista(), undefined, 'cerrar la ventana vuelve al chat');
    botones(descendants(view.tree, nodo => nodo.type?.name === 'TarjetaResultado')[0].props.pie)
      .find(boton => texto(boton) === 'Practicar lo que falló').props.onClick();
    await view.flush();
    const ventana = descendants(view.tree, nodo => nodo.type?.name === 'StudyVentana')[0];
    assert.equal(ventana.props.id, 'QUIZ');
    assert.deepEqual(ventana.props.inicial.valores.temas, ['t2'], 'prepara una práctica con los temas que fallaron');
  } finally { view.close(); }
});
