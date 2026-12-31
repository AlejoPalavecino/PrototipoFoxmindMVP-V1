import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { applyStudyImage } from '../apps/api/src/modules/study/generation/application/study-image.ts';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Resolver una práctica con la corrección después de cada una, y lo que rodea a las ventanas (odd/tasks/estudio-herramientas-app.md).
const options = [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }];
const pregunta = (id, extra = {}) => ({ id, type: 'SINGLE', prompt: `Pregunta ${id}`, options, correctOptionIds: ['a'], explanation: `Porque ${id}`, ...extra });
const practica = { id: 'p', title: 'Ecuaciones', kind: 'QUIZ', status: 'ACTIVE', settings: { correctionMode: 'IMMEDIATE', difficulty: 'MEDIUM' }, questions: [pregunta('q1'), pregunta('q2')], answers: {}, confirmedQuestionIds: [] };
globalThis.window ??= { addEventListener() {}, removeEventListener() {} };
const rotulo = nodo => [nodo.props.children].flat().filter(parte => typeof parte === 'string').join('');

function resolver(practice, run, extra = {}) {
  const { StudyPracticeView } = componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx', {});
  const view = hookView(StudyPracticeView, { practice, run, busy: false, onDirtyChange() {}, ...extra });
  const boton = texto => descendants(view.tree, nodo => nodo.type?.name === 'Boton' && rotulo(nodo) === texto)[0];
  return { view, boton, async tocar(texto) {
    const uno = boton(texto); assert.ok(uno, `está «${texto}»`);
    const hecho = uno.props.onClick(); await view.flush(); await hecho; await new Promise(listo => setTimeout(listo, 5)); await view.flush();
  } };
}

test('con la corrección después de cada una, confirmar guarda y corrige esa pregunta sin adelantar las demás', async () => {
  const calls = [], { view, boton, tocar } = resolver(practica, async (...args) => { calls.push(args); });
  const avisos = () => descendants(view.tree, nodo => nodo.props?.role === 'alert').map(nodo => nodo.props.children);
  try {
    await view.flush();
    await tocar('Confirmar respuesta');
    assert.deepEqual([calls, avisos()], [[], ['Elegí una respuesta para confirmar.']], 'el botón no se apaga: dice qué falta');
    descendants(view.tree, nodo => nodo.type === 'input' && nodo.props.type === 'radio')[1].props.onChange({ target: { checked: true } }); await view.flush();
    assert.deepEqual(avisos(), []);
    assert.ok(boton('Confirmar respuesta'), 'elegir no confirma');
    await tocar('Confirmar respuesta');
    assert.deepEqual(calls, [['SAVE_ANSWERS', { practiceId: 'p', answers: { q1: ['b'] } }], ['CONFIRM_PRACTICE_ANSWER', { practiceId: 'p', questionId: 'q1', optionIds: ['b'] }]]);
  } finally { view.close(); }
});

test('al volver sigue en la primera sin confirmar y con todo confirmado pasa directo al resultado', async () => {
  const a = resolver({ ...practica, answers: { q1: ['a'], q2: ['b'] }, confirmedQuestionIds: ['q1'] }, async () => {});
  try {
    await a.view.flush();
    assert.equal(descendants(a.view.tree, nodo => nodo.type === 'button' && nodo.props['aria-current'] === 'step')[0].props['aria-label'], 'Pregunta 2, respondida');
    assert.ok(a.boton('Confirmar respuesta'));
  } finally { a.view.close(); }
  const calls = [], hechas = [], b = resolver({ ...practica, answers: { q1: ['a'], q2: ['b'] }, confirmedQuestionIds: ['q1', 'q2'] }, async (...args) => { calls.push(args[0]); }, { onTerminada: id => hechas.push(id) });
  try {
    await b.view.flush(); await b.tocar('Ver cómo me fue');
    assert.deepEqual([calls, hechas], [['SAVE_ANSWERS', 'FINALIZE_PRACTICE'], ['p']], 'sin texto propio no se pide ninguna devolución ni se usa saldo');
  } finally { b.view.close(); }
});

test('si no se puede guardar, lo respondido se conserva y se puede reintentar', async () => {
  let falla = true; const calls = [];
  const { view, tocar } = resolver(practica, async (...args) => { calls.push(args); if (falla) throw Error('sin red'); });
  try {
    await view.flush();
    descendants(view.tree, nodo => nodo.type === 'input' && nodo.props.type === 'radio')[0].props.onChange({ target: { checked: true } }); await view.flush();
    await tocar('Confirmar respuesta');
    assert.equal(calls.length, 1, 'no confirma lo que no se guardó');
    assert.equal(descendants(view.tree, nodo => nodo.type === 'input' && nodo.props.type === 'radio')[0].props.checked, true);
    falla = false; await tocar('Reintentar guardado');
    assert.deepEqual(calls[1], ['SAVE_ANSWERS', { practiceId: 'p', answers: { q1: ['a'] } }]);
  } finally { view.close(); }
});

