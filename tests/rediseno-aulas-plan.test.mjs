// Corte 5 del rediseño, parte 5c.2: el plan como recorrido. Porta las reglas del plan anterior (PlanWorkspace y Plan) al
// recorrido: qué va con cada tema, quién marca, deshacer, volver a cargar, un cambio a la vez. Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const modelo = () => loadTsModule('apps/web/src/features/curriculum/plan/recorrido.ts');
// El texto visible, incluido el de las piezas del rediseño que lo reciben por props (EstadoCarga, EstadoVacio).
const text = node => typeof node === 'string' ? node : typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('')
  : node?.props ? [node.props.texto, node.props.titulo, text(node.props.children)].filter(Boolean).join('') : '';
const { canPreviewMaterial } = loadTsModule('apps/web/src/features/materials/index.ts');
const { activityTypeLabels } = loadTsModule('apps/web/src/features/activity-authoring/index.ts');

function cargar(datos) {
  const stubs = datos === undefined ? undefined : { './use-plan-workspace.ts': { usePlanWorkspace: () => datos } };
  const { PlanRecorrido } = loadTsModule('apps/web/src/features/curriculum/plan/PlanRecorrido.tsx', stubs ? { stubs } : undefined);
  return props => PlanRecorrido({ canPreviewMaterial, activityTypeLabels, reload: async () => {}, ...props,
    // El mismo cliente en cada dibujo, como en la aplicación: uno nuevo volvería a disparar la lectura.
    api: props.api.fileUrl ? props.api : Object.assign(props.api, { fileUrl: id => `/archivos/${id}` }) });
}
const unidades = () => [
  { id: 'u1', name: 'Seres vivos', topics: [{ id: 'cel', name: 'La célula', status: 'TAUGHT' }, { id: 'nut', name: 'Nutrición', status: 'PENDING' }] },
  { id: 'u2', name: 'Ecosistemas', topics: [{ id: 'cad', name: 'Cadenas', status: 'PENDING' }] },
];
const aula = (extra = {}) => ({ id: 'aula', name: 'Ciencias', revision: '4', role: 'teacher', archived: false, units: unidades(), ...extra });
const material = { id: 'm', title: 'Guía', fileId: 'f', fileName: 'guia.pdf', extension: 'pdf', sizeBytes: '2048', unitId: 'u1', topicId: 'nut', ready: true,
  previewable: true, linked: true, deleted: false, deletionPending: false };
const actividad = { id: 'a', title: 'Informe', type: 'ASSIGNMENT', status: 'PUBLISHED', unitId: 'u1', topicId: 'nut', topicIds: ['nut'], zone: 'UTC', deadlineAt: null };
const conDatos = (materials = [material], activities = [actividad]) => ({ data: { materials, activities }, error: '', retry() {} });
const esBoton = n => n.type === 'button' || n.type?.name === 'Boton';
const boton = (view, pred) => descendants(view.tree, n => esBoton(n) && pred(n))[0];
const porTexto = (view, re) => boton(view, n => re.test(text(n)));
const temaAbierto = view => descendants(view.tree, n => n.type === 'button' && n.props['data-topic-choice'] && n.props['aria-expanded'] === true).map(n => n.props['data-topic-choice']);

test('«Estamos acá» es el tema que quedó como siguiente o el primero sin dar; con todo dado no hay tema actual', () => {
  const { temaActual, estadoTema, estadoUnidad, avance } = modelo();
  const u = unidades();
  assert.equal(temaActual(u).topic.id, 'nut', 'el primero sin dar, en el orden del plan');
  u[1].topics[0].status = 'NEXT';
  assert.equal(temaActual(u).topic.id, 'cad', 'el que quedó como siguiente gana sobre el orden');
  assert.equal(estadoTema(u[0].topics[0], temaActual(u)), 'dado');
  assert.equal(estadoTema(u[0].topics[1], temaActual(u)), 'proximo');
  assert.equal(estadoTema(u[1].topics[0], temaActual(u)), 'ahora');
  const todo = unidades().map(unit => ({ ...unit, topics: unit.topics.map(t => ({ ...t, status: 'TAUGHT' })) }));
  assert.equal(temaActual(todo), null);
  assert.equal(estadoUnidad(todo[0], null), 'terminada');
  // Una unidad sin temas no divide por cero ni cuenta como terminada.
  const vacia = { id: 'v', name: 'Vacía', topics: [] };
  assert.equal(estadoUnidad(vacia, null), 'vacia');
  assert.equal(avance(vacia), 0);
  assert.equal(temaActual([vacia]), null);
});

