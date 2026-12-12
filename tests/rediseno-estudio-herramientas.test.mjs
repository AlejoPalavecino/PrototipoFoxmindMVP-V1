import test from 'node:test';
import assert from 'node:assert/strict';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const { ventanaEstudio, generacionDesdeVentana, validaEstudio } = loadTsModule('apps/web/src/features/study/tools/study-tool-window.tsx');
const temas = [{ id: 't1', title: 'Ecuaciones' }, { id: 't2', title: 'Fracciones' }];
const abrir = (kind, extra = {}) => ventanaEstudio(kind, { temasElegidos: [], hayTemas: true, cantidad: 5, eleccion: { difficulty: 'MEDIUM' }, nota: '', ...extra });
const claves = ventana => ventana.etapas[0].campos.map(campo => campo.k);

test('11i: cada herramienta pide en la ventana los campos de la maqueta', () => {
  assert.deepEqual(claves(abrir('EXPLANATION')), ['temas', 'como', 'nota']);
  assert.deepEqual(claves(abrir('NOTE')), ['temas', 'nota']);
  assert.deepEqual(claves(abrir('OUTLINE')), ['temas', 'esquema', 'nota']);
  assert.deepEqual(claves(abrir('IMAGE')), ['desc', 'temas']);
  assert.deepEqual(claves(abrir('QUIZ')), ['temas', 'cantidad', 'correccion', 'dificultad', 'tipos', 'nota']);
  assert.deepEqual(claves(abrir('EXERCISE')), ['temas', 'cantidad', 'correccion', 'dificultad', 'tipos', 'nota']);
  assert.deepEqual(claves(abrir('MOCK_EXAM')), ['temas', 'cantidad', 'dificultad', 'tipos', 'nota'], 'el simulacro se corrige al final');
  const quiz = abrir('QUIZ');
  assert.equal(quiz.nombre, 'Practicar');
  assert.equal(quiz.ok, 'Preparar práctica');
  assert.equal(quiz.etapas[0].campos.find(campo => campo.k === 'temas').opcional, false, 'practicar exige temas (ES-8)');
  assert.equal(abrir('IMAGE').etapas[0].campos.find(campo => campo.k === 'temas').opcional, true, 'el tema de la imagen es opcional');
  assert.deepEqual(abrir('EXPLANATION').etapas[0].campos.find(campo => campo.k === 'como').opciones.map(opcion => opcion.label),
    ['Con un ejemplo', 'Paso a paso', 'Con una analogía']);
  assert.deepEqual(claves(abrir('NOTE', { hayTemas: false })), ['nota'], 'sin plan no hay temas para elegir');
});

test('11i: la ventana empieza con lo último elegido y una cantidad fuera de la lista sigue disponible', () => {
  const ventana = abrir('QUIZ', { temasElegidos: ['t2'], cantidad: 7, eleccion: { difficulty: 'HARD', questionTypes: ['TRUE_FALSE'], correctionMode: 'END' }, nota: 'Con fracciones' });
  assert.deepEqual(ventana.inicial.temas, ['t2']);
  assert.equal(ventana.inicial.cantidad, '7');
  assert.ok(ventana.etapas[0].campos.find(campo => campo.k === 'cantidad').opciones.some(opcion => opcion.valor === '7'));
  assert.deepEqual([ventana.inicial.dificultad, ventana.inicial.tipos, ventana.inicial.correccion, ventana.inicial.nota], ['HARD', ['TRUE_FALSE'], 'END', 'Con fracciones']);
  assert.equal(abrir('NOTE', { eleccion: { difficulty: 'ADAPTIVE' } }).inicial.dificultad, 'MEDIUM', 'adaptativa es sólo de las prácticas');
  assert.equal(abrir('MOCK_EXAM', { eleccion: { difficulty: 'MEDIUM', correctionMode: 'IMMEDIATE' } }).inicial.correccion, 'END');
  assert.deepEqual(abrir('IMAGE', { eleccion: { difficulty: 'MEDIUM', imageTopicId: 't1' }, nota: 'Una balanza' }).inicial, {
    ...abrir('IMAGE').inicial, temas: ['t1'], desc: 'Una balanza' });
});

