// Corte 4, parte 4d.1: piezas del Inicio del estudiante con el rediseño (banda, «Lo que tenés abierto»,
// «Devoluciones nuevas» y «Seguí donde dejaste»). Sin red ni proveedores: el contrato de Inicio es sintético.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const piezas = () => loadTsModule('apps/web/src/features/home/inicio/index.ts');
const html = element => renderToStaticMarkup(element);
const NOW = '2026-12-05T13:30:00.000Z', ZONA = 'America/Argentina/Buenos_Aires';
const room = (id, extra = {}) => ({ id, name: `Matemática ${id}`, division: '3.° A', subject: 'Matemática', role: 'student', coverKey: 'math', archived: false, timeZone: ZONA, ...extra });
const ready = (items, extra = {}) => ({ status: 'ready', items, totalItems: items.length, nextCursor: null, ...extra });
const caida = { status: 'error', code: 'SERVICE_UNAVAILABLE', retryable: true };
const nada = { status: 'not-applicable' };
const pendiente = (id, extra = {}) => ({ id, title: `TP ${id}`, classroom: room('a'), activityType: 'ASSIGNMENT', state: 'first-submission', attemptId: null,
  deadlineAt: '2026-12-09T23:59:00.000Z', reception: 'open', late: false, target: { kind: 'activity', classroomId: 'a', activityId: `act-${id}` }, ...extra });
const devolucion = (id, extra = {}) => ({ id, title: `Cuestionario ${id}`, classroom: room('a'), activityType: 'QUESTIONNAIRE', attemptNumber: 1, finalGrade: '8.5',
  publishedAt: '2026-12-04T12:00:00.000Z', changedAt: '2026-12-04T12:00:00.000Z', availability: 'available',
  target: { kind: 'grade', classroomId: 'a', activityId: `act-${id}`, attemptId: `int-${id}`, gradeId: `nota-${id}` }, ...extra });
const carpeta = (extra = {}) => ({ id: 'c1', title: 'Ecuaciones', target: { kind: 'study-folder', folderId: 'c1' }, subject: 'Matemática', bannerKey: 'math',
  lastPractice: { finalizedAt: '2026-12-04T15:00:00.000Z', questions: 5 }, suggestedTopic: { id: 't1', title: 'Denominadores', state: 'TO_REVIEW' }, ...extra });
function inicio(modules = {}, extra = {}) {
  return { version: 1, subjectId: 'alumna', generatedAt: NOW, timeZone: ZONA, participation: 'study',
    memberships: { study: 2, teach: 0, archived: 0 }, setup: { drafts: 0, invitations: 0 },
    modules: { pending: ready([]), drafts: ready([]), submitted: ready([]), review: nada, feedback: ready([]), agenda: ready([]), queries: nada,
      materials: ready([]), classrooms: ready([]), study: ready([]), ...modules }, ...extra };
}

test('banda: cuenta lo abierto, nombra lo que cierra primero y lleva a seguirlo', () => {
  const { bandaEstudiante } = piezas();
  const banda = bandaEstudiante(inicio({ pending: ready([pendiente('1'), pendiente('2', { activityType: 'QUESTIONNAIRE' })], { totalItems: 4 }) }), 'Valentina Rodríguez');
  assert.equal(banda.titulo, 'Hola, Valentina');
  assert.equal(banda.escena, 'inicioEstudiante');
  assert.equal(banda.foxy, 'libros');
  assert.equal(banda.texto.fuerte, '4 actividades abiertas');
  assert.match(banda.texto.resto, /^\. La que cierra primero es «TP 1»: vence el .+ a las \d\d:\d\d\.$/);
  assert.deepEqual(banda.acciones.map(accion => [accion.id, accion.label, accion.primaria]),
    [['seguir', 'Seguir con el trabajo práctico', true], ['mi-estudio', 'Repasar en Mi estudio', false]]);
  assert.deepEqual(banda.acciones[0].target, { ...pendiente('1').target, mode: 'respond' }, 'abre la actividad para responder');
  assert.equal(banda.acciones[1].href, '/carpetas-de-estudio');

  const una = bandaEstudiante(inicio({ pending: ready([pendiente('1', { deadlineAt: null })]) }), 'Valentina');
  assert.equal(una.texto.fuerte, '1 actividad abierta');
  assert.equal(una.texto.resto, '. Es «TP 1», sin fecha de cierre.');
  const cerrada = bandaEstudiante(inicio({ pending: ready([pendiente('1', { reception: 'closed' })]) }), 'Valentina');
  assert.deepEqual(cerrada.acciones[0], { id: 'seguir', label: 'Consultar la actividad', primaria: true, target: pendiente('1').target }, 'con el plazo cerrado sólo se consulta');
});

