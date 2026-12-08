// Corte 4, parte 4c.1: piezas del Inicio docente con el rediseño (banda, «Por acompañar» y «Tus aulas»).
// Sin red ni proveedores: el contrato de Inicio es sintético. Las piezas todavía no se montan en /inicio (4c.3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

const piezas = () => loadTsModule('apps/web/src/features/home/inicio/index.ts');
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
  assert.deepEqual(pestanas.props.tabs.map(tab => tab.label), ['Entregas 3', 'Consultas —']);
  const salida = html(vista);
  assert.match(salida, /<h2 id="[^"]+">Por acompañar<\/h2>/);
  assert.equal((salida.match(/class="fmr-inicio-grupo"/g) ?? []).length, 2, 'una tarjeta por actividad');
  assert.match(salida, /Devolución guardada · privada/);
  assert.doesNotMatch(salida, /aria-label="Orden|Más antiguas|Más recientes/, 'Inicio no agrega un control de orden');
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
  assert.match(salida, /href="\/mis-aulas\?aula=a&amp;section=plan"/);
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
