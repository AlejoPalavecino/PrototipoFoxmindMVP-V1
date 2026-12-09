// Corte 5 del rediseño, parte 5d.4 (AU-5): desde un tema del plan se relacionan materiales y actividades que ya existen,
// de cualquier unidad. Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const modelo = () => loadTsModule('apps/web/src/features/curriculum/plan/recorrido.ts');
const text = node => typeof node === 'string' ? node : typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('')
  : node?.props ? [node.props.texto, node.props.titulo, text(node.props.children)].filter(Boolean).join('') : '';
const esBoton = n => n.type === 'button' || n.type?.name === 'Boton';
const boton = (tree, re) => descendants(tree, n => esBoton(n) && (re.test(text(n)) || re.test(n.props['aria-label'] ?? '')))[0];
const deTipo = (tree, nombre) => descendants(tree, n => n.type?.name === nombre);
const labels = { ASSIGNMENT: 'Trabajo práctico', QUESTIONNAIRE: 'Cuestionario' };

const unidades = () => [
  { id: 'u1', name: 'Seres vivos', topics: [{ id: 'cel', name: 'La célula', status: 'TAUGHT' }, { id: 'nut', name: 'Nutrición', status: 'PENDING' }] },
  { id: 'u2', name: 'Ecosistemas', topics: [{ id: 'cad', name: 'Cadenas', status: 'PENDING' }] },
];
const aula = (extra = {}) => ({ id: 'aula', name: 'Ciencias', revision: '4', role: 'teacher', archived: false, units: unidades(), ...extra });
const material = (extra = {}) => ({ id: 'm', title: 'Guía', fileId: 'f', fileName: 'guia.pdf', extension: 'pdf', sizeBytes: '2048', unitId: 'u1', topicId: 'cel',
  ready: true, previewable: true, linked: true, deleted: false, deletionPending: false, contentKind: 'FILE', relatedTopicIds: [], ...extra });
const actividad = (extra = {}) => ({ id: 'a', title: 'Informe', type: 'ASSIGNMENT', status: 'PUBLISHED', unitId: 'u1', topicId: 'cel', topicIds: ['cel'],
  zone: 'UTC', deadlineAt: null, ...extra });
const datos = () => ({
  materials: [material({ id: 'propio', title: 'Del tema', unitId: 'u2', topicId: 'cad' }), material({ id: 'rel', title: 'Relacionado', relatedTopicIds: ['cad'] }),
    material({ id: 'libre', title: 'Mapa', unitId: null, topicId: null, contentKind: 'TEXT' }), material({ id: 'borrado', deleted: true }),
    material({ id: 'viejo', supersededBy: 'rel' })],
  activities: [actividad({ id: 'nace', title: 'Nace en cadenas', unitId: 'u2', topicId: 'cad', topicIds: ['cad'] }),
    actividad({ id: 'suma', title: 'Suma cadenas', topicIds: ['cel', 'cad'] }), actividad({ id: 'borrador', title: null, status: 'DRAFT', topicIds: [] })],
});

test('candidatos: vigentes de cualquier unidad, el propio marcado, con su unidad y tipo; la búsqueda mira el nombre', () => {
  const { candidatosRelacion, relacionadosConTema } = modelo();
  const mats = candidatosRelacion('materiales', datos(), unidades(), 'cad', labels);
  assert.deepEqual(mats.map(item => [item.id, item.propio, item.detalle]), [
    ['propio', true, 'Unidad 2 · PDF'], ['rel', false, 'Unidad 1 · PDF'], ['libre', false, 'Sin unidad · Lectura']], 'sin borrados ni versiones reemplazadas');
  assert.deepEqual(candidatosRelacion('materiales', datos(), unidades(), 'cad', labels, ' MAPA').map(item => item.id), ['libre']);
  const acts = candidatosRelacion('actividades', datos(), unidades(), 'cad', labels);
  assert.deepEqual(acts.map(item => [item.id, item.propio, item.detalle]), [
    ['nace', true, 'Unidad 2 · Trabajo práctico'], ['suma', false, 'Unidad 1 · Trabajo práctico'], ['borrador', false, 'Unidad 1 · Trabajo práctico · borrador']]);
  assert.equal(acts[2].nombre, 'Borrador sin título');
  assert.deepEqual([...relacionadosConTema('materiales', datos(), 'cad')], ['rel']);
  assert.deepEqual([...relacionadosConTema('actividades', datos(), 'cad')], ['suma'], 'la que nace en el tema no cuenta como relacionada');
});

test('el plan muestra en el tema las actividades relacionadas con él', () => {
  const { recursosDelTema } = modelo();
  const u = unidades()[1];
  assert.deepEqual(recursosDelTema(datos(), u, u.topics[0]).activities.map(item => item.id), ['nace', 'suma']);
  assert.deepEqual(recursosDelTema(datos(), u, u.topics[0]).materials.map(item => item.id), ['propio', 'rel']);
});

