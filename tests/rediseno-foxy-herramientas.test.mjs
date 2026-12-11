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

test('«Crear una actividad» en Foxy pide el aula, propone la de la conversación y no ofrece archivadas', async () => {
  const { FoxyElegirAula } = componentWithPorts('apps/web/src/features/foxy/tools/foxy-elegir-aula.tsx', {});
  const idas = [];
  const aulas = [{ id: ROOM, name: 'Luz', division: '3.° A' }, { id: OTRA, name: 'Sonido' }, { id: 'arch', name: 'Vieja', archived: true }];
  const view = hookView(FoxyElegirAula, { aulas, actual: OTRA, onIr: id => idas.push(id), onClose() {} });
  try {
    await view.flush();
    const dialogo = descendants(view.tree, n => n.type?.name === 'Dialogo')[0];
    const tarjetas = descendants(view.tree, n => n.type?.name === 'TarjetasOpcion')[0];
    assert.deepEqual(tarjetas.props.options.map(o => o.titulo), ['Luz', 'Sonido']);
    assert.equal(tarjetas.props.value, OTRA);
    descendants(dialogo.props.pie, n => n.type?.name === 'Boton' && n.props.variante === 'primario')[0].props.onClick();
    assert.deepEqual(idas, [OTRA]);
  } finally { view.close(); }
  const sinAula = hookView(FoxyElegirAula, { aulas: [aulas[0], aulas[1]], onIr: id => idas.push(id), onClose() {} });
  try {
    await sinAula.flush();
    const dialogo = descendants(sinAula.tree, n => n.type?.name === 'Dialogo')[0];
    descendants(dialogo.props.pie, n => n.type?.name === 'Boton' && n.props.variante === 'primario')[0].props.onClick(); await sinAula.flush();
    assert.equal(idas.length, 1, 'sin aula elegida no navega');
    assert.match(renderToStaticMarkup(sinAula.tree), /Elegí un aula para seguir/);
  } finally { sinAula.close(); }
  const vacio = hookView(FoxyElegirAula, { aulas: [aulas[2]], onIr: id => idas.push(id), onClose() {} });
  try {
    await vacio.flush();
    assert.match(renderToStaticMarkup(vacio.tree), /necesitás un aula activa/);
    const pie = descendants(vacio.tree, n => n.type?.name === 'Dialogo')[0].props.pie;
    assert.equal(pie.props.children, 'Entendido');
  } finally { vacio.close(); }
});

