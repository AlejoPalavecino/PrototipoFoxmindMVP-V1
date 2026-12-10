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
    const view = hookView(Aula, { id: ROOM, initialCode: null, onExit() {}, rediseno: { isla: 'p5-app' },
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
    (await historial()).props.onRepeat({ ...creacion, brief: 'Prepará un quiz interactivo de 5 preguntas.' }); await view.flush();
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyElegirAula').length, 0);
  } finally { view.close(); }
});
