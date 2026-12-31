// Corte 4, parte 4c.1: piezas del Inicio docente con el rediseño (banda, «Por acompañar» y «Tus aulas»).
// Sin red ni proveedores: el contrato de Inicio es sintético. Las piezas todavía no se montan en /inicio (4c.3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { deferred, descendants, hookView } from './agenda-ui-helpers.test.mjs';

const piezas = () => loadTsModule('apps/web/src/features/home/inicio/index.ts');
const semaforo = () => loadTsModule('apps/web/src/features/teacher-support/SemaforoDocente.tsx');
const html = element => renderToStaticMarkup(element);
const NOW = '2026-12-05T13:30:00.000Z', ZONA = 'America/Argentina/Buenos_Aires';
const room = (id, division = '3.° A', extra = {}) => ({ id, name: `Matemática ${id}`, division, subject: 'Matemática', role: 'teacher', coverKey: 'math', archived: false, timeZone: ZONA, ...extra });
const ready = (items, extra = {}) => ({ status: 'ready', items, totalItems: items.length, nextCursor: null, ...extra });
const caida = { status: 'error', code: 'SERVICE_UNAVAILABLE', retryable: true };
const entrega = (id, aula, extra = {}) => ({ id, title: `TP ${id}`, classroom: aula, activityType: 'ASSIGNMENT', needsReview: 1, readyToPublish: 0,
  oldestSubmittedAt: '2026-12-02T14:00:00.000Z', studentName: `Estudiante ${id}`, attemptNumber: 1,
  target: { kind: 'submissions', classroomId: aula.id, activityId: `act-${id}`, attemptId: `int-${id}`, filter: 'unpublished' }, ...extra });
function inicio(modules = {}, extra = {}) {
  return { version: 1, subjectId: 'docente', generatedAt: NOW, timeZone: ZONA, participation: 'teach',
    memberships: { study: 0, teach: 2, archived: 0 }, setup: { drafts: 0, invitations: 0 },
    modules: { pending: { status: 'not-applicable' }, drafts: { status: 'not-applicable' }, submitted: { status: 'not-applicable' },
      review: ready([]), feedback: { status: 'not-applicable' }, agenda: ready([]), queries: ready([]), materials: ready([]),
      classrooms: ready([]), study: { status: 'not-applicable' }, ...modules }, ...extra };
}
const fecha = instante => new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, day: 'numeric', month: 'long' }).format(new Date(instante));

test('banda: cuenta las entregas que esperan, dice el grupo sólo si es uno y nombra la más antigua', () => {
  const { bandaDocente } = piezas();
  const a = room('a'), b = room('b', '4.° B');
  const una = bandaDocente(inicio({ review: ready([entrega('1', a, { oldestSubmittedAt: '2026-12-03T10:00:00.000Z' }), entrega('2', a)], { totals: { attempts: 5, needsReview: 5, readyToPublish: 0 } }) }), 'Ana María Pérez');
  assert.equal(una.titulo, 'Hola, Ana');
  assert.equal(una.sobre, loadTsModule('apps/web/src/features/home/model/home-presentation.ts').homeGreetingDate(NOW, ZONA));
  assert.deepEqual(una.texto, { fuerte: '5 entregas de 3.° A', resto: ` esperan tu devolución; la más antigua llegó el ${fecha('2026-12-02T14:00:00.000Z')}.` });
  assert.deepEqual(una.acciones.map(accion => [accion.id, accion.label, accion.primaria]),
    [['corregir', 'Corregir entregas', true], ['crear-actividad', 'Crear actividad', false], ['foxy', 'Preparar con Foxy', false]]);
  assert.deepEqual(una.acciones[0].target, entrega('1', a).target, 'abre la primera entrega de la lista');
  assert.equal(una.foxy, 'sillon');

  const dos = bandaDocente(inicio({ review: ready([entrega('1', a), entrega('2', b)]) }), 'Ana');
  assert.equal(dos.texto.fuerte, '2 entregas', 'con varios grupos no nombra uno');
  const pagina = bandaDocente(inicio({ review: ready([entrega('1', a)], { totalItems: 4, nextCursor: 'c1' }) }), 'Ana');
  assert.equal(pagina.texto.fuerte, '4 entregas', 'si hay más páginas no sabe si son todas del mismo grupo');
  const sola = bandaDocente(inicio({ review: ready([entrega('1', a)]) }), 'Ana');
  assert.match(sola.texto.fuerte + sola.texto.resto, /^1 entrega de 3\.° A espera tu devolución/);
});