test('materiales: del tema o de su unidad sin tema, listos, sin borrar ni reemplazar; actividades: las que nombran el tema', () => {
  const { recursosDelTema } = modelo();
  const u = unidades()[0], tema = u.topics[1];
  const data = { materials: [
    { ...material, id: 'tema' }, { ...material, id: 'unidad', topicId: null }, { ...material, id: 'otro-tema', topicId: 'cel' },
    { ...material, id: 'otra-unidad', unitId: 'u2', topicId: null }, { ...material, id: 'no-listo', ready: false },
    { ...material, id: 'borrado', deleted: true }, { ...material, id: 'reemplazado', supersededBy: 'nuevo' },
  ], activities: [
    { ...actividad, id: 'propia' }, { ...actividad, id: 'interunidad', unitId: 'u2', topicId: 'cad', topicIds: ['cad', 'nut'] },
    { ...actividad, id: 'ajena', topicIds: ['cel'] }, { ...actividad, id: 'sin-lista', topicIds: undefined, topicId: 'nut' },
  ] };
  const { materials, activities } = recursosDelTema(data, u, tema);
  assert.deepEqual(materials.map(m => m.id), ['tema', 'unidad']);
  assert.deepEqual(activities.map(a => a.id), ['propia', 'interunidad', 'sin-lista']);
});

test('el resumen de un tema no dice «Sin recursos» mientras carga', () => {
  const { resumenRecursos } = modelo();
  assert.equal(resumenRecursos(undefined), '');
  assert.equal(resumenRecursos({ materials: 0, activities: 0 }), 'Sin recursos todavía');
  assert.equal(resumenRecursos({ materials: 1, activities: 2 }), '1 material · 2 actividades');
  assert.equal(resumenRecursos({ materials: 3, activities: 0 }), '3 materiales');
  const view = hookView(cargar({ data: undefined, error: '', retry() {} }), { api: {}, room: aula() });
  return view.flush().then(() => {
    assert.doesNotMatch(text(view.tree), /Sin recursos todavía/);
    assert.match(text(view.tree), /Cargando materiales y actividades/);
  }).finally(() => view.close());
});

test('abre el tema actual; elegir otro no escribe, lo recuerda la pantalla y tocarlo de nuevo lo cierra', async () => {
  const calls = [], elegidos = [], abiertos = [];
  const view = hookView(cargar(conDatos()), { api: { call: async (...args) => calls.push(args) }, room: aula(), onSelectTopic: id => elegidos.push(id),
    onOpenActivity: id => abiertos.push(id), onOpenMaterial: id => abiertos.push(id) });
  try {
    await view.flush();
    assert.deepEqual(temaAbierto(view), ['nut'], 'abre «Estamos acá»');
    assert.match(text(view.tree), /Tu grupo va por/);
    assert.match(text(view.tree), /1 de 3 temas dados · 2 unidades/);
    assert.match(text(view.tree), /Estamos acá/);
    assert.equal(boton(view, n => n.props['data-topic-choice'] === 'cad'), undefined, 'la unidad sin el tema actual empieza plegada');
    boton(view, n => n.props['aria-label'] === 'Abrir material: Guía').props.onClick();
    boton(view, n => n.props['aria-label'] === 'Abrir actividad: Informe').props.onClick();
    assert.deepEqual(abiertos, ['m', 'a']);
    boton(view, n => n.props['id'] === 'plan-unidad-u2').props.onClick(); await view.flush();
    boton(view, n => n.props['data-topic-choice'] === 'cad').props.onClick(); await view.flush();
    assert.deepEqual(temaAbierto(view), ['cad']);
    assert.deepEqual(elegidos, ['cad']);
    boton(view, n => n.props['data-topic-choice'] === 'cad').props.onClick(); await view.flush();
    assert.deepEqual(temaAbierto(view), [], 'tocar el tema abierto lo cierra');
    assert.deepEqual(calls, [], 'elegir, abrir y plegar no escriben');
  } finally { view.close(); }
});