test('banda: «Estás al día» sólo con pendientes listos y vacíos; con error, texto neutro', () => {
  const { bandaEstudiante } = piezas();
  const entregada = { id: 'e1', title: 'TP 1', classroom: room('a'), activityType: 'ASSIGNMENT', attemptNumber: 1, submittedAt: NOW, target: pendiente('1').target };
  const dia = bandaEstudiante(inicio({ submitted: ready([entregada]) }), 'Valentina');
  assert.deepEqual(dia.texto, { fuerte: 'Estás al día:', resto: ' entregaste todo lo que tenías abierto. Buen momento para repasar a tu ritmo.' });
  assert.equal(dia.foxy, 'exito');
  assert.deepEqual(dia.acciones.map(accion => [accion.id, accion.primaria]), [['mi-estudio', true]]);
  assert.equal(bandaEstudiante(inicio({ feedback: ready([devolucion('1')]) }), 'Valentina').texto.fuerte, 'Estás al día:', 'una devolución también prueba que entregó');
  for (const extra of [{}, { submitted: caida, feedback: caida }]) {
    const sinEntregas = bandaEstudiante(inicio(extra), 'Valentina');
    assert.deepEqual(sinEntregas.texto, { resto: 'Por ahora no tenés actividades para entregar. Buen momento para repasar a tu ritmo.' }, 'sin entregas no dice que entregó todo');
    assert.deepEqual(sinEntregas.acciones.map(accion => accion.id), ['mi-estudio']);
  }
  for (const pending of [caida, ready([], { totalItems: null })]) {
    const neutra = bandaEstudiante(inicio({ pending }), 'Valentina');
    assert.equal(neutra.texto.fuerte, undefined);
    assert.doesNotMatch(neutra.texto.resto, /al día|0 actividades/);
    assert.equal(neutra.acciones.some(accion => accion.id === 'seguir'), false);
  }
});

test('banda: primera vez con código, invitaciones y sólo aulas archivadas', () => {
  const { bandaEstudiante } = piezas();
  const sinAulas = { participation: 'none', memberships: { study: 0, teach: 0, archived: 0 } };
  const nueva = bandaEstudiante(inicio({ pending: nada, study: ready([]) }, sinAulas), 'Valentina');
  assert.equal(nueva.titulo, 'Te damos la bienvenida, Valentina');
  assert.equal(nueva.foxy, 'warm');
  assert.deepEqual(nueva.acciones.map(accion => [accion.id, accion.label, accion.primaria]),
    [['unirse', 'Ingresar con un código', true], ['crear-carpeta', 'Crear una carpeta de estudio', false]]);
  assert.equal(nueva.acciones[1].href, '/carpetas-de-estudio?crear=1');
  assert.equal(nueva.pasos.length, 3);
  const invitada = bandaEstudiante(inicio({ pending: nada }, { ...sinAulas, setup: { drafts: 0, invitations: 1 } }), 'Valentina');
  assert.deepEqual(invitada.acciones.map(accion => [accion.id, accion.label]), [['invitaciones', 'Ver invitaciones'], ['unirse', 'Ingresar con un código']]);
  const conCarpeta = bandaEstudiante(inicio({ pending: nada, study: ready([carpeta()]) }, sinAulas), 'Valentina');
  assert.equal(conCarpeta.titulo, 'Hola, Valentina', 'con una carpeta propia ya no es la primera vez');
  assert.equal(conCarpeta.pasos, undefined);
  const archivo = bandaEstudiante(inicio({ pending: nada }, { participation: 'none', memberships: { study: 0, teach: 0, archived: 2 } }), 'Valentina');
  assert.equal(archivo.titulo, 'Hola, Valentina');
  assert.deepEqual(archivo.acciones.map(accion => accion.id), ['mis-aulas', 'unirse']);
});