test('banda: «Estás al día» sólo con Entregas listo y vacío; con error o sin total, texto neutro y sin corregir', () => {
  const { bandaDocente } = piezas();
  const dia = bandaDocente(inicio(), 'Ana');
  assert.deepEqual(dia.texto, { fuerte: 'Estás al día:', resto: ' no hay entregas esperando tu devolución.' });
  assert.deepEqual(dia.acciones.map(accion => [accion.id, accion.primaria]), [['crear-actividad', true], ['foxy', false]]);
  assert.equal(dia.foxy, 'exito');
  for (const review of [caida, ready([], { totalItems: null })]) {
    const neutra = bandaDocente(inicio({ review }), 'Ana');
    assert.equal(neutra.texto.fuerte, undefined);
    assert.doesNotMatch(neutra.texto.resto, /al día|0 entregas/);
    assert.equal(neutra.acciones.some(accion => accion.id === 'corregir'), false);
  }
});

test('banda: suma la clase de hoy de la agenda, nunca la de otro día', () => {
  const { bandaDocente } = piezas();
  const evento = (id, startAt, category = 'CLASS') => ({ id, title: 'Clase con 3.° A', target: { kind: 'private-event', eventId: id, occurrenceId: id, date: startAt.slice(0, 10) },
    source: 'PRIVATE_EVENT', startAt, date: startAt.slice(0, 10), timeZone: ZONA, allDay: false, classroom: null, category });
  const hoy = bandaDocente(inicio({ agenda: ready([evento('r', '2026-12-05T17:00:00.000Z', 'EVALUATION'), evento('c', '2026-12-05T18:00:00.000Z')]) }), 'Ana');
  assert.equal(hoy.texto.resto, ' no hay entregas esperando tu devolución. Hoy tenés «Clase con 3.° A» a las 15:00.');
  const manana = bandaDocente(inicio({ agenda: ready([evento('m', '2026-12-06T12:00:00.000Z')]) }), 'Ana');
  assert.doesNotMatch(manana.texto.resto, /Hoy tenés/);
});

test('banda: primera vez, sólo aulas archivadas y docente sin aulas propias', () => {
  const { bandaDocente } = piezas();
  const nueva = bandaDocente(inicio({}, { participation: 'none', memberships: { study: 0, teach: 0, archived: 0 } }), 'Ana');
  assert.equal(nueva.titulo, 'Te damos la bienvenida, Ana');
  assert.deepEqual(nueva.acciones.map(accion => [accion.id, accion.label, accion.primaria]), [['crear-aula', 'Crear mi primera aula', true], ['foxy', 'Conocer a Foxy', false]]);
  assert.equal(nueva.pasos.length, 3);
  const archivo = bandaDocente(inicio({}, { participation: 'none', memberships: { study: 0, teach: 0, archived: 2 } }), 'Ana');
  assert.equal(archivo.titulo, 'Hola, Ana');
  assert.deepEqual(archivo.acciones.map(accion => accion.id), ['mis-aulas', 'crear-aula']);
  assert.equal(archivo.pasos, undefined);
  const sinPropias = bandaDocente(inicio({}, { participation: 'study', memberships: { study: 1, teach: 0, archived: 0 } }), 'Ana');
  assert.deepEqual(sinPropias.acciones.map(accion => [accion.id, accion.label]), [['crear-aula', 'Crear aula'], ['foxy', 'Preparar con Foxy']]);
});

test('banda dibujada: fecha, saludo, texto con la parte fuerte, acciones y Foxy decorativo', () => {
  const { bandaDocente, InicioBanda } = piezas();
  const datos = inicio({ review: ready([entrega('1', room('a'))]) });
  const banda = bandaDocente(datos, 'Ana');
  const elegidas = [];
  const vista = InicioBanda({ banda, generadoEn: NOW, onAccion: accion => elegidas.push(accion.id) });
  const salida = html(vista);
  assert.match(salida, /<section class="fmr-inicio-banda"[^>]*aria-labelledby="[^"]+"/);
  assert.match(salida, new RegExp(`<time dateTime="${NOW}">${banda.sobre}</time>`));
  assert.match(salida, /<h1 id="[^"]+">Hola, Ana<\/h1>/);
  assert.match(salida, /<strong>1 entrega de 3\.° A<\/strong> espera tu devolución/);
  assert.match(salida, /<a class="fmr-btn fmr-btn-gr" href="\/foxy-ai">/);
  assert.match(salida, /<img class="fmr-inicio-foxy" src="\/rediseno\/foxy-sillon\.webp"[^>]*alt=""/);
  for (const boton of descendants(vista, node => node.type === 'button')) boton.props.onClick();
  assert.deepEqual(elegidas, ['corregir', 'crear-actividad']);
  const nueva = html(InicioBanda({ banda: bandaDocente(inicio({}, { participation: 'none', memberships: { study: 0, teach: 0, archived: 0 } }), 'Ana'), generadoEn: NOW, onAccion() {} }));
  assert.match(nueva, /<h2[^>]*>Cómo sigue<\/h2><ol class="fmr-inicio-pasos">/);
});

