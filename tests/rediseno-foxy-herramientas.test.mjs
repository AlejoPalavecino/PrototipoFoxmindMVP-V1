import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 9, TASK-004: las herramientas de Foxy. Parte 9c.1: «Crear una actividad» lleva a Actividades (FX-2).

const ROOM = 'f0b2a217-69b2-4afa-b08a-07960283a607', OTRA = '2de3e518-788a-44ba-bcc4-b97ce829119b';

test('el destino «create-activity» acepta mode foxy y lo conserva en la dirección del aula', () => {
  const { parseHomeTarget } = loadTsModule('src/core/domain/home/target.ts');
  const { classroomHomeHref, aulaDesdeVieja, safeDestination } = loadTsModule('apps/web/src/application/navigation/destinations.ts');
  const target = { kind: 'create-activity', classroomId: ROOM, mode: 'foxy' };
  assert.deepEqual(parseHomeTarget(target), target);
  assert.deepEqual(parseHomeTarget({ kind: 'create-activity', classroomId: ROOM }), { kind: 'create-activity', classroomId: ROOM });
  assert.throws(() => parseHomeTarget({ ...target, mode: 'respond' }));
  assert.throws(() => parseHomeTarget({ kind: 'activity', classroomId: ROOM, activityId: OTRA, mode: 'foxy' }));
  const vieja = classroomHomeHref(target);
  assert.equal(vieja, `/mis-aulas?aula=${ROOM}&destino=create-activity&mode=foxy`);
  assert.equal(safeDestination(vieja), vieja);
  assert.equal(aulaDesdeVieja(vieja), `/aulas/${ROOM}/actividades?destino=create-activity&mode=foxy`);
});

const room = { id: ROOM, revision: '2', role: 'teacher', archived: false, name: 'Luz', subject: 'Arte', division: 'A', academicYear: 2026,
  teacher: 'Synthetic Teacher', timezone: 'UTC', coverKey: 'explore', plans: [], units: [] };
const api = { call: async path => (path.endsWith('/library') ? [] : path.endsWith('/progress') ? { scope: 'classroom', students: [] } : { activities: [] }) };

test('Actividades abre «Crear con Foxy» directo con mode foxy y «Nueva actividad» sin él; nunca sin permiso', async () => {
  const { Activities } = loadTsModule('apps/web/src/application/workflows/activity-session/Activities.tsx');
  const abiertos = async props => {
    const view = hookView(Activities, { api, room, reload: async () => {}, ...props });
    try {
      await view.flush();
      // NuevaActividad no tiene estado propio: la vista la despliega y queda su Dialogo «Nueva actividad».
      const nueva = descendants(view.tree, n => n.type?.name === 'Dialogo' && n.props.titulo === 'Nueva actividad').length ? ['Nueva actividad'] : [];
      return [...['ActivityGeneration', 'ActivityAuthoring'].filter(name => descendants(view.tree, n => n.type?.name === name).length), ...nueva];
    } finally { view.close(); }
  };
  assert.deepEqual(await abiertos({ openAuthoring: 'foxy' }), ['ActivityGeneration']);
  assert.deepEqual(await abiertos({ openAuthoring: true }), ['Nueva actividad']);
  assert.deepEqual(await abiertos({ openAuthoring: 'foxy', room: { ...room, archived: true } }), []);
  assert.deepEqual(await abiertos({ openAuthoring: 'foxy', room: { ...room, role: 'student' } }), []);
});

test('el aula pasa mode foxy a Actividades', async () => {
  const { Aula } = loadTsModule('apps/web/src/application/workflows/classroom-workspace/Aula.tsx');
  for (const [extra, esperado] of [[{ mode: 'foxy' }, 'foxy'], [{}, true]]) {
    const view = hookView(Aula, { id: ROOM, initialCode: null, onExit() {}, rediseno: { isla: 'fmr-h-app' },
      homeTarget: { kind: 'create-activity', classroomId: ROOM, ...extra },
      api: { call: async (...args) => (args[0] === `/${ROOM}` ? room : []) } });
    try {
      await view.flush();
      assert.equal(descendants(view.tree, n => n.type?.name === 'Activities')[0].props.openAuthoring, esperado);
    } finally { view.close(); }
  }
});