test('11i: los valores salen como el GENERATE de siempre, con el estilo y el tema de la imagen (ES-9)', () => {
  assert.deepEqual(generacionDesdeVentana('EXPLANATION', { temas: ['t1'], como: 'STEPS', nota: '' }, temas), {
    message: 'Ayudame a entender Ecuaciones paso a paso, con un ejemplo y una pregunta para ver si lo entendí.', topicIds: ['t1'], count: 5, difficulty: 'MEDIUM',
    practice: { explanationStyle: 'STEPS' } });
  assert.deepEqual(generacionDesdeVentana('IMAGE', { desc: ' Una balanza ', temas: ['t2'] }, temas), {
    message: 'Una balanza', topicIds: [], count: 5, difficulty: 'MEDIUM', practice: { imageTopicId: 't2' } });
  assert.deepEqual(generacionDesdeVentana('QUIZ', { temas: ['t1', 'ajeno'], cantidad: '10', dificultad: 'ADAPTIVE', tipos: ['SINGLE'], correccion: 'END', nota: 'Foco en signos' }, temas), {
    message: 'Foco en signos', topicIds: ['t1'], count: 10, difficulty: 'ADAPTIVE', practice: { questionTypes: ['SINGLE'], correctionMode: 'END' } });
  assert.deepEqual(generacionDesdeVentana('MOCK_EXAM', { temas: ['t1'], cantidad: '5', dificultad: 'MEDIUM', tipos: ['SINGLE'], correccion: 'IMMEDIATE' }, temas).practice,
    { questionTypes: ['SINGLE'] }, 'el simulacro no manda corrección');
  assert.deepEqual(generacionDesdeVentana('OUTLINE', { temas: ['t1'], esquema: 'TIMELINE' }, temas).practice, { diagramType: 'TIMELINE' });
});

test('11i: la ventana no deja pedir sin materiales ni una imagen con dos temas', () => {
  assert.match(validaEstudio('NOTE', true)({}), /al menos un material/u);
  assert.equal(validaEstudio('NOTE', false)({ temas: ['t1'] }), null);
  assert.equal(validaEstudio('IMAGE', false)({ temas: ['t1', 't2'] }), 'Elegí un solo tema para la imagen.');
  assert.equal(validaEstudio('IMAGE', false)({ temas: ['t1'] }), null);
});

test('11i: la carpeta abre la ventana desde Herramientas y envía la explicación paso a paso y la imagen con su tema', async () => {
  const ports = { '../../../shared/use-chat-attachments': { useChatAttachments: () => ({ items: [] }) }, '../../../../../shared-ui/use-chat-follow': { useChatFollow: () => ({}) } };
  const { StudyWorkspace } = componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx', ports);
  const folder = { id: 'folder', name: 'Matemática', status: 'ACTIVE', units: [{ id: 'u', title: 'Unidad 1', topics: temas }] };
  const detail = { folder, sources: [{ id: 's1', version: 'v1', title: 'apuntes.pdf', available: true, readable: true }], exams: [], memory: {}, practices: [], creations: [],
    imageGenerationAvailable: true, conversations: [{ id: 'chat', title: 'Repaso', turns: [] }] };
  const calls = [];
  const view = hookView(StudyWorkspace, { detail, selectedConversationId: 'chat', catalog: { classrooms: [] }, onReload: async () => {}, run: async (...args) => { calls.push(args); return {}; } });
  const by = predicate => { const [node] = descendants(view.tree, predicate); assert.ok(node); return node; };
  try {
    await view.flush();
    by(node => node.type?.name === 'BarraChat').props.onHerramienta('EXPLANATION');
    await view.flush();
    const ventana = by(node => node.type?.name === 'StudyToolWindow');
    assert.equal(ventana.props.contexto, 'Foxy trabaja con Matemática');
    assert.deepEqual(ventana.props.ventana.inicial.temas, [], 'con toda la carpeta, la explicación empieza sin tema');
    ventana.props.onEnviar({ ...ventana.props.ventana.inicial, temas: ['t2'], como: 'STEPS' });
    await view.flush();
    assert.equal(calls[0][0], 'GENERATE');
    assert.deepEqual(calls[0][1], { kind: 'EXPLANATION', topicIds: ['t2'], questionCount: 5, difficulty: 'MEDIUM', explanationStyle: 'STEPS',
      message: 'Ayudame a entender Fracciones paso a paso, con un ejemplo y una pregunta para ver si lo entendí.', conversationId: 'chat' });
    assert.equal(descendants(view.tree, node => node.type?.name === 'StudyToolWindow').length, 0, 'la ventana se cierra al enviar');
  } finally { view.close(); }
  const imagen = hookView(StudyWorkspace, { detail, selectedConversationId: 'chat', catalog: { classrooms: [] }, onReload: async () => {}, run: async (...args) => { calls.push(args); return {}; } });
  try {
    await imagen.flush();
    descendants(imagen.tree, node => node.type?.name === 'BarraChat')[0].props.onHerramienta('IMAGE');
    await imagen.flush();
    const ventana = descendants(imagen.tree, node => node.type?.name === 'StudyToolWindow')[0];
    ventana.props.onEnviar({ ...ventana.props.ventana.inicial, desc: 'Una balanza con la ecuación', temas: ['t1'] });
    await imagen.flush();
    assert.deepEqual(calls[1][1], { kind: 'IMAGE', message: 'Una balanza con la ecuación', topicIds: ['t1'], questionCount: 5, difficulty: 'MEDIUM', conversationId: 'chat' });
  } finally { imagen.close(); }
});