test('con la pantalla que recuerda el tema elegido: elegir, cerrar y volver a abrir', async () => {
  const props = { api: {}, room: aula() };
  props.onSelectTopic = id => { props.selectedTopicId = id; };
  const view = hookView(cargar(conDatos()), props);
  try {
    await view.flush();
    boton(view, n => n.props['data-topic-choice'] === 'cel').props.onClick(); await view.flush();
    assert.equal(props.selectedTopicId, 'cel'); assert.deepEqual(temaAbierto(view), ['cel']);
    boton(view, n => n.props['data-topic-choice'] === 'cel').props.onClick(); await view.flush();
    assert.deepEqual(temaAbierto(view), [], 'cerrar el elegido lo cierra aunque siga elegido');
    boton(view, n => n.props['data-topic-choice'] === 'cel').props.onClick(); await view.flush();
    assert.deepEqual(temaAbierto(view), ['cel']);
    boton(view, n => n.props['data-topic-choice'] === 'nut').props.onClick(); await view.flush();
    assert.equal(props.selectedTopicId, 'nut'); assert.deepEqual(temaAbierto(view), ['nut']);
  } finally { view.close(); }
});

test('un tema elegido de afuera (por ejemplo, desde Inicio) se abre aunque no sea el actual', async () => {
  const view = hookView(cargar(conDatos()), { api: {}, room: aula(), selectedTopicId: 'cad' });
  try { await view.flush(); assert.deepEqual(temaAbierto(view), ['cad']); } finally { view.close(); }
});

test('el docente marca con la revisión del aula, vuelve a cargar y puede deshacer restaurando NEXT', async () => {
  const calls = []; let revision = 4;
  const props = { api: { call: async (path, method, payload) => { calls.push({ path, method, payload }); } }, room: aula({ units: [
    { id: 'u1', name: 'Seres vivos', topics: [{ id: 'nut', name: 'Nutrición', status: 'NEXT' }] }] }) };
  props.reload = async () => { props.room = { ...props.room, revision: String(++revision) }; };
  const view = hookView(cargar(conDatos()), props);
  try {
    await view.flush();
    await porTexto(view, /^Marcar como dado en clase$/).props.onClick(); await view.flush();
    assert.match(text(view.tree), /Tema marcado como dado\./);
    // El aviso va en su propio elemento, como en el plan anterior: las pruebas de navegador lo buscan exacto.
    assert.ok(descendants(view.tree, n => n.type === 'span' && text(n) === 'Tema marcado como dado.').length);
    await porTexto(view, /^Deshacer avance$/).props.onClick(); await view.flush();
    assert.deepEqual(calls.map(c => [c.path, c.method, c.payload.revision, c.payload.operation]), [
      ['/aula/plan', 'POST', '4', { action: 'setTopicState', id: 'nut', status: 'TAUGHT' }],
      ['/aula/plan', 'POST', '5', { action: 'setTopicState', id: 'nut', status: 'NEXT' }],
    ]);
    assert.match(text(view.tree), /Cambio deshecho\./);
  } finally { view.close(); }
});

test('marcar el tema actual lo deja abierto aunque «Estamos acá» pase al siguiente', async () => {
  const props = { api: { call: async () => {} }, room: aula() };
  props.reload = async () => { props.room = aula({ revision: '5', units: unidades().map(unit => ({ ...unit, topics: unit.topics.map(t => t.id === 'nut' ? { ...t, status: 'TAUGHT' } : t) })) }); };
  const view = hookView(cargar(conDatos()), props);
  try {
    await view.flush();
    assert.deepEqual(temaAbierto(view), ['nut']);
    await porTexto(view, /^Marcar como dado en clase$/).props.onClick(); await view.flush();
    assert.deepEqual(temaAbierto(view), ['nut'], 'el tema marcado sigue abierto');
    assert.ok(porTexto(view, /^Volver a pendiente$/));
    assert.match(text(view.tree), /Tu grupo va porCadenas/, 'la tarjeta ya muestra el tema siguiente');
  } finally { view.close(); }
});

test('un cambio a la vez: dos toques seguidos guardan una sola vez', async () => {
  let llamadas = 0, soltar;
  const view = hookView(cargar(conDatos()), { api: { call: () => { llamadas++; return new Promise(r => { soltar = r; }); } }, room: aula() });
  try {
    await view.flush();
    const marcar = porTexto(view, /^Marcar como dado en clase$/);
    const primero = marcar.props.onClick(); marcar.props.onClick();
    assert.equal(llamadas, 1);
    soltar(); await primero; await view.flush();
  } finally { view.close(); }
});

test('si guardar falla se ve el error y no se ofrece deshacer', async () => {
  const view = hookView(cargar(conDatos()), { api: { call: async () => { throw new Error('Conflicto de revisión'); } }, room: aula(),
    reload: async () => { throw new Error('no debe recargar'); } });
  try {
    await view.flush();
    await porTexto(view, /^Marcar como dado en clase$/).props.onClick(); await view.flush();
    assert.ok(descendants(view.tree, n => n.props?.role === 'alert' || (n.type?.name === 'Nota' && n.props?.tono === 'error') && /Conflicto de revisión/.test(text(n))).length);
    assert.equal(porTexto(view, /^Deshacer avance$/), undefined);
  } finally { view.close(); }
});