// 2026-12-28: la herramienta vuelve a armarse en Foxy, en su ventana; «Llevar al aula» la asigna. «Crear con Foxy» en Actividades sigue igual.
test('la herramienta «Crear una actividad» abre su ventana en Foxy, y «Volver a preparar» la recupera con su pedido', async () => {
  const { FoxyWorkspace } = componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', {});
  const conversation = { id: 'chat', title: 'Luz', context: { kind: 'CLASSROOM', classroomId: ROOM }, revision: '0' };
  const state = { current: conversation, conversations: [conversation], nextConversationCursor: null, turns: [], activeTurn: null, nextAfterSequence: null, pending: null,
    busy: false, error: null, capabilities: { textGeneration: { enabled: true } }, curriculum: { canGenerate: true, units: [], classroomTitle: 'Luz' }, selection: { topicIds: [], sourceIds: [] } };
  const navegado = [];
  const view = hookView(FoxyWorkspace, { state, controller: {}, classrooms: [{ id: ROOM, name: 'Luz' }],
    destinationHref: target => JSON.stringify(target), onNavigate: href => navegado.push(href) });
  const abierta = () => descendants(view.tree, n => n.type?.name === 'FoxyHerramienta')[0];
  try {
    await view.flush();
    descendants(view.tree, n => n.type?.name === 'FoxyMenu')[0].props.onHerramienta('ACTIVITY'); await view.flush();
    assert.deepEqual([abierta().props.id, abierta().props.aulaId, navegado], ['ACTIVITY', ROOM, []]);
    abierta().props.onClose(); await view.flush();
    const repetir = async creacion => {
      descendants(view.tree, n => n.type?.name === 'BarraChat')[0].props.onHistorial(); await view.flush();
      descendants(view.tree, n => n.type?.name === 'FoxyHistorial')[0].props.onRepeat(creacion); await view.flush();
      const visto = [abierta().props.id, abierta().props.pedidoInicial];
      abierta().props.onClose(); await view.flush();
      return visto;
    };
    const creacion = { id: 'c1', kind: 'ACTIVITY', conversationId: 'chat', title: 'Trabajo', brief: 'Un trabajo práctico sobre la luz.' };
    assert.deepEqual(await repetir(creacion), ['ACTIVITY', creacion.brief]);
    const quiz = 'Prepará un quiz interactivo de 5 preguntas.\nFormato: verdadero o falso.\nTemas: Luz.';
    assert.deepEqual(await repetir({ ...creacion, brief: quiz }), ['QUIZ', quiz]);
    const { valoresIniciales } = loadTsModule('apps/web/src/features/foxy/tools/foxy-ventanas.ts');
    const valores = valoresIniciales('QUIZ', quiz, [], false);
    assert.deepEqual([valores.temas, valores.nota, valores.preguntas, valores.cantidad], ['Luz', '', 'TRUE_FALSE', 5]);
  } finally { view.close(); }
});

// Parte 9c.2: plan y rúbrica con campos propios en la ventana (FX-1).

test('la línea del plan y de la rúbrica se lee de vuelta y un pedido sin línea sigue igual', () => {
  const lines = loadTsModule('src/core/domain/foxy/foxy-tool-lines.ts');
  const plan = lines.foxyPlanRequest({ minutes: '60', mode: 'grupos', include: ['din', 'act'] }, 'Temas: Luz.\nVienen de una evaluación floja');
  assert.equal(plan, 'Plan de clase: 60 minutos; trabajo en grupos; incluye actividades para el grupo y cómo organizar la clase.\nTemas: Luz.\nVienen de una evaluación floja');
  assert.deepEqual(lines.foxyPlanOptions(plan), { minutes: '60', mode: 'grupos', include: ['act', 'din'] });
  assert.equal(lines.foxyToolBrief(plan), 'Temas: Luz.\nVienen de una evaluación floja');
  const rubrica = lines.foxyRubricRequest({ target: 'oral', levels: '3', criteria: 9 }, '');
  assert.equal(rubrica, 'Rúbrica: para exposición oral; 3 niveles de logro; 5 criterios.', 'los criterios no salen de 3 a 5');
  assert.deepEqual(lines.foxyRubricOptions(rubrica), { target: 'oral', levels: '3', criteria: 5 });
  for (const libre of ['Prepará un plan sobre la luz', 'Plan de clase: 300 minutos; trabajo en grupos.']) {
    assert.equal(lines.foxyPlanOptions(libre), null);
    assert.equal(lines.foxyToolLabel(libre), null);
  }
  const { foxyRequestDisplay } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-request-display.ts');
  assert.deepEqual(foxyRequestDisplay(plan), { label: 'Plan de clase · 60 min · en grupos', text: 'Temas: Luz.\nVienen de una evaluación floja' });
  assert.deepEqual(foxyRequestDisplay(rubrica), { label: 'Rúbrica · exposición oral · 5 criterios', text: '' });
});