test('por acompañar: pestañas con contador o «—», entregas agrupadas por actividad que abren el intento', () => {
  const { PorAcompanar } = piezas();
  const a = room('a');
  const datos = inicio({ review: ready([entrega('1', a), entrega('2', a, { target: { ...entrega('1', a).target, attemptId: 'int-2' }, readyToPublish: 1, needsReview: 0 }), entrega('3', room('b'))], { totalItems: 3 }), queries: caida });
  const abiertos = [];
  const vista = PorAcompanar({ data: datos, tab: 'review', onTab() {}, onAction: target => abiertos.push(target), onRetry() {} });
  const pestanas = descendants(vista, node => node.type?.name === 'Pestanas')[0];
  assert.deepEqual(pestanas.props.tabs.map(tab => renderToStaticMarkup(tab.label).replace(/<[^>]+>/g, '')), ['Entregas 3', 'Consultas —']);
  const salida = html(vista);
  assert.match(salida, /<h2 id="[^"]+">Por acompañar<\/h2>/);
  assert.equal((salida.match(/class="fmr-inicio-grupo"/g) ?? []).length, 2, 'una tarjeta por actividad');
  assert.match(salida, /Devolución guardada · privada/);
  assert.doesNotMatch(salida, /Ordenar entregas/, 'sin quien cambie el orden no hay control');
  const pedidos = [], conOrden = extra => PorAcompanar({ data: datos, tab: 'review', ordenes: { review: 'asc', queries: 'desc' }, onTab() {}, onAction() {}, onRetry() {},
    onOrden: (...pedido) => pedidos.push(pedido), ...extra });
  const control = nombres(conOrden(), 'Desplegable')[0];
  assert.deepEqual([control.props.label, control.props.value, control.props.options.map(opcion => opcion.label)], ['Ordenar entregas', 'asc', ['Más antiguas primero', 'Más recientes primero']]);
  control.props.onChange('asc'); control.props.onChange('desc');
  assert.deepEqual(pedidos, [['review', 'desc']], 'elegir el orden vigente no vuelve a pedir la lista');
  const ordenando = conOrden({ ordenando: { review: true } });
  assert.equal(ordenando.props['aria-busy'], true); assert.equal(nombres(ordenando, 'Desplegable')[0].props.disabled, true);
  assert.equal(nombres(conOrden({ data: inicio() }), 'Desplegable').length, 0, 'sin filas no hay nada que ordenar');
  const botones = descendants(vista, node => node.type === 'button' && /^Revisar /.test(node.props['aria-label'] ?? ''));
  assert.deepEqual(botones.map(boton => boton.props['aria-label']), ['Revisar Estudiante 1', 'Revisar Estudiante 2', 'Revisar Estudiante 3']);
  botones[1].props.onClick();
  assert.equal(abiertos[0].attemptId, 'int-2');
});

test('por acompañar: consultas, vacíos y reintento del módulo que falló', () => {
  const { PorAcompanar } = piezas();
  const consulta = { id: 'q1', title: '¿Entra la regla de tres?', classroom: room('a'), updatedAt: '2026-12-05T12:00:00.000Z', authorName: 'Tomás Ruiz', target: { kind: 'wall', classroomId: 'a', postId: 'p1' } };
  const abiertos = [], reintentos = [], pestanas = [];
  const consultas = PorAcompanar({ data: inicio({ queries: ready([consulta]) }), tab: 'queries', onTab: tab => pestanas.push(tab), onAction: target => abiertos.push(target), onRetry: name => reintentos.push(name) });
  const salida = html(consultas);
  assert.match(salida, /Tomás Ruiz/);
  assert.match(salida, /¿Entra la regla de tres\?/);
  descendants(consultas, node => node.type === 'button')[0].props.onClick();
  assert.deepEqual(abiertos, [consulta.target]);
  descendants(consultas, node => node.type?.name === 'Pestanas')[0].props.onChange('review');
  assert.deepEqual(pestanas, ['review']);

  assert.match(html(PorAcompanar({ data: inicio(), tab: 'review', onTab() {}, onAction() {}, onRetry() {} })), /No hay entregas esperando tu devolución/);
  assert.match(html(PorAcompanar({ data: inicio(), tab: 'queries', onTab() {}, onAction() {}, onRetry() {} })), /Nadie dejó una consulta todavía/);
  const fallo = PorAcompanar({ data: inicio({ review: caida }), tab: 'review', onTab() {}, onAction() {}, onRetry: name => reintentos.push(name) });
  assert.match(html(fallo), /role="alert"/);
  descendants(fallo, node => node.type?.name === 'EstadoError')[0].props.onReintentar();
  assert.deepEqual(reintentos, ['review']);
  assert.match(html(PorAcompanar({ data: inicio(), tab: 'review', ocupado: true, onTab() {}, onAction() {}, onRetry() {} })), /aria-busy="true"/);
});