test('si se guardó pero no se pudo volver a leer: «Actualizar Plan» recupera sin reenviar el marcado', async () => {
  let escrituras = 0, lecturas = 0;
  const view = hookView(cargar(conDatos()), { api: { call: async () => { escrituras++; } }, room: aula(), onAddMaterial() {},
    reload: async () => { lecturas++; if (lecturas === 1) throw new Error('sin conexión'); } });
  try {
    await view.flush();
    await porTexto(view, /^Marcar como dado en clase$/).props.onClick(); await view.flush();
    assert.equal(porTexto(view, /^Marcar como dado en clase$/).props.disabled, true, 'no se marca otra vez hasta actualizar');
    assert.equal(porTexto(view, /^Subir$/).props.disabled, true);
    await porTexto(view, /^Actualizar Plan$/).props.onClick(); await view.flush();
    assert.equal(escrituras, 1); assert.equal(lecturas, 2);
    assert.equal(porTexto(view, /^Marcar como dado en clase$/).props.disabled, false);
  } finally { view.close(); }
});

test('subir y crear llevan la unidad y el tema; volver a pendiente desde un tema dado', async () => {
  const subidas = [], creadas = [], calls = [];
  const view = hookView(cargar(conDatos()), { api: { call: async (...args) => calls.push(args) }, room: aula(), selectedTopicId: 'cel',
    onAddMaterial: ctx => subidas.push(ctx), onCreateActivity: ctx => creadas.push(ctx) });
  try {
    await view.flush();
    boton(view, n => n.props['aria-label'] === 'Subir archivo para La célula').props.onClick();
    boton(view, n => n.props['aria-label'] === 'Crear una actividad para La célula').props.onClick();
    assert.deepEqual(subidas, [{ unitId: 'u1', topicIds: ['cel'] }]);
    assert.deepEqual(creadas, [{ unitId: 'u1', topicIds: ['cel'] }]);
    await porTexto(view, /^Volver a pendiente$/).props.onClick(); await view.flush();
    assert.deepEqual(calls.map(c => c[2].operation), [{ action: 'setTopicState', id: 'cel', status: 'PENDING' }]);
  } finally { view.close(); }
});

for (const extra of [{ role: 'student' }, { archived: true }]) test(`sin escritura en el plan: ${JSON.stringify(extra)}`, async () => {
  const view = hookView(cargar(conDatos()), { api: {}, room: aula(extra), carpetaHref: '/carpetas-de-estudio?crear=1&aula=aula', onAddMaterial() {}, onCreateActivity() {}, onOpenActivity() {} });
  try {
    await view.flush();
    assert.ok(boton(view, n => n.props['aria-label'] === 'Abrir actividad: Informe'), 'se consulta igual');
    assert.equal(porTexto(view, /Marcar como dado|Volver a pendiente|Deshacer/), undefined);
    assert.equal(boton(view, n => /^(Subir archivo|Crear una actividad) para/.test(n.props['aria-label'] ?? '')), undefined);
    const carpeta = descendants(view.tree, n => n.type === 'a' && /Estudiar este tema con Foxy/.test(text(n)));
    assert.equal(carpeta.length, extra.role === 'student' ? 1 : 0, 'sólo el estudiante arma su carpeta desde el plan');
    if (extra.role === 'student') {
      assert.equal(carpeta[0].props.href, '/carpetas-de-estudio?crear=1&aula=aula');
      assert.match(text(view.tree), /Ahora están viendo/);
      assert.match(text(view.tree), /Tu docente todavía no sumó materiales|Guía/);
    }
  } finally { view.close(); }
});

test('si los recursos no se pueden leer se dice, con reintentar, sin fingir un tema vacío', async () => {
  let reintentos = 0;
  const view = hookView(cargar({ data: undefined, error: 'Lectura no disponible', retry: () => { reintentos++; } }), { api: {}, room: aula() });
  try {
    await view.flush();
    const alerta = descendants(view.tree, n => n.props?.role === 'alert' || (n.type?.name === 'Nota' && n.props?.tono === 'error'))[0];
    assert.match(text(alerta), /Lectura no disponible/);
    assert.doesNotMatch(text(view.tree), /Todavía no tiene materiales|Sin recursos todavía/);
    porTexto(view, /^Reintentar materiales y actividades$/).props.onClick();
    assert.equal(reintentos, 1);
  } finally { view.close(); }
});