function panel(props) {
  const { RelacionarConTema } = loadTsModule('apps/web/src/features/curriculum/plan/RelacionarConTema.tsx');
  return hookView(RelacionarConTema, { room: aula(), topic: { id: 'cad', name: 'Cadenas' }, data: datos(), activityTypeLabels: labels,
    onClose() {}, onSaved() {}, ...props });
}
const marcas = tree => deTipo(tree, 'Marca');
const pie = tree => deTipo(tree, 'Panel')[0].props.pie;

test('relacionar materiales: el propio se ve fijo, se guarda exactamente lo elegido con la revisión y se cuenta lo que cambió', async () => {
  const llamadas = [], guardados = [];
  const view = panel({ tipo: 'materiales', api: { call: async (...args) => { llamadas.push(args); } }, onSaved: cambio => { guardados.push(cambio); } });
  try {
    await view.flush();
    assert.equal(deTipo(view.tree, 'Panel')[0].props.titulo, 'Relacionar materiales');
    assert.deepEqual(marcas(view.tree).map(n => [n.props.checked, n.props.disabled]), [[true, true], [true, false], [false, false]]);
    assert.match(text(marcas(view.tree)[0]), /Ya es de este tema/);
    marcas(view.tree)[1].props.onChange(); marcas(view.tree)[2].props.onChange(); await view.flush();
    await boton(pie(view.tree), /^Confirmar$/).props.onClick(); await view.flush();
    assert.deepEqual(llamadas, [['/aula/library', 'POST', { revision: '4', operation: { action: 'relateTopic', topicId: 'cad', materialIds: ['libre'] } }]]);
    assert.deepEqual(guardados, [{ mas: 1, menos: 1 }]);
  } finally { view.close(); }
});

test('relacionar actividades: va a actividades y un conflicto de revisión se explica sin darse por guardado', async () => {
  const llamadas = [], guardados = [];
  const conflicto = Object.assign(new Error('CONFLICT'), { code: 'CONFLICT' });
  const view = panel({ tipo: 'actividades', api: { call: async (...args) => { llamadas.push(args); throw conflicto; } }, onSaved: () => guardados.push(1) });
  try {
    await view.flush();
    marcas(view.tree)[2].props.onChange(); await view.flush();
    await boton(pie(view.tree), /^Confirmar$/).props.onClick(); await view.flush();
    assert.deepEqual(llamadas[0].slice(0, 2), ['/aula/activities', 'POST']);
    assert.deepEqual(llamadas[0][2].operation, { action: 'relateTopic', topicId: 'cad', activityIds: ['suma', 'borrador'] });
    assert.match(text(view.tree), /El aula cambió mientras elegías/);
    assert.deepEqual(guardados, []);
  } finally { view.close(); }
});

test('sin nada para relacionar, el panel lo dice y ofrece cerrar', async () => {
  const view = panel({ tipo: 'actividades', data: { materials: [], activities: [] }, api: { call: async () => {} } });
  try {
    await view.flush();
    assert.match(text(view.tree), /Esta aula todavía no tiene actividades/);
    assert.ok(boton(pie(view.tree), /^Entendido$/));
    assert.equal(marcas(view.tree).length, 0);
  } finally { view.close(); }
});

function plan(datosPlan, props) {
  const { PlanRecorrido } = loadTsModule('apps/web/src/features/curriculum/plan/PlanRecorrido.tsx',
    { stubs: { './use-plan-workspace.ts': { usePlanWorkspace: () => ({ data: datosPlan, error: '', retry() {} }) } } });
  const { canPreviewMaterial } = loadTsModule('apps/web/src/features/materials/index.ts');
  return hookView(PlanRecorrido, { canPreviewMaterial, activityTypeLabels: labels, reload: async () => {},
    api: { call: async () => {}, fileUrl: id => `/archivos/${id}` }, selectedTopicId: 'cad', ...props });
}

test('«Relacionar» está en el tema para el docente de un aula activa y abre el panel; el estudiante y un aula archivada no lo ven', async () => {
  for (const [room, ve] of [[aula(), true], [aula({ role: 'student' }), false], [aula({ archived: true }), false]]) {
    const view = plan(datos(), { room });
    try {
      await view.flush();
      const material = boton(view.tree, /^Relacionar un material de la biblioteca con Cadenas$/);
      assert.equal(Boolean(material), ve, `${room.role} archivada=${room.archived}`);
      assert.equal(Boolean(boton(view.tree, /^Relacionar una actividad ya creada con Cadenas$/)), ve);
      if (!ve) continue;
      material.props.onClick(); await view.flush();
      const [abierto] = deTipo(view.tree, 'RelacionarConTema');
      assert.equal(abierto.props.tipo, 'materiales');
      assert.equal(abierto.props.topic.id, 'cad');
      await abierto.props.onSaved({ mas: 2, menos: 1 }); await view.flush();
      assert.equal(deTipo(view.tree, 'RelacionarConTema').length, 0);
      assert.match(text(view.tree), /2 materiales relacionados · 1 relación quitada con «Cadenas»\./);
    } finally { view.close(); }
  }
});