test('tus aulas: hasta tres activas con avance del plan, «Ver todas» al catálogo, error con reintento', () => {
  const { TusAulas } = piezas();
  const fila = (id, extra = {}) => ({ id, title: id, classroom: room(id, '3.° A', extra), target: { kind: 'classroom', classroomId: id, section: 'plan' }, planProgress: { taught: 3, total: 12 } });
  const datos = inicio({ classrooms: ready([fila('a'), fila('x', { archived: true }), fila('b'), { ...fila('c'), planProgress: undefined }, fila('d')]) });
  const abiertos = [];
  let catalogo = 0;
  const vista = TusAulas({ data: datos, estudiantes: { a: 24 }, onAction: target => abiertos.push(target.classroomId), onClassrooms: () => catalogo++, onRetry() {} });
  const salida = html(vista);
  assert.equal((salida.match(/class="fmr-inicio-aula"/g) ?? []).length, 3);
  assert.doesNotMatch(salida, /Matemática x|Matemática d/);
  assert.match(salida, /3\.° A · 24 estudiantes · 3 de 12 temas dados/);
  assert.match(salida, /role="progressbar" aria-label="Avance del plan de Matemática a" aria-valuenow="25"/);
  assert.match(salida, /3\.° A · Abrir el plan del aula/);
  assert.match(salida, /href="\/aulas\/a\/plan"/);
  const enlace = descendants(vista, node => node.type === 'a')[0];
  let evitado = false;
  enlace.props.onClick({ button: 0, preventDefault: () => { evitado = true; } });
  assert.deepEqual([evitado, abiertos], [true, ['a']]);
  descendants(vista, node => node.type === 'button' && node.props.children === 'Ver todas')[0].props.onClick();
  assert.equal(catalogo, 1);
  assert.match(html(TusAulas({ data: inicio(), onAction() {}, onClassrooms() {}, onRetry() {} })), /Todavía no tenés aulas activas/);
  const reintentos = [];
  const fallo = TusAulas({ data: inicio({ classrooms: caida }), onAction() {}, onClassrooms() {}, onRetry: () => reintentos.push('classrooms') });
  descendants(fallo, node => node.type?.name === 'EstadoError')[0].props.onReintentar();
  assert.deepEqual(reintentos, ['classrooms']);
});

test('la escena de Inicio docente es la de la maqueta, sin cambios', async () => {
  const { readFileSync } = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
  assert.equal(hash('apps/web/public/rediseno/inicio-docente-1200.webp'), hash('design/foxmind-rediseno/assets/img/inicio-docente-1200.webp'));
  const { rediseñoEscenas } = loadTsModule('apps/shared-ui/rediseno/assets.ts');
  assert.equal(rediseñoEscenas.inicioDocente.src, '/rediseno/inicio-docente-1200.webp');
});

// ---- Parte 4c.2: semáforo de tres niveles y «Hoy» ----
const vista = async (Componente, props) => { const v = hookView(Componente, props); await v.flush(); return v; };
const alumno = (id, priority, extra = {}) => ({ classroomId: 'a', classroomName: 'Matemática a', timeZone: ZONA, studentId: id, firstName: `Nombre${id}`, lastName: 'Apellido',
  priority, pending: priority === 'low' ? [] : [{ activityId: 't1', title: 'TP 1', deadlineAt: '2026-11-20T12:00:00.000Z' }], ...extra });
const lista = (items, extra = {}) => ({ classrooms: [{ id: 'a', name: 'Matemática a', division: '3.° A', coverKey: 'math' }, { id: 'b', name: 'Historia b', division: '4.° B', coverKey: 'general' }],
  counts: { high: 2, medium: 3, low: 7 }, items, total: 12, page: 1, pageSize: 10, ...extra });