test('las ventanas arman el pedido con los temas del plan o el tema escrito, y «Volver a preparar» las recupera', () => {
  const v = loadTsModule('apps/web/src/features/foxy/tools/foxy-ventanas.ts');
  const nombres = ids => ids.map(id => ({ t1: 'Luz', t2: 'Sombra' })[id]);
  assert.deepEqual(Object.keys(v.foxyVentanas), ['PLAN', 'MATERIALS', 'NOTE', 'ADAPT', 'ACTIVITY', 'QUIZ', 'RUBRIC']);
  const inicial = v.valoresIniciales('PLAN', '', ['t1'], true);
  assert.deepEqual([inicial.temas, inicial.dur, inicial.modo, inicial.incluye], [['t1'], 80, 'parejas', ['ficha', 'ticket']]);
  const pedido = v.pedidoVentana('PLAN', { ...inicial, temas: ['t1', 't2'], dur: 45, modo: 'individual', incluye: ['ticket'], nota: 'Vienen de una evaluación floja' }, nombres);
  assert.match(pedido, /^Plan de clase: 45 minutos; trabajo individual; incluye un ticket de salida con dos preguntas\.\n/u);
  assert.match(pedido, /\nTemas: Luz, Sombra\.\nVienen de una evaluación floja$/u);
  assert.deepEqual(v.temasElegidos({ temas: ['t1', 't2'] }), ['t1', 't2']);
  assert.equal(v.foxyToolTitle(pedido), 'Luz, Sombra');
  const { foxyPedido } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-request-display.ts');
  assert.deepEqual([foxyPedido(pedido).titulo, foxyPedido(pedido).nota], ['Luz, Sombra', 'Vienen de una evaluación floja'], 'las líneas de la herramienta no se muestran');
  assert.equal(foxyPedido('Contame algo de la luz'), null);
  // Un pedido anterior, sin línea, abre con los valores de siempre y su texto como nota.
  const libre = v.valoresIniciales('PLAN', 'Una clase sobre la luz', [], false);
  assert.deepEqual([libre.temas, libre.nota, libre.dur], ['', 'Una clase sobre la luz', 80]);
  assert.equal(v.validaVentana({ nota: 'a'.repeat(1500) }), null);
  assert.match(v.validaVentana({ nota: 'a'.repeat(1501) }), /hasta 1500 caracteres/);
});

test('cada herramienta vuelve de su pedido con lo mismo que se eligió', () => {
  const v = loadTsModule('apps/web/src/features/foxy/tools/foxy-ventanas.ts');
  const elegido = {
    PLAN: { momento: 'repasar', grupo: 'cuesta', dur: 95, modo: 'grupos', incluye: ['puesta', 'adaptacion'], recursos: ['proyector'], reparto: ['20', '60', '15'] },
    MATERIALS: { grupo: 'adelante', piezas: ['ficha', 'tarjetas'], tarjetas: 8 }, NOTE: { grupo: 'cuesta', formato: 'guia-teorica', extension: '3', contenido: ['glosario'] },
    ADAPT: { versiones: ['guiada', 'desafio'] }, ACTIVITY: { grupo: 'bien', dificultad: 'alto', minutos: 25, corr: 'sin' },
    QUIZ: { grupo: 'bien', uso: 'evaluacion', preguntas: 'MULTIPLE', cantidad: 7, dificultad: 'facil' }, RUBRIC: { para: 'oral', niveles: '4', criterios: 5 },
  };
  for (const [id, valores] of Object.entries(elegido)) {
    const pedido = v.pedidoVentana(id, { ...valores, temas: 'Refracción', nota: 'Con dibujos' }, () => []);
    assert.equal(v.herramientaDePedido(pedido), id);
    assert.deepEqual(v.valoresIniciales(id, pedido, [], false), { temas: 'Refracción', nota: 'Con dibujos', ...valores }, id);
    for (const ajuste of v.ajustesPedido(pedido)) assert.equal(v.herramientaDePedido(ajuste.pedido), id, ajuste.texto);
  }
  assert.deepEqual(v.repartoDe({ dur: 80, momento: 'presentar', reparto: ['20', '60', '15'] }), v.repartoInicial(80, 'presentar'), 'si ya no suma, vuelve al sugerido');
  assert.deepEqual(v.faltasVentana('MATERIALS', { temas: ['t1'], nota: '', piezas: [] }).map(({ campo }) => campo), ['piezas']);
  assert.deepEqual(v.faltasVentana('PLAN', { temas: '', nota: '' }).map(({ campo }) => campo), ['temas']);
});