test('sin temas: el aula lo dice; una unidad vacía también, y con todo dado el plan está completo', async () => {
  const vacia = hookView(cargar(conDatos()), { api: {}, room: aula({ units: [] }) });
  try { await vacia.flush(); assert.match(text(vacia.tree), /El aula todavía no tiene temas/); } finally { vacia.close(); }
  const units = [{ id: 'u1', name: 'Hecha', topics: [{ id: 'x', name: 'X', status: 'TAUGHT' }] }, { id: 'u2', name: 'Sin temas', topics: [] }];
  const view = hookView(cargar(conDatos()), { api: {}, room: aula({ units }) });
  try {
    await view.flush();
    assert.match(text(view.tree), /Plan completo/);
    assert.match(text(view.tree), /Ya dieron todos los temas/);
    assert.equal(porTexto(view, /Ir a ese tema/), undefined);
    boton(view, n => n.props['id'] === 'plan-unidad-u2').props.onClick(); await view.flush();
    assert.match(text(view.tree), /Todavía no hay temas en esta unidad/);
    assert.match(text(view.tree), /Sin temas todavía/);
    assert.doesNotMatch(JSON.stringify(view.tree), /NaN/);
  } finally { view.close(); }
});

// Portada de foxmind-3d-flows-plan (5c.3): con el gancho real, el plan sólo lee, y el error de lectura se puede reintentar.
test('con la lectura real: pide materiales y actividades sólo con GET, abre el archivo protegido y reintenta tras un error', async () => {
  const calls = []; let falla = true;
  const api = { fileUrl: (id, preview) => `/protegido/${id}?preview=${preview}`, call: async (path, method) => {
    calls.push([path, method ?? 'GET']);
    if (falla) throw new Error('Lectura no disponible');
    return path.endsWith('/library') ? [
      { ...material, id: 'visible', title: 'Documento visible', fileId: 'archivo' },
      { ...material, id: 'no-previsualizable', title: 'Planilla', fileId: 'planilla', previewable: false },
    ] : { activities: [actividad] };
  } };
  const view = hookView(cargar(undefined), { api, room: aula() });
  try {
    await view.flush();
    assert.match(text(descendants(view.tree, n => n.props?.role === 'alert' || (n.type?.name === 'Nota' && n.props?.tono === 'error'))[0]), /Lectura no disponible/);
    falla = false;
    porTexto(view, /^Reintentar materiales y actividades$/).props.onClick(); await view.flush(); await view.flush();
    assert.deepEqual(calls.map(c => c.join(' ')), ['/aula/library GET', '/aula/activities GET', '/aula/library GET', '/aula/activities GET']);
    const enlaces = descendants(view.tree, n => n.type === 'a' && /^Abrir material:/.test(n.props['aria-label'] ?? ''));
    assert.deepEqual(enlaces.map(n => n.props.href), ['/protegido/archivo?preview=true', '/protegido/planilla?preview=false'], 'sin onOpenMaterial, el material es un enlace');
    assert.ok(boton(view, n => n.props['aria-label'] === 'Abrir actividad: Informe'));
  } finally { view.close(); }
});

test('el aula con el rediseño usa el recorrido y su hoja cumple las reglas de la capa', () => {
  const aulaFuente = fs.readFileSync('apps/web/src/application/workflows/classroom-workspace/Aula.tsx', 'utf8');
  // El plan nuevo va fuera de la isla del tema anterior: las reglas de #classroom-main le pisaban colores y botones.
  // 7e: la isla se retiró del todo.
  assert.ok(aulaFuente.indexOf('{planDelAula}') > 0 && !aulaFuente.includes('IslaAnterior'));
  assert.equal(aulaFuente.split('{planDelAula}').length, 2, 'el plan se dibuja una sola vez');
  assert.match(aulaFuente, /<PlanRecorrido\b/);
  const hoja = fs.readFileSync('apps/web/src/features/curriculum/styles/rediseno/plan.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectores = [...hoja.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map(m => m[2].trim()).filter(Boolean);
  assert.ok(selectores.length > 20);
  for (const selector of selectores) for (const parte of selector.split(/,(?![^(]*\))/)) assert.match(parte.trim(), /^\.fmr /, parte);
  assert.deepEqual([...new Set([...hoja.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]).filter(v => !v.startsWith('--fmr-')))], []);
  assert.match(fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /@import "\.\.\/\.\.\/\.\.\/features\/curriculum\/styles\/rediseno\/plan\.css";/);
});