test('banda dibujada: la escena del estudiante y las acciones con destino propio son enlaces', () => {
  const { bandaEstudiante, InicioBanda } = piezas();
  const elegidas = [];
  const vista = InicioBanda({ banda: bandaEstudiante(inicio({ pending: ready([pendiente('1')]) }), 'Valentina'), generadoEn: NOW, onAccion: accion => elegidas.push(accion.id) });
  const salida = html(vista);
  assert.match(salida, /background-image:url\(&#x27;\/rediseno\/inicio-estudiante-1200\.webp&#x27;\)/);
  assert.match(salida, /<a class="fmr-btn fmr-btn-gr" href="\/carpetas-de-estudio">/);
  assert.match(salida, /<img class="fmr-inicio-foxy" src="\/rediseno\/foxy-libros\.webp"/);
  for (const boton of descendants(vista, node => node.type === 'button')) boton.props.onClick();
  assert.deepEqual(elegidas, ['seguir']);
  const { rediseñoEscenas } = loadTsModule('apps/shared-ui/rediseno/index.ts');
  assert.deepEqual(fs.readFileSync(`apps/web/public${rediseñoEscenas.inicioEstudiante.src}`), fs.readFileSync('design/foxmind-rediseno/assets/img/inicio-estudiante-1200.webp'));
});

test('«Lo que tenés abierto»: fecha de cierre, estado, progreso del cuestionario y botón, sin cantidad de archivos', () => {
  const { LoQueTenesAbierto } = piezas();
  const abiertos = [], listas = [];
  const items = [pendiente('1'), pendiente('2', { attemptId: 'int-2' }), pendiente('3', { activityType: 'QUESTIONNAIRE', attemptId: 'int-3', questionProgress: { answered: 3, total: 8 } }),
    pendiente('4', { activityType: 'QUESTIONNAIRE', questionProgress: { answered: 0, total: 6 } }), pendiente('5', { reception: 'closed' }),
    pendiente('6', { late: true }), pendiente('7', { state: 'resubmission', attemptId: 'int-7' }), pendiente('8', { deadlineAt: null })];
  const vista = LoQueTenesAbierto({ data: inicio({ pending: ready(items) }), onAction: target => abiertos.push(target), onList: () => listas.push(true) });
  const salida = html(vista);
  assert.match(salida, /<h2 id="inicio-abierto-titulo">Lo que tenés abierto<\/h2>/);
  assert.match(salida, /Ordenado por fecha de cierre/);
  assert.equal((salida.match(/class="fmr-inicio-pend /g) ?? []).length, 8);
  assert.match(salida, /class="fmr-inicio-pend fmr-inicio-pend-cerca"/, 'la primera se destaca');
  assert.match(salida, /Todavía no subiste tu archivo/);
  assert.match(salida, /Borrador guardado, falta entregar/);
  assert.doesNotMatch(salida, /archivos? cargados?/, 'no se muestra la cantidad de archivos del borrador');
  assert.match(salida, /role="progressbar" aria-label="Preguntas respondidas de TP 3" aria-valuenow="3" aria-valuemin="0" aria-valuemax="8"/);
  assert.match(salida, /3 de 8 respondidas/);
  assert.match(salida, /6 preguntas · todavía no empezaste/);
  assert.match(salida, /data-estado="cerrado"[^>]*>(?:<svg.*?<\/svg>)?Plazo cerrado/);
  assert.match(salida, /Vencida · se recibe fuera de plazo/);
  assert.match(salida, /data-estado="reentrega"[^>]*>(?:<svg.*?<\/svg>)?Reentrega habilitada/);
  assert.match(salida, /Sin fecha de cierre/);
  const etiqueta = node => String(Array.isArray(node.props.children) ? node.props.children.at(-1) : node.props.children);
  const botones = descendants(vista, node => node.type === 'button' && /^(Empezar|Continuar|Consultar)$/.test(etiqueta(node)));
  assert.deepEqual(botones.map(etiqueta), ['Empezar', 'Continuar', 'Continuar', 'Empezar', 'Consultar', 'Empezar', 'Continuar', 'Empezar']);
  botones[0].props.onClick(); botones[4].props.onClick();
  assert.deepEqual(abiertos, [{ ...pendiente('1').target, mode: 'respond' }, pendiente('5').target]);
  descendants(vista, node => node.type === 'button' && node.props.children === 'Ver actividades del aula')[0].props.onClick();
  assert.equal(listas.length, 1);
});

test('«Lo que tenés abierto»: vacío al día, vacío sin actividades y error con reintento', () => {
  const { LoQueTenesAbierto } = piezas();
  const reintentos = [];
  const props = { onAction() {}, onList() {}, onRetry: () => reintentos.push('pending') };
  assert.match(html(LoQueTenesAbierto({ data: inicio(), ...props })), /No te queda nada por entregar/);
  assert.match(html(LoQueTenesAbierto({ data: inicio({}, { participation: 'none', memberships: { study: 0, teach: 0, archived: 0 } }), ...props })), /Todavía no hay actividades/);
  const fallo = LoQueTenesAbierto({ data: inicio({ pending: caida }), ...props });
  const error = descendants(fallo, node => node.type?.name === 'EstadoError')[0];
  assert.equal(error.props.titulo, 'No pudimos cargar tus actividades.');
  assert.doesNotMatch(html(fallo), /No te queda nada/);
  error.props.onReintentar();
  assert.deepEqual(reintentos, ['pending']);
});

test('«Devoluciones nuevas»: nota, aula y devolución escrita; no aparece vacía', () => {
  const { DevolucionesNuevas } = piezas();
  const abiertas = [];
  const vista = DevolucionesNuevas({ data: inicio({ feedback: ready([devolucion('1', { overallFeedback: 'Muy bien.' }), devolucion('2', { finalGrade: '10', activityType: 'ASSIGNMENT' })]) }),
    onAction: target => abiertas.push(target), onRetry() {} });
  const salida = html(vista);
  assert.match(salida, /<h2 id="inicio-devoluciones-titulo">Devoluciones nuevas<\/h2>/);
  assert.match(salida, /Lo que tu docente ya te corrigió/);
  assert.match(salida, /<span class="fmr-inicio-nota"><span class="fmr-solo-lector">Nota <\/span>8,5<\/span>/);
  assert.match(salida, /Cuestionario · Matemática a · con devolución escrita/);
  assert.match(salida, /Trabajo práctico · Matemática a<\/small>/);
  descendants(vista, node => node.type === 'button')[0].props.onClick();
  assert.deepEqual(abiertas, [devolucion('1').target]);
  assert.equal(DevolucionesNuevas({ data: inicio(), onAction() {}, onRetry() {} }), null);
  assert.equal(DevolucionesNuevas({ data: inicio({ feedback: nada }), onAction() {}, onRetry() {} }), null);
  const fallo = DevolucionesNuevas({ data: inicio({ feedback: caida }), onAction() {}, onRetry() {} });
  assert.equal(descendants(fallo, node => node.type?.name === 'EstadoError')[0].props.titulo, 'No pudimos cargar tus devoluciones.');
});

test('«Seguí donde dejaste»: preguntas practicadas sin aciertos, tema sugerido y vacío', () => {
  const { SeguiDondeDejaste } = piezas();
  const abiertas = [];
  const vista = SeguiDondeDejaste({ data: inicio({ study: ready([carpeta()]) }), onAction: target => abiertas.push(target), onRetry() {} });
  const salida = html(vista);
  assert.match(salida, /<h2 id="inicio-estudio-titulo">Seguí donde dejaste<\/h2>/);
  assert.match(salida, /Tu estudio en «Ecuaciones»/);
  assert.match(salida, /<a class="fmr-enlace" href="\/carpetas-de-estudio">Mi estudio<\/a>/);
  assert.match(salida, /Practicaste 5 preguntas el 4 de diciembre\./);
  assert.match(salida, /Foxy te sugiere repasar «Denominadores»\./);
  assert.doesNotMatch(salida, /acert|correct|puntaje|nota/i, 'nunca como nota (D2)');
  descendants(vista, node => node.type === 'button')[0].props.onClick();
  assert.deepEqual(abiertas, [carpeta().target]);
  const sinPractica = html(SeguiDondeDejaste({ data: inicio({ study: ready([carpeta({ lastPractice: null, suggestedTopic: null })]) }), onAction() {}, onRetry() {} }));
  assert.match(sinPractica, /Todavía no practicaste en esta carpeta\./);
  assert.match(sinPractica, />Abrir la carpeta</);
  const vacia = html(SeguiDondeDejaste({ data: inicio(), onAction() {}, onRetry() {} }));
  assert.match(vacia, /Todavía no tenés carpetas de estudio/);
  assert.match(vacia, /href="\/carpetas-de-estudio\?crear=1"/);
  assert.equal(SeguiDondeDejaste({ data: inicio({ study: nada }), onAction() {}, onRetry() {} }), null);
  const fallo = SeguiDondeDejaste({ data: inicio({ study: caida }), onAction() {}, onRetry() {} });
  assert.equal(descendants(fallo, node => node.type?.name === 'EstadoError')[0].props.titulo, 'No pudimos cargar tu estudio.');
});

// ---- Parte 4d.2: el Inicio del estudiante armado (carga, error global, piezas y acciones de la banda) ----
async function armado(props, lectura) {
  const previo = globalThis.window;
  globalThis.window = new EventTarget();
  const { InicioEstudiante } = piezas();
  const llamadas = [];
  const homeClient = { read: async () => { llamadas.push('read'); return lectura(llamadas.length); }, page: async () => { throw new Error('sin páginas'); } };
  const v = hookView(InicioEstudiante, { displayName: 'Valentina Rodríguez', subjectId: 'alumna', homeClient,
    onAction() {}, onJoin() {}, onClassrooms() {}, onAgenda() {}, onOpenActivities() {}, ...props });
  await v.flush();
  return { v, llamadas, cerrar() { v.close(); globalThis.window = previo; } };
}
const nombres = (tree, nombre) => descendants(tree, nodo => nodo.type?.name === nombre);

test('Inicio del estudiante armado: carga con saludo y error global con reintento, sin el tema anterior', async () => {
  let soltar;
  const espera = await armado({}, () => new Promise(resolve => { soltar = resolve; }));
  try {
    const salida = html(espera.v.tree);
    assert.match(salida, /<section class="fmr-inicio" aria-label="Inicio" aria-busy="true">/);
    assert.match(salida, /<h1[^>]*>Hola, Valentina<\/h1>/);
    assert.equal(nombres(espera.v.tree, 'EstadoCarga').length, 1);
    assert.doesNotMatch(salida, /fm-home|parity-home|fm3d/);
  } finally { soltar?.(inicio()); espera.cerrar(); }

  const fallo = await armado({}, vez => { if (vez === 1) throw Object.assign(new Error('caída'), { code: 'SERVICE_UNAVAILABLE' }); return inicio(); });
  try {
    const error = nombres(fallo.v.tree, 'EstadoError')[0];
    assert.equal(error?.props.titulo, 'No pudimos cargar tu inicio.');
    assert.equal(nombres(fallo.v.tree, 'InicioBanda').length, 0, 'un error nunca se muestra como «al día»');
    error.props.onReintentar();
    await fallo.v.flush();
    assert.deepEqual(fallo.llamadas, ['read', 'read']);
    assert.equal(nombres(fallo.v.tree, 'InicioBanda').length, 1);
  } finally { fallo.cerrar(); }
});

test('Inicio del estudiante armado: piezas, mini agenda y aulas compartidas, y acciones de la banda', async () => {
  const abiertos = [], hechos = [];
  const a = room('a'), datos = inicio({ pending: ready([pendiente('1')]), feedback: ready([devolucion('1')]), study: ready([carpeta()]),
    classrooms: ready([{ id: 'a', title: 'Aula a', classroom: a, target: { kind: 'classroom', classroomId: 'a', section: 'plan' } }]) });
  const { v, cerrar } = await armado({ onAction: target => abiertos.push(target), onJoin: () => hechos.push('unirse'), onClassrooms: () => hechos.push('mis-aulas'),
    onOpenActivities: id => hechos.push(`actividades:${id}`) }, () => datos);
  try {
    for (const pieza of ['InicioBanda', 'LoQueTenesAbierto', 'DevolucionesNuevas', 'SeguiDondeDejaste', 'InicioHoy', 'TusAulas'])
      assert.equal(nombres(v.tree, pieza).length, 1, pieza);
    assert.equal(nombres(v.tree, 'PorAcompanar').length, 0);
    const banda = nombres(v.tree, 'InicioBanda')[0];
    assert.deepEqual(banda.props.banda.acciones.map(accion => accion.id), ['seguir', 'mi-estudio']);
    banda.props.onAccion(banda.props.banda.acciones[0]);
    assert.deepEqual(abiertos, [{ ...pendiente('1').target, mode: 'respond' }], '«Seguir» abre la actividad para responder');
    banda.props.onAccion({ id: 'unirse' });
    banda.props.onAccion({ id: 'invitaciones' });
    banda.props.onAccion({ id: 'mis-aulas' });
    nombres(v.tree, 'LoQueTenesAbierto')[0].props.onList();
    assert.deepEqual(hechos, ['unirse', 'mis-aulas', 'mis-aulas', 'actividades:a'], '«Ver actividades del aula» abre las del aula del estudiante');
  } finally { cerrar(); }
});

test('Inicio del estudiante armado: sin aulas activas sólo banda; con carpetas, también «Seguí donde dejaste»', async () => {
  const hechos = [];
  const vacio = await armado({ onClassrooms: () => hechos.push('mis-aulas') }, () => inicio({ study: ready([]) }, { participation: 'none', memberships: { study: 0, teach: 0, archived: 0 } }));
  try {
    assert.equal(nombres(vacio.v.tree, 'InicioBanda').length, 1);
    for (const pieza of ['LoQueTenesAbierto', 'InicioHoy', 'TusAulas', 'SeguiDondeDejaste']) assert.equal(nombres(vacio.v.tree, pieza).length, 0, pieza);
  } finally { vacio.cerrar(); }
  const conCarpeta = await armado({}, () => inicio({ study: ready([carpeta()]) }, { participation: 'none', memberships: { study: 0, teach: 0, archived: 0 } }));
  try {
    assert.equal(nombres(conCarpeta.v.tree, 'SeguiDondeDejaste').length, 1);
    assert.equal(nombres(conCarpeta.v.tree, 'LoQueTenesAbierto').length, 0);
  } finally { conCarpeta.cerrar(); }
  const sinAula = await armado({ onClassrooms: () => hechos.push('mis-aulas') }, () => inicio({ pending: ready([pendiente('1')]) }));
  try {
    nombres(sinAula.v.tree, 'LoQueTenesAbierto')[0].props.onList();
    assert.deepEqual(hechos, ['mis-aulas'], 'sin un aula activa de estudiante, «Ver actividades del aula» va a Mis aulas');
  } finally { sinAula.cerrar(); }
});

// ---- Parte 4d.3a: reglas del Inicio anterior que pasan a las piezas nuevas antes de retirarlo ----
test('banda del estudiante: ningún escenario ofrece acciones de docente', () => {
  const { bandaEstudiante } = piezas();
  const docentes = new Set(['corregir', 'crear-actividad', 'crear-aula', 'foxy']);
  const sinAulas = { participation: 'none', memberships: { study: 0, teach: 0, archived: 0 } };
  const escenarios = [
    inicio({ pending: ready([pendiente('1')]) }), inicio({ pending: ready([pendiente('1', { reception: 'closed' })]) }), inicio(), inicio({ pending: caida }),
    inicio({}, sinAulas), inicio({}, { ...sinAulas, setup: { drafts: 0, invitations: 2 } }),
    inicio({}, { ...sinAulas, memberships: { study: 0, teach: 0, archived: 1 } }), inicio({ study: ready([carpeta()]) }, sinAulas),
  ];
  for (const datos of escenarios) for (const accion of bandaEstudiante(datos, 'Valentina').acciones) assert.ok(!docentes.has(accion.id), accion.id);
});

test('Inicio del estudiante armado: «Ver actividades del aula» no abre un aula archivada ni una de docente', async () => {
  const hechos = [];
  const aula = (id, extra) => ({ id, title: id, classroom: room(id, extra), target: { kind: 'classroom', classroomId: id, section: 'plan' } });
  const datos = inicio({ pending: ready([pendiente('1')]), classrooms: ready([aula('x', { archived: true }), aula('d', { role: 'teacher' })]) });
  const { v, cerrar } = await armado({ onClassrooms: () => hechos.push('mis-aulas'), onOpenActivities: id => hechos.push(`actividades:${id}`) }, () => datos);
  try {
    nombres(v.tree, 'LoQueTenesAbierto')[0].props.onList();
    assert.deepEqual(hechos, ['mis-aulas']);
  } finally { cerrar(); }
});

test('Inicio del estudiante armado: si un reintento responde que la cuenta no puede ver el módulo, se borra todo y queda el error global', async () => {
  const { InicioEstudiante } = piezas();
  const previo = globalThis.window;
  globalThis.window = new EventTarget();
  const homeClient = { read: async () => inicio({ pending: caida, feedback: ready([devolucion('1')]) }),
    page: async () => { throw Object.assign(new Error('Sin permiso'), { code: 'FORBIDDEN' }); } };
  const v = hookView(InicioEstudiante, { displayName: 'Valentina', subjectId: 'alumna', homeClient, onAction() {}, onJoin() {}, onClassrooms() {}, onAgenda() {}, onOpenActivities() {} });
  try {
    await v.flush();
    nombres(v.tree, 'LoQueTenesAbierto')[0].props.onRetry();
    await v.flush();
    assert.equal(nombres(v.tree, 'EstadoError')[0]?.props.titulo, 'No pudimos cargar tu inicio.');
    for (const pieza of ['InicioBanda', 'DevolucionesNuevas', 'LoQueTenesAbierto']) assert.equal(nombres(v.tree, pieza).length, 0, pieza);
  } finally { v.close(); globalThis.window = previo; }
});

test('Inicio del estudiante armado: una respuesta de Inicio de otra cuenta se rechaza y no dibuja banda ni módulos', async () => {
  const { InicioEstudiante } = piezas();
  const previo = globalThis.window;
  globalThis.window = new EventTarget();
  const homeClient = { read: async () => inicio({ feedback: ready([devolucion('1')]) }, { subjectId: 'otra-cuenta' }) };
  const v = hookView(InicioEstudiante, { displayName: 'Valentina', subjectId: 'alumna', homeClient, onAction() {}, onJoin() {}, onClassrooms() {}, onAgenda() {}, onOpenActivities() {} });
  try {
    await v.flush();
    assert.equal(nombres(v.tree, 'EstadoError')[0]?.props.titulo, 'No pudimos cargar tu inicio.');
    for (const pieza of ['InicioBanda', 'DevolucionesNuevas', 'LoQueTenesAbierto', 'TusAulas']) assert.equal(nombres(v.tree, pieza).length, 0, pieza);
  } finally { v.close(); globalThis.window = previo; }
});