test('las fuentes del pedido: general, toda el aula, elegidas o sin lugar para todas', async () => {
  const { seleccionPedido } = loadTsModule('apps/web/src/features/foxy/workspace/foxy-herramienta.tsx');
  const pedidas = [], resolver = async (...args) => { pedidas.push(args); return undefined; }, toda = { mode: 'ALL_CLASSROOM', topicIds: [], sourceIds: [] };
  const base = { enAula: true, borrador: false, conTemas: true, temaIds: ['t1'], resolver };
  assert.deepEqual(await seleccionPedido({ ...base, enAula: false }), { topicIds: [], sourceIds: [] });
  assert.deepEqual(await seleccionPedido({ ...base, fuentes: 'AULA' }), toda, 'si no entran todas, lee el aula completa');
  assert.deepEqual(await seleccionPedido({ ...base, conTemas: false, fuentes: ['m1'] }), { topicIds: [], sourceIds: ['m1'] });
  await seleccionPedido({ ...base, fuentes: ['m1'] });
  assert.deepEqual(pedidas.at(-1), [['t1'], { topicIds: [], sourceIds: ['m1'] }]);
});

test('la ventana no envía dos veces ni se cierra mientras envía, y muestra la falla del envío', async () => {
  const { VentanaHerramienta } = componentWithPorts('apps/shared-ui/rediseno/chat-herramienta.tsx', {});
  const enviados = [], cerrados = [];
  const etapas = [{ titulo: 'Plan', campos: [{ k: 'nota', tipo: 'texto', rotulo: 'Nota', opcional: true }] }];
  const props = { nombre: 'Planificar una clase', etapas, inicial: { nota: '' }, contexto: 'General', ok: 'Armar el plan', onEnviar: v => enviados.push(v), onClose: () => cerrados.push(1) };
  const view = hookView(VentanaHerramienta, { ...props, ocupado: true, error: 'No pudimos iniciar la propuesta.' });
  try {
    await view.flush();
    const dialogo = descendants(view.tree, n => n.type?.name === 'Dialogo')[0];
    const botones = descendants(dialogo.props.pie, n => n.type?.name === 'Boton');
    assert.equal(botones[0].props.disabled, true);
    assert.equal(botones[1].props.ocupado, true);
    botones[1].props.onClick(); dialogo.props.onClose(); await view.flush();
    assert.deepEqual([enviados, cerrados], [[], []]);
    assert.match(renderToStaticMarkup(view.tree), /role="alert">No pudimos iniciar la propuesta\./);
  } finally { view.close(); }
});

test('Foxy abre plan, rúbrica, apunte y quiz en la ventana y envía el pedido con la línea y los temas del plan', async () => {
  const { FoxyWorkspace } = componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', {});
  const conversation = { id: 'chat', title: 'Luz', context: { kind: 'CLASSROOM', classroomId: ROOM }, revision: '0' };
  const units = [{ id: 'u1', title: 'Óptica', topics: [{ id: 't1', name: 'Luz' }, { id: 't2', name: 'Sombra' }] }];
  const state = { current: conversation, conversations: [conversation], nextConversationCursor: null, turns: [], activeTurn: null, nextAfterSequence: null, pending: null,
    busy: false, error: null, capabilities: { textGeneration: { enabled: true } }, curriculum: { canGenerate: true, units, classroomTitle: 'Luz' },
    selection: { mode: 'ALL_CLASSROOM', topicIds: [], sourceIds: [] } };
  const sent = [], resolved = [];
  const controller = { send: async (...args) => (sent.push(args), 'accepted'), resolveToolSelection: async (ids, repeat) => (resolved.push([ids, repeat]), { topicIds: ids, sourceIds: [] }) };
  const view = hookView(FoxyWorkspace, { state, controller, classrooms: [{ id: ROOM, name: 'Luz' }] });
  try {
    await view.flush();
    const elegir = id => descendants(view.tree, n => n.type?.name === 'FoxyMenu')[0].props.onHerramienta(id);
    const ventana = () => descendants(view.tree, n => n.type?.name === 'FoxyHerramienta')[0];
    for (const id of ['PLAN', 'RUBRIC', 'NOTE', 'QUIZ']) {
      elegir(id); await view.flush();
      assert.equal(ventana().props.id, id);
      assert.equal(ventana().props.contexto, 'Para Luz');
      ventana().props.onClose(); await view.flush();
    }
    elegir('PLAN'); await view.flush();
    const pedido = 'Plan de clase: 40 minutos; trabajo individual; incluye actividades para el grupo.\nTemas: Sombra.';
    assert.equal(await ventana().props.onPreparar(pedido, ['t2']), true);
    assert.deepEqual(sent, [['LESSON_PLAN', pedido, { topicIds: ['t2'], sourceIds: [] }]]);
    assert.deepEqual(resolved.map(([ids]) => ids), [['t2']]);
  } finally { view.close(); }
});