test('la herramienta «Crear una actividad» de Foxy navega a Crear con Foxy del aula elegida', async () => {
  const { FoxyWorkspace } = componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', {});
  const conversation = { id: 'chat', title: 'Luz', context: { kind: 'CLASSROOM', classroomId: ROOM }, revision: '0' };
  const state = { current: conversation, conversations: [conversation], nextConversationCursor: null, turns: [], activeTurn: null, nextAfterSequence: null, pending: null,
    busy: false, error: null, capabilities: { textGeneration: { enabled: true } }, curriculum: { canGenerate: true, units: [], classroomTitle: 'Luz' }, selection: { topicIds: [], sourceIds: [] } };
  const navegado = [];
  const view = hookView(FoxyWorkspace, { state, controller: {}, classrooms: [{ id: ROOM, name: 'Luz' }],
    destinationHref: target => JSON.stringify(target), onNavigate: href => navegado.push(JSON.parse(href)) });
  try {
    await view.flush();
    const barra = descendants(view.tree, n => n.type?.name === 'BarraChat')[0];
    barra.props.onHerramienta('ACTIVITY'); await view.flush();
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyToolDialog').length, 0, 'Foxy ya no arma la actividad');
    const elegir = descendants(view.tree, n => n.type?.name === 'FoxyElegirAula')[0];
    assert.equal(elegir.props.actual, ROOM);
    elegir.props.onIr(ROOM); await view.flush();
    assert.deepEqual(navegado, [{ kind: 'create-activity', classroomId: ROOM, mode: 'foxy' }]);
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyElegirAula').length, 0);

    // «Volver a preparar» un trabajo práctico también pide el aula; un quiz vuelve a la ventana de Foxy.
    const historial = async () => {
      descendants(view.tree, n => n.type?.name === 'BarraChat')[0].props.onHistorial(); await view.flush();
      return descendants(view.tree, n => n.type?.name === 'FoxyHistorial')[0];
    };
    const creacion = { id: 'c1', kind: 'ACTIVITY', conversationId: 'chat', title: 'Trabajo', brief: 'Un trabajo práctico sobre la luz.' };
    (await historial()).props.onRepeat(creacion); await view.flush();
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyElegirAula').length, 1);
    descendants(view.tree, n => n.type?.name === 'FoxyElegirAula')[0].props.onClose(); await view.flush();
    const quiz = 'Prepará un quiz interactivo de 5 preguntas.\nFormato: verdadero o falso.\nTemas: Luz.';
    (await historial()).props.onRepeat({ ...creacion, brief: quiz }); await view.flush();
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyElegirAula').length, 0);
    const ventana = descendants(view.tree, n => n.type?.name === 'FoxyVentana')[0];
    assert.deepEqual([ventana.props.id, ventana.props.pedidoInicial], ['QUIZ', quiz]);
    const { valoresIniciales } = loadTsModule('apps/web/src/features/foxy/tools/foxy-ventanas.ts');
    assert.deepEqual(valoresIniciales('QUIZ', quiz, [], false), { temas: 'Luz', nota: '', formato: 'TRUE_FALSE', cantidad: 5 });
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
  for (const libre of ['Prepará un plan sobre la luz', 'Plan de clase: 90 minutos; trabajo en grupos; incluye nada.']) {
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
  assert.deepEqual(Object.keys(v.foxyVentanas), ['NOTE', 'PLAN', 'RUBRIC', 'QUIZ']);
  assert.deepEqual(v.foxyVentanas.PLAN.etapas[0].campos.map(campo => campo.k), ['temas', 'dur', 'modo', 'incluye', 'nota']);
  assert.deepEqual(v.foxyVentanas.RUBRIC.etapas[0].campos.map(campo => campo.k), ['temas', 'para', 'niveles', 'criterios', 'nota']);
  const inicial = v.valoresIniciales('PLAN', '', ['t1'], true);
  assert.deepEqual(inicial, { temas: ['t1'], nota: '', dur: '80', modo: 'parejas', incluye: ['act', 'exp', 'din'] });
  const pedido = v.pedidoVentana('PLAN', { ...inicial, temas: ['t1', 't2'], dur: '40', modo: 'individual', incluye: ['exp'] }, nombres);
  assert.equal(pedido, 'Plan de clase: 40 minutos; trabajo individual; incluye formas de explicar el tema.\nTemas: Luz, Sombra.');
  assert.deepEqual(v.temasElegidos({ temas: ['t1', 't2'] }), ['t1', 't2']);
  assert.equal(v.foxyToolTitle(pedido), 'Luz, Sombra');
  // Sin plan, el tema se escribe y vuelve al campo de texto.
  const escrito = v.pedidoVentana('RUBRIC', { temas: 'Refracción', nota: 'Que valore el procedimiento', para: 'ev', niveles: '4', criterios: 3 }, nombres);
  assert.equal(escrito, 'Rúbrica: para evaluación escrita; 4 niveles de logro; 3 criterios.\nTemas: Refracción.\nQue valore el procedimiento');
  assert.deepEqual(v.valoresIniciales('RUBRIC', escrito, [], false), { temas: 'Refracción', nota: 'Que valore el procedimiento', para: 'ev', niveles: '4', criterios: 3 });
  assert.deepEqual(v.temasElegidos({ temas: 'Refracción' }), []);
  // Un pedido anterior, sin línea, abre con los valores de siempre y su texto como nota.
  assert.deepEqual(v.valoresIniciales('PLAN', 'Una clase sobre la luz', [], false), { temas: '', nota: 'Una clase sobre la luz', dur: '80', modo: 'parejas', incluye: ['act', 'exp', 'din'] });
  assert.equal(v.validaVentana({ nota: 'a'.repeat(1500) }), null);
  assert.match(v.validaVentana({ nota: 'a'.repeat(1501) }), /hasta 1500 caracteres/);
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
    const barra = () => descendants(view.tree, n => n.type?.name === 'BarraChat')[0];
    const ventana = () => descendants(view.tree, n => n.type?.name === 'FoxyVentana')[0];
    for (const [herramienta, id] of [['PLAN', 'PLAN'], ['RUBRIC', 'RUBRIC'], ['NOTE', 'NOTE'], ['QUIZ', 'QUIZ']]) {
      barra().props.onHerramienta(herramienta); await view.flush();
      assert.equal(ventana().props.id, id);
      assert.deepEqual(ventana().props.temas.map(tema => tema.name), ['Luz', 'Sombra']);
      assert.match(ventana().props.contexto, /^Foxy trabaja con Luz · aula completa · 0 fuentes$/);
      ventana().props.onClose(); await view.flush();
    }
    barra().props.onHerramienta('PLAN'); await view.flush();
    const pedido = 'Plan de clase: 40 minutos; trabajo individual; incluye actividades para el grupo.\nTemas: Sombra.';
    assert.equal(await ventana().props.onPreparar(pedido, ['t2']), true);
    assert.deepEqual(sent, [['LESSON_PLAN', pedido, { topicIds: ['t2'], sourceIds: [] }]]);
    assert.deepEqual(resolved, [[['t2'], undefined]]);
  } finally { view.close(); }
});