test('la conversación y la imagen toman su nombre de lo que se escribió, sin la línea de lo elegido', async () => {
  const { requestStudyGeneration } = loadTsModule('apps/web/src/features/study/model/study-generation.ts');
  const message = 'Una balanza con la ecuación\nCómo tiene que quedar: está dibujada con tiza en un pizarrón.', calls = [];
  await requestStudyGeneration({ data: { kind: 'IMAGE', message, topicIds: [], questionCount: 5, difficulty: 'MEDIUM' }, requestId: 'r', onConversation() {},
    run: async (...args) => { calls.push(args); return { result: { conversation: { id: 'nueva' } } }; } });
  assert.deepEqual(calls[0], ['NEW_CONVERSATION', { title: 'Una balanza con la ecuación' }]);
  assert.equal(calls[1][1].message, message, 'el pedido viaja completo');
  const guardadas = [], row = { id: 'f', owner_id: 'o', state: { creations: [], conversations: [{ id: 'c', turns: [] }] } };
  const { creation } = await applyStudyImage({}, row, { conversationId: 'c', requestId: 'r', topicIds: [], input: { message } }, {},
    { newId: () => 'id', images: { store: async (...args) => { guardadas.push(args.slice(1, 4)); } } });
  assert.equal(creation.title, 'Una balanza con la ecuación');
  assert.deepEqual(guardadas, [['o', 'f', 'id']]);
});

test('«Qué me está costando» muestra las preguntas falladas a pedido', async () => {
  const { StudyStruggles } = loadTsModule('apps/web/src/features/study/workspace/study-struggles.tsx');
  const map = { topics: [], recovered: [], struggles: [{ topicId: 't', weakPractices: 2, errors: [], misses: [{ practiceId: 'p', questionId: 'q', prompt: '¿Cuánto es 2x?', practiceTitle: 'Práctica' }] }] };
  const [preguntas] = descendants(StudyStruggles({ map, titles: { t: 'Ecuaciones' }, disabled: false }), nodo => nodo.type?.name === 'PreguntasFalladas');
  const view = hookView(preguntas.type, preguntas.props), boton = () => descendants(view.tree, nodo => nodo.type === 'button')[0];
  try {
    await view.flush();
    assert.deepEqual([boton().props['aria-expanded'], boton().props['aria-label']], [false, 'Las preguntas que lo muestran: Ecuaciones']);
    boton().props.onClick(); await view.flush();
    assert.equal(boton().props['aria-expanded'], true);
    assert.match(renderToStaticMarkup(view.tree), /<li>¿Cuánto es 2x\?/);
  } finally { view.close(); }
});

test('las herramientas de Mi estudio no muestran signos sueltos ni marcas de formato en sus textos', () => {
  const { studyVentanas } = loadTsModule('apps/web/src/features/study/tools/study-ventanas.ts');
  const { studyToolGroups } = loadTsModule('apps/web/src/features/study/tools/study-tool-catalog.ts');
  const textos = [];
  const juntar = valor => { if (typeof valor === 'string') textos.push(valor); else if (Array.isArray(valor)) valor.forEach(juntar); else if (valor && typeof valor === 'object') Object.values(valor).forEach(juntar); };
  juntar(studyVentanas); juntar(studyToolGroups(true));
  assert.ok(textos.length > 100);
  assert.deepEqual(textos.filter(texto => /[·•→←|*#_`]/u.test(texto) && !/^(?:e\.)?[A-Z_]+$/u.test(texto)), []);
  assert.deepEqual(studyToolGroups(false).flatMap(grupo => grupo.items.map(item => item.value)), ['EXPLANATION', 'NOTE', 'OUTLINE', 'QUIZ', 'EXERCISE', 'MOCK_EXAM', 'PLAN'], 'sin el servicio de imágenes no se ofrece');
});

test('un simulacro no muestra ninguna corrección hasta terminar', () => {
  const { HojaDePractica } = loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-hoja.tsx');
  const html = renderToStaticMarkup(createElement(HojaDePractica, { practice: practica, answers: { q1: ['a'] }, confirmadas: new Set(), alMomento: false }));
  assert.match(html, /data-estado="res"/); assert.doesNotMatch(html, /data-estado="(?:bien|mal|parcial)"/);
});