test('semáforo: barra y leyenda de tres niveles, sin «Sin evidencia», y «Para mirar primero» con tres', async () => {
  const { SemaforoDocente } = semaforo();
  const pedidos = [];
  const client = { list: async (room, page) => { pedidos.push([room, page]); return lista([alumno('1', 'high'), alumno('2', 'medium'), alumno('3', 'insufficient'), alumno('4', 'low'), alumno('5', 'low')]); } };
  const v = await vista(SemaforoDocente, { client });
  try {
    const salida = html(v.tree);
    assert.deepEqual(pedidos, [[null, 1]]);
    assert.match(salida, /<h2 id="inicio-semaforo-titulo">Semáforo de acompañamiento<\/h2>/);
    assert.match(salida, /role="img" aria-label="2 con prioridad alta, 3 con prioridad media, 7 con prioridad baja"/);
    assert.equal((salida.match(/class="fmr-inicio-sem-seg /g) ?? []).length, 3);
    assert.doesNotMatch(salida, /Sin evidencia|notas publicadas/, 'la regla vigente: sin evidencia se consulta en Estudiantes');
    assert.match(salida, /<b>2<\/b> Alta/);
    assert.match(salida, /12 inscripciones con prioridad/);
    const fichas = descendants(v.tree, node => node.type === 'button' && /^Ver ficha de /.test(node.props['aria-label'] ?? ''));
    assert.deepEqual(fichas.map(b => b.props['aria-label']), ['Ver ficha de Nombre1 Apellido en Matemática a', 'Ver ficha de Nombre2 Apellido en Matemática a', 'Ver ficha de Nombre4 Apellido en Matemática a']);
    assert.match(salida, /3 de 12 inscripciones/);
  } finally { v.close(); }
});

test('semáforo: el filtro de aula cambia totales y lista, «Ver ficha» abre la ficha y «Ver todos» pagina', async () => {
  const { SemaforoDocente } = semaforo();
  const pedidos = [], fichas = [];
  const client = { list: async (room, page) => { pedidos.push([room, page]); return room === 'b' ? lista([alumno('9', 'high', { classroomId: 'b', classroomName: 'Historia b' })], { counts: { high: 1, medium: 0, low: 0 }, total: 1 })
    : lista(Array.from({ length: 10 }, (_, i) => alumno(String(page * 10 + i), 'medium')), { page }); } };
  const v = await vista(SemaforoDocente, { client, renderFicha: (alumnoElegido, cerrar) => { fichas.push([alumnoElegido.studentId, alumnoElegido.division]); return h('i', { id: 'ficha', onClick: cerrar }); } });
  try {
    const desplegable = descendants(v.tree, node => node.type?.name === 'Desplegable')[0];
    assert.equal(desplegable.props.label, 'Filtrar por aula');
    assert.deepEqual(desplegable.props.options.map(o => [o.value, o.label, o.sub]), [['', 'Todas mis aulas', '2 aulas activas'], ['a', 'Matemática a', '3.° A'], ['b', 'Historia b', '4.° B']]);
    descendants(v.tree, node => node.props?.['aria-controls'] && /Ver todos/.test(String(node.props.children)))[0].props.onClick();
    await v.flush();
    descendants(v.tree, node => node.type === 'button' && node.props.children === 'Cargar más')[0].props.onClick();
    await v.flush();
    assert.deepEqual(pedidos, [[null, 1], [null, 2]]);
    assert.equal(descendants(v.tree, node => /^Ver ficha de /.test(node.props?.['aria-label'] ?? '')).length, 20, 'la segunda página se suma a la primera');
    desplegable.props.onChange('b');
    await v.flush();
    assert.deepEqual(pedidos.at(-1), ['b', 1], 'cambiar de aula vuelve a la primera página');
    const salida = html(v.tree);
    assert.match(salida, /aria-label="1 con prioridad alta, 0 con prioridad media, 0 con prioridad baja"/);
    assert.equal((salida.match(/class="fmr-inicio-sem-seg /g) ?? []).length, 1, 'un nivel sin estudiantes no dibuja segmento');
    descendants(v.tree, node => /^Ver ficha de /.test(node.props?.['aria-label'] ?? ''))[0].props.onClick();
    await v.flush();
    assert.deepEqual(fichas.at(-1), ['9', '4.° B']);
    descendants(v.tree, node => node.props?.id === 'ficha')[0].props.onClick();
    await v.flush();
    assert.equal(descendants(v.tree, node => node.props?.id === 'ficha').length, 0, 'cerrar la ficha la retira');
  } finally { v.close(); }
});

test('semáforo: carga, vacío, error con reintento y acceso retirado', async () => {
  const { SemaforoDocente } = semaforo();
  let pendiente;
  const cargando = await vista(SemaforoDocente, { client: { list: () => new Promise(resolve => { pendiente = resolve; }) } });
  assert.match(html(cargando.tree), /role="status"[\s\S]*Cargando el seguimiento/);
  pendiente(lista([], { counts: { high: 0, medium: 0, low: 0 }, total: 0 }));
  await cargando.flush();
  assert.match(html(cargando.tree), /Todavía no hay estudiantes con prioridad asignada para esta selección/);
  assert.doesNotMatch(html(cargando.tree), /role="img"/, 'sin estudiantes no hay barra');
  cargando.close();
  let veces = 0;
  const fallo = await vista(SemaforoDocente, { client: { list: async () => { veces++; if (veces === 1) throw Object.assign(new Error('caída'), { status: 503 }); return lista([alumno('1', 'high')]); } } });
  try {
    assert.match(html(fallo.tree), /No pudimos cargar el seguimiento/);
    descendants(fallo.tree, node => node.type?.name === 'EstadoError')[0].props.onReintentar();
    await fallo.flush();
    assert.match(html(fallo.tree), /Nombre1 Apellido/);
  } finally { fallo.close(); }
  const retirado = await vista(SemaforoDocente, { client: { list: async () => { throw Object.assign(new Error('fuera'), { status: 403 }); } } });
  try {
    const salida = html(retirado.tree);
    assert.match(salida, /Este seguimiento ya no está disponible/);
    assert.doesNotMatch(salida, /Ver ficha/);
  } finally { retirado.close(); }
});

const VIERNES = '2026-12-04T13:30:00.000Z';
const ocurrencia = (id, startAt, endAt, extra = {}) => ({ kind: 'PRIVATE_EVENT', occurrenceId: `${id}:2026-12-04`, occurrenceDate: '2026-12-04', startDate: '2026-12-04', endDateExclusive: '2026-12-05', startAt, endAt,
  event: { id, title: `Evento ${id}`, category: 'CLASS', color: 'GREEN', schedule: { kind: 'TIMED', timeZone: ZONA } }, ...extra });

test('hoy: tira de cinco días, eventos del día con horario, duración y color, y accesos a Agenda', async () => {
  const { InicioHoy } = piezas();
  const abiertos = [];
  let agenda = 0;
  const agendaClient = { list: async () => ({ items: [ocurrencia('clase', '2026-12-04T11:00:00.000Z', '2026-12-04T12:20:00.000Z'),
    ocurrencia('lunes', '2026-11-30T11:00:00.000Z', '2026-11-30T12:00:00.000Z', { occurrenceId: 'lunes:2026-11-30', startDate: '2026-11-30', endDateExclusive: '2026-12-01' })], nextCursor: null }) };
  const v = await vista(InicioHoy, { data: inicio({}, { generatedAt: VIERNES }), agendaClient, onAction: t => abiertos.push(t), onAgenda: () => agenda++, onUnauthorized() {} });
  try {
    const salida = html(v.tree);
    assert.match(salida, /<h2 id="inicio-hoy-titulo">Hoy<\/h2>/);
    assert.equal((salida.match(/href="\/agenda\?date=2026-1[12]-\d\d&amp;view=day"/g) ?? []).length, 5);
    assert.match(salida, /aria-current="date"[^>]*>[\s\S]*?<b>4<\/b>/);
    assert.equal((salida.match(/fmr-inicio-dia-punto/g) ?? []).length, 2, 'el lunes y el viernes tienen eventos');
    assert.match(salida, /<time id="hoy-0-hora">08:00<\/time>/);
    assert.match(salida, /Evento clase/);
    assert.match(salida, /Clase · 1 h 20 min · hasta las 09:20/);
    assert.match(salida, /fmr-inicio-ev-green/);
    assert.doesNotMatch(salida, /Evento lunes/, 'sólo los eventos de hoy');
    assert.match(salida, /<a class="fmr-btn fmr-btn-ch fmr-btn-ancho" href="\/agenda\?create=1">/);
    descendants(v.tree, node => node.type === 'button' && node.props['aria-label'] === 'Ver evento Evento clase')[0].props.onClick();
    descendants(v.tree, node => node.type === 'button' && node.props.children === 'Ver agenda')[0].props.onClick();
    assert.deepEqual([abiertos[0].kind, abiertos[0].eventId, agenda], ['private-event', 'clase', 1]);
  } finally { v.close(); }
});

test('hoy: los siete tipos de la agenda (12b) con su nombre y su color; un repaso es Estudio', async () => {
  const { InicioHoy } = piezas();
  const tipos = [['CLASS', 'Clase', 'blue'], ['MEETING', 'Reunión', 'purple'], ['ACTIVITY', 'Tarea', 'green'], ['EVALUATION', 'Evaluación', 'red'],
    ['STUDY', 'Estudio', 'pink'], ['REMINDER', 'Recordatorio', 'yellow'], ['OTHER', 'Otro', 'graphite']];
  const items = tipos.map(([category], i) => {
    const hora = String(11 + i).padStart(2, '0');
    const item = ocurrencia(category, `2026-12-04T${hora}:00:00.000Z`, `2026-12-04T${hora}:30:00.000Z`);
    return { ...item, event: { ...item.event, category, color: undefined } };
  });
  const repaso = ocurrencia('repaso', '2026-12-04T19:00:00.000Z', '2026-12-04T19:30:00.000Z');
  items.push({ ...repaso, event: { ...repaso.event, category: 'EVALUATION', color: undefined, reviewSession: { folderId: 'f', examId: 'x' } } });
  const v = await vista(InicioHoy, { data: inicio({}, { generatedAt: VIERNES }), agendaClient: { list: async () => ({ items, nextCursor: null }) },
    onAction() {}, onAgenda() {}, onUnauthorized() {} });
  try {
    const salida = html(v.tree);
    for (const [category, nombre, color] of tipos)
      assert.match(salida, new RegExp(`fmr-inicio-ev-${color}"[^>]*aria-label="Ver evento Evento ${category}"[\\s\\S]*?<\\/strong>[\\s\\S]*?${nombre} · 30 min`), category);
    assert.match(salida, /fmr-inicio-ev-pink"[^>]*aria-label="Ver evento Evento repaso"[\s\S]*?Estudio · 30 min/);
    assert.doesNotMatch(salida, /Actividad ·/);
  } finally { v.close(); }
  const { readFileSync } = await import('node:fs');
  const hoja = readFileSync('apps/shared-ui/rediseno/inicio.css', 'utf8');
  for (const [, , color] of tipos) assert.match(hoja, new RegExp(`\\.fmr \\.fmr-inicio-ev-${color} \\{ --fmr-ev:`), color);
});

test('hoy: los colores elegidos en «Cambiar colores» de Agenda también valen en Inicio (12c)', async () => {
  const { InicioHoy } = piezas();
  const antes = globalThis.window;
  globalThis.window = Object.assign(new EventTarget(), { localStorage: { getItem: () => '{"CLASS":"RED","DEADLINE":"GRAPHITE"}', setItem() {}, removeItem() {} } });
  const clase = ocurrencia('clase', '2026-12-04T11:00:00.000Z', '2026-12-04T12:00:00.000Z');
  const items = [{ ...clase, event: { ...clase.event, color: undefined } },
    ocurrencia('propio', '2026-12-04T13:00:00.000Z', '2026-12-04T14:00:00.000Z', { event: { ...clase.event, id: 'propio', title: 'Evento propio', color: 'RED' } })];
  const v = await vista(InicioHoy, { data: inicio({}, { generatedAt: VIERNES }), agendaClient: { list: async () => ({ items, nextCursor: null }) },
    onAction() {}, onAgenda() {}, onUnauthorized() {} });
  try {
    const salida = html(v.tree);
    assert.match(salida, /fmr-inicio-ev-red"[^>]*aria-label="Ver evento Evento clase"/, 'Clase sin color propio toma el color elegido');
    assert.match(salida, /fmr-inicio-ev-red"[^>]*aria-label="Ver evento Evento propio"/, 'el rojo también se guarda como color propio');
  } finally { v.close(); if (antes === undefined) delete globalThis.window; else globalThis.window = antes; }
});

test('hoy: día vacío, error con reintento y sesión vencida', async () => {
  const { InicioHoy } = piezas();
  const vacio = await vista(InicioHoy, { data: inicio({}, { generatedAt: VIERNES }), agendaClient: { list: async () => ({ items: [], nextCursor: null }) }, onAction() {}, onAgenda() {}, onUnauthorized() {} });
  assert.match(html(vacio.tree), /No tenés nada agendado para hoy/);
  vacio.close();
  let veces = 0, vencida = 0;
  const fallo = await vista(InicioHoy, { data: inicio({}, { generatedAt: VIERNES }), onAction() {}, onAgenda() {}, onUnauthorized: () => vencida++,
    agendaClient: { list: async () => { veces++; if (veces === 1) throw new Error('offline'); if (veces === 2) throw Object.assign(new Error('sesión'), { code: 'AUTH_REQUIRED' }); return { items: [], nextCursor: null }; } } });
  try {
    assert.match(html(fallo.tree), /role="alert"[\s\S]*No pudimos cargar tu agenda/);
    assert.doesNotMatch(html(fallo.tree), /nada agendado/, 'un error nunca se muestra como día vacío');
    descendants(fallo.tree, node => node.type?.name === 'EstadoError')[0].props.onReintentar();
    await fallo.flush();
    assert.equal(vencida, 1);
  } finally { fallo.close(); }
});

// ---- Parte 4c.3: el Inicio docente armado (carga, error global, banda y selector de aula) ----
async function armado(props, lectura) {
  const previo = globalThis.window;
  globalThis.window = new EventTarget();
  const { InicioDocente } = piezas();
  const llamadas = [];
  const homeClient = { read: async () => { llamadas.push('read'); return lectura(llamadas.length); }, page: async () => { throw new Error('sin páginas'); } };
  const v = hookView(InicioDocente, { displayName: 'Ana Pérez', subjectId: 'docente', homeClient, semaforo: h('i', { id: 'semaforo' }),
    onAction() {}, onCreate() {}, onClassrooms() {}, onAgenda() {}, ...props });
  await v.flush();
  return { v, llamadas, cerrar() { v.close(); globalThis.window = previo; } };
}
const nombres = (tree, nombre) => descendants(tree, nodo => nodo.type?.name === nombre);

test('Inicio docente armado: carga con saludo y error global con reintento, sin el tema anterior', async () => {
  let soltar;
  const espera = await armado({}, () => new Promise(resolve => { soltar = resolve; }));
  try {
    const salida = html(espera.v.tree);
    assert.match(salida, /<section class="fmr-inicio" aria-label="Inicio" aria-busy="true">/);
    assert.match(salida, /<h1[^>]*>Hola, Ana<\/h1>/);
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

test('Inicio docente armado: piezas, semáforo de la pantalla y acciones de la banda', async () => {
  const abiertos = [], hechos = [];
  const a = room('a'), datos = inicio({ review: ready([entrega('1', a)]),
    classrooms: ready([{ id: 'a', title: 'Aula a', classroom: a, target: { kind: 'classroom', classroomId: 'a', section: 'plan' } }]) });
  const { v, cerrar } = await armado({ estudiantes: { a: 28 }, onAction: target => abiertos.push(target), onCreate: () => hechos.push('crear-aula'),
    onClassrooms: () => hechos.push('mis-aulas') }, () => datos);
  try {
    for (const pieza of ['InicioBanda', 'PorAcompanar', 'InicioHoy', 'TusAulas']) assert.equal(nombres(v.tree, pieza).length, 1, pieza);
    assert.equal(descendants(v.tree, nodo => nodo.props?.id === 'semaforo').length, 1, 'el semáforo lo compone la pantalla');
    assert.deepEqual(nombres(v.tree, 'TusAulas')[0].props.estudiantes, { a: 28 });
    const banda = nombres(v.tree, 'InicioBanda')[0];
    assert.deepEqual(banda.props.banda.acciones.map(accion => accion.id), ['corregir', 'crear-actividad', 'foxy']);
    banda.props.onAccion(banda.props.banda.acciones[0]);
    assert.deepEqual(abiertos, [entrega('1', a).target], '«Corregir entregas» abre la primera entrega');

    banda.props.onAccion(banda.props.banda.acciones[1]);
    await v.flush();
    const selector = nombres(v.tree, 'HomeRoomPicker')[0];
    assert.ok(selector, '«Crear actividad» abre el selector que confirma el aula');
    assert.equal(selector.props.title, '¿En qué aula querés crear la actividad?');
    assert.equal(selector.type.name, 'HomeRoomPicker', 'el selector se arma solo, sin envoltorio del tema anterior');
    selector.props.onSelect({ classroom: a });
    await v.flush();
    assert.deepEqual(abiertos.at(-1), { kind: 'create-activity', classroomId: 'a' });
    assert.equal(nombres(v.tree, 'HomeRoomPicker').length, 0);

    banda.props.onAccion({ id: 'crear-aula' });
    banda.props.onAccion({ id: 'mis-aulas' });
    assert.deepEqual(hechos, ['crear-aula', 'mis-aulas']);
  } finally { cerrar(); }
});

// ---- Parte 4d.3a: reglas del Inicio anterior que pasan a las piezas nuevas antes de retirarlo ----
test('tus aulas: el clic con modificador o con otro botón abre el enlace del navegador, y un plan sin temas no inventa avance', () => {
  const { TusAulas } = piezas();
  const abiertos = [];
  const fila = { id: 'a', title: 'a', classroom: room('a', '3.° A'), target: { kind: 'classroom', classroomId: 'a', section: 'plan' }, planProgress: { taught: 0, total: 0 } };
  const vista = TusAulas({ data: inicio({ classrooms: ready([fila]) }), onAction: target => abiertos.push(target.classroomId), onClassrooms() {}, onRetry() {} });
  const enlace = descendants(vista, node => node.type === 'a')[0];
  for (const evento of [{ button: 0, ctrlKey: true }, { button: 0, metaKey: true }, { button: 0, shiftKey: true }, { button: 0, altKey: true }, { button: 1 }]) {
    let evitado = false;
    enlace.props.onClick({ ...evento, preventDefault: () => { evitado = true; } });
    assert.equal(evitado, false, JSON.stringify(evento));
  }
  assert.deepEqual(abiertos, [], 'el clic modificado queda en manos del navegador');
  const salida = html(vista);
  assert.doesNotMatch(salida, /role="progressbar"/, 'sin temas no hay barra de avance');
  assert.doesNotMatch(salida, /NaN|Infinity/);
});

test('semáforo: la respuesta tardía de un aula que ya se dejó no pisa la lista actual', async () => {
  const { SemaforoDocente } = semaforo();
  const lenta = deferred();
  const client = { list: async room => room === 'b' ? lenta.promise : lista([alumno('1', 'high')], { counts: { high: 1, medium: 0, low: 0 }, total: 1 }) };
  const v = await vista(SemaforoDocente, { client });
  try {
    const filtro = () => descendants(v.tree, node => node.type?.name === 'Desplegable')[0];
    filtro().props.onChange('b');
    await v.flush();
    filtro().props.onChange('');
    await v.flush();
    lenta.resolve(lista([alumno('9', 'high', { classroomId: 'b', classroomName: 'Historia b' })], { counts: { high: 1, medium: 0, low: 0 }, total: 1 }));
    await v.flush();
    const fichas = descendants(v.tree, node => /^Ver ficha de /.test(node.props?.['aria-label'] ?? '')).map(b => b.props['aria-label']);
    assert.deepEqual(fichas, ['Ver ficha de Nombre1 Apellido en Matemática a']);
  } finally { v.close(); }
});
