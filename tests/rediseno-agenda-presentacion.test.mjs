// Corte 12 · parte 12a.1: la agenda con el armazón y el calendario del rediseño, con el contrato actual.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { valorDeVariable } from './helpers/rediseno/variables.mjs';

const { AgendaRediseno } = loadTsModule('apps/web/src/features/agenda/calendar/AgendaRediseno.tsx');
const modelo = loadTsModule('apps/web/src/features/agenda/model/modelo.ts');
const { AgendaClientError } = loadTsModule('apps/web/src/features/agenda/api/api.ts');

const HOY = Date.parse('2026-12-10T12:00:00.000Z');
const fechas = { createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', revision: '1' };
const reunion = { id: 'e1', title: 'Reunión de área', description: 'Traer planillas', category: 'CLASS', ...fechas,
  schedule: { kind: 'TIMED', timeZone: 'UTC', startLocal: '2026-12-14T09:00', endLocal: '2026-12-14T10:30' },
  repeat: { kind: 'WEEKLY', untilDate: '2026-12-28' }, reminder: { minutes: 30 } };
const ocurrencia = { kind: 'PRIVATE_EVENT', occurrenceId: 'e1:2026-12-14', occurrenceDate: '2026-12-14', event: reunion,
  startDate: '2026-12-14', endDateExclusive: '2026-12-15', startAt: '2026-12-14T09:00:00.000Z', endAt: '2026-12-14T10:30:00.000Z' };
const temprano = { kind: 'PRIVATE_EVENT', occurrenceId: 'e3', event: { ...reunion, id: 'e3', title: 'Caminata', category: 'ACTIVITY', repeat: { kind: 'NONE' }, reminder: undefined,
  schedule: { kind: 'TIMED', timeZone: 'UTC', startLocal: '2026-12-14T06:30', endLocal: '2026-12-14T07:00' } },
  startDate: '2026-12-14', endDateExclusive: '2026-12-15', startAt: '2026-12-14T06:30:00.000Z', endAt: '2026-12-14T07:00:00.000Z' };
const repaso = { kind: 'PRIVATE_EVENT', occurrenceId: 'e2', event: { id: 'e2', title: 'Repaso de fracciones', description: '', category: 'EVALUATION', ...fechas,
  schedule: { kind: 'ALL_DAY', startDate: '2026-12-10', endDateExclusive: '2026-12-11' }, repeat: { kind: 'NONE' }, reviewSession: { folderId: 'f', examId: 'x' } },
  startDate: '2026-12-10', endDateExclusive: '2026-12-11', startAt: null, endAt: null };
const target = { classroomId: 'aula', activityId: 'act' };
const cierre = { kind: 'ACADEMIC_DEADLINE', id: 'd1', target, classroomName: 'Ciencias 2.º B', title: 'Informe del ecosistema', activityType: 'ASSIGNMENT',
  role: 'student', deadlineAt: '2026-12-14T18:00:00.000Z', timeZone: 'UTC', pending: true, resubmission: false };

function montar(props = {}, { items = [ocurrencia, temprano, repaso, cierre], open, get } = {}) {
  const llamadas = { list: 0, open: [], get: [] };
  const api = {
    async list() { llamadas.list++; return { serverTime: '2026-12-10T12:00:00.000Z', items, nextCursor: null }; },
    async upcoming() { throw new Error('La agenda nueva no usa upcoming'); },
    async get(id) { llamadas.get.push(id); if (get) return get(id); return reunion; },
    async open(value) { llamadas.open.push(value); if (open) return open(value); return value; },
  };
  const antes = { window: globalThis.window, storage: globalThis.sessionStorage, now: Date.now };
  globalThis.window = new EventTarget();
  globalThis.sessionStorage = { getItem: () => JSON.stringify({ month: '2026-12', day: '2026-12-10', zone: 'UTC' }), setItem() {} };
  Date.now = () => HOY;
  const view = hookView(AgendaRediseno, { api, onOpen: () => {}, role: 'student', ...props });
  const pieza = nombre => descendants(view.tree, node => node.type?.name === nombre)[0];
  return { view, pieza, llamadas, html: () => renderToStaticMarkup(view.tree), close() { view.close(); globalThis.window = antes.window; globalThis.sessionStorage = antes.storage; Date.now = antes.now; } };
}

test('la pantalla vive en el armazón del rediseño y conserva su descripción', () => {
  const pantalla = readFileSync('apps/web/src/screens/agenda-screen.tsx', 'utf8');
  assert.match(pantalla, /<ArmazonRediseno[^>]*actual="\/agenda"[^>]*principalId="agenda"/);
  assert.match(pantalla, /<AgendaRediseno/);
  assert.doesNotMatch(pantalla, /AccountNavbar/, 'el menú anterior ya no se monta en Agenda');
  assert.match(pantalla, /El enlace de Agenda no es válido/);
  assert.match(readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /features\/agenda\/styles\/rediseno\/agenda\.css/);
});

test('mes: cabecera por rol, pestañas, leyenda, laterales y hasta dos eventos por día', async () => {
  const m = montar();
  try {
    await m.view.flush();
    const html = m.html();
    assert.match(html, /<h1>Agenda<\/h1>/);
    assert.match(html, /Los cierres de tus actividades y tus eventos de estudio\./);
    assert.match(html, /role="tablist" aria-label="Vista del calendario"/);
    assert.deepEqual(descendants(m.view.tree, node => node.type?.name === 'Pestanas')[0].props.tabs.map(tab => tab.label), ['Mes', 'Semana', 'Día']);
    assert.match(html, /<h2 id="ag-periodo"[^>]*>Diciembre de 2026<\/h2>/);
    assert.match(html, /aria-label="Mes anterior"/);
    assert.deepEqual(m.pieza('MesAgenda').props.items.length, 4);
    // El 14 tiene tres: se ven dos y «y 1 más».
    const celda = html.match(/<button[^>]*data-dia="2026-12-14"[\s\S]*?<\/button>/)[0];
    assert.match(celda, /aria-label="lunes, 14 de diciembre, 3 eventos: [^"]+ y 1 más\. Ver el día"/);
    assert.equal((celda.match(/fmr-ag-ev /g) ?? []).length, 2);
    assert.match(celda, /y 1 más/);
    assert.match(celda, /fmr-ag-ev fmr-ag-verde/, 'Tarea sin color propio va en verde');
    // Los siete tipos y el cierre; Clase aparece porque el estudiante tiene una el 14. «Repaso» ya no es un tipo aparte.
    assert.deepEqual([...html.matchAll(/<\/i>([^<]+)<\/li>/g)].map(m => m[1]),
      ['Clase', 'Reunión', 'Tarea', 'Evaluación', 'Estudio', 'Recordatorio', 'Otro', 'Cierre de actividad']);
    // Laterales: el repaso de hoy y los próximos, con su fecha.
    assert.match(html, /<p class="fmr-ag-sobre">Hoy<\/p><h2 id="ag-hoy-titulo">Jueves, 10 de diciembre<\/h2>/);
    assert.match(html, /Repaso de fracciones/);
    assert.match(html, /aria-label="Informe del ecosistema, Lunes, 14 de diciembre, 18:00, [^,"]+\. Ver el día"/);
    assert.match(html, /Ver el día completo/);
  } finally { m.close(); }
});

test('«Cambiar colores» abre «Tipos y colores»; lo elegido pinta la leyenda y el calendario (12c)', async () => {
  const m = montar();
  const datos = new Map();
  globalThis.window.localStorage = { getItem: clave => datos.get(clave) ?? null, setItem: (clave, valor) => datos.set(clave, valor), removeItem: clave => datos.delete(clave) };
  try {
    await m.view.flush();
    const leyenda = () => [...m.html().matchAll(/<li><i class="fmr-ag-pt fmr-ag-([a-z]+)" aria-hidden="true"><\/i>([^<]+)<\/li>/g)].map(x => `${x[2]}:${x[1]}`);
    assert.ok(leyenda().includes('Clase:azul'));
    const boton = descendants(m.view.tree, node => node.type?.name === 'Boton' && [].concat(node.props.children).includes('Cambiar colores'))[0];
    assert.equal(boton.props.tamano, 'ch');
    boton.props.onClick();
    await m.view.flush();
    const dialogo = m.pieza('ColoresAgenda');
    assert.ok(dialogo, 'abre «Tipos y colores»');
    // El diálogo es del mismo módulo que la pantalla: se dibuja aparte y comparte el almacén de colores.
    const capa = hookView(dialogo.type, dialogo.props);
    await capa.flush();
    descendants(capa.tree, node => node.type === 'input' && node.props.name === 'ag-color-CLASS' && node.props.value === 'RED')[0].props.onChange();
    capa.close();
    await m.view.flush();
    assert.equal(datos.get('foxmind.agenda.coloresPorTipo'), '{"CLASS":"RED"}');
    assert.ok(leyenda().includes('Clase:rojo'), 'la leyenda sigue el color elegido');
    // El HTML estático usa la foto del servidor (los originales); el mes se dibuja con el arnés para leer lo guardado.
    const mes = m.pieza('MesAgenda'), calendario = hookView(mes.type, mes.props);
    try {
      await calendario.flush();
      const celda = renderToStaticMarkup(descendants(calendario.tree, node => node.type === 'button' && node.props['data-dia'] === '2026-12-14')[0]);
      assert.match(celda, /fmr-ag-ev fmr-ag-rojo" aria-hidden="true">Reunión de área/, 'un evento de Clase sin color propio cambia');
      assert.match(celda, /fmr-ag-ev fmr-ag-verde" aria-hidden="true">Caminata/, 'los demás tipos conservan el suyo');
    } finally { calendario.close(); }
    m.pieza('ColoresAgenda').props.onClose();
    await m.view.flush();
    assert.equal(m.pieza('ColoresAgenda'), undefined);
  } finally { m.close(); }
});

test('el docente lee su propio subtítulo y ningún rol ve «Repaso» en la leyenda', async () => {
  const m = montar({ role: 'teacher' });
  try {
    await m.view.flush();
    const html = m.html();
    assert.match(html, /Tus clases, los cierres de actividades y tus eventos\./);
    assert.doesNotMatch(html, /<\/i>Repaso<\/li>/);
  } finally { m.close(); }
});

test('elegir un día abre el día completo con horario, tipo, notas, repetición y aviso', async () => {
  const m = montar();
  try {
    await m.view.flush();
    m.pieza('MesAgenda').props.onDia('2026-12-14');
    await m.view.flush();
    const dia = m.pieza('DiaCompleto');
    assert.equal(dia.props.day, '2026-12-14');
    const html = renderToStaticMarkup(dia);
    assert.match(html, /<h2[^>]*>Lunes, 14 de diciembre<\/h2><p>3 eventos<\/p>/);
    assert.match(html, /Reunión de área/);
    assert.match(html, /Clase · Personal/);
    assert.match(html, /Traer planillas/);
    assert.match(html, /Todas las semanas, hasta el 28 de diciembre/);
    assert.match(html, /Aviso: 30 minutos antes/);
    assert.match(html, /Cierre de actividad · Ciencias 2\.º B/);
    assert.match(html, /Abrir la actividad/);
    assert.match(html, /Crear evento este día/);
    assert.match(html, /Ver en la vista de día/);
    // Lo de las 6:30 va antes que lo de las 9.
    assert.ok(html.indexOf('Caminata') < html.indexOf('Reunión de área'));
    assert.equal(m.pieza('MesAgenda').props.day, '2026-12-14', 'el día queda elegido en el calendario');
  } finally { m.close(); }
});

test('un día libre lo dice, y crear desde el día usa esa fecha', async () => {
  const m = montar();
  try {
    await m.view.flush();
    m.pieza('MesAgenda').props.onDia('2026-12-20');
    await m.view.flush();
    assert.match(renderToStaticMarkup(m.pieza('DiaCompleto')), /Día libre[\s\S]*No hay nada agendado para este día\./);
    m.pieza('DiaCompleto').props.onCrear();
    await m.view.flush();
    assert.equal(m.pieza('DiaCompleto'), undefined, 'el editor reemplaza al día completo');
    assert.equal(m.pieza('EditorEvento').props.day, '2026-12-20');
    assert.equal(m.pieza('EditorEvento').props.tipoNuevo, 'STUDY', 'el estudiante crea eventos de Estudio');
  } finally { m.close(); }
});

test('abrir un cierre pasa por el acceso autorizado; un acceso revocado avisa y vuelve a leer', async () => {
  const destinos = [];
  const m = montar({ onOpen: valor => destinos.push(valor) });
  try {
    await m.view.flush();
    m.pieza('MesAgenda').props.onDia('2026-12-14');
    await m.view.flush();
    m.pieza('DiaCompleto').props.onCierre(cierre);
    await m.view.flush();
    assert.deepEqual(m.llamadas.open, [target]);
    assert.deepEqual(destinos, [target]);
  } finally { m.close(); }
  const r = montar({}, { open: async () => { throw new AgendaClientError('FORBIDDEN', 403); } });
  try {
    await r.view.flush();
    const antes = r.llamadas.list;
    r.pieza('Laterales').props.onItem(cierre);
    await r.view.flush();
    assert.match(r.html(), /role="alert">Este contenido ya no está disponible para tu cuenta\./);
    assert.ok(r.llamadas.list > antes, 'un acceso revocado vuelve a leer el calendario y los laterales');
  } finally { r.close(); }
});

test('ver un evento propio pasa por la dirección; la dirección abre el detalle con su alcance', async () => {
  const pedidos = [];
  const m = montar({ onEventSelected: valor => pedidos.push(valor) });
  try {
    await m.view.flush();
    m.pieza('MesAgenda').props.onDia('2026-12-14');
    await m.view.flush();
    m.pieza('DiaCompleto').props.onEvento(ocurrencia);
    await m.view.flush();
    assert.deepEqual(pedidos, [{ eventId: 'e1', date: '2026-12-14' }]);
  } finally { m.close(); }
  const d = montar({ requestedEvent: { eventId: 'e1', date: '2026-12-21' }, onEventSelected: () => {} });
  try {
    await d.view.flush();
    const detalle = d.pieza('DetalleEvento');
    assert.equal(detalle.props.occurrenceDate, '2026-12-21');
    assert.equal(detalle.props.event.id, 'e1');
    assert.equal(d.pieza('DiaCompleto'), undefined);
    assert.doesNotMatch(d.html(), /foxmind-product|agenda-main/, 'el detalle nuevo ya no va en una isla del tema anterior');
    assert.match(d.html(), /<dialog\b[\s\S]*Tu evento[\s\S]*Reunión de área/);
  } finally { d.close(); }
  const x = montar({ requestedEvent: { eventId: 'e1', date: '2026-12-15' }, onEventSelected: () => {} });
  try {
    await x.view.flush();
    assert.equal(x.pieza('DetalleEvento'), undefined);
    assert.match(x.html(), /Este evento ya no está disponible\. Podés consultar tu agenda\./);
  } finally { x.close(); }
});

test('`?create=1` abre el editor una vez y avisa que el enlace se usó; `?date&view=day` abre esa fecha en Día', async () => {
  let consumidos = 0;
  const m = montar({ requestedView: { create: true }, onCreateLinkConsumed: () => { consumidos++; } });
  try {
    await m.view.flush();
    assert.ok(m.pieza('EditorEvento'));
    assert.equal(consumidos, 1);
  } finally { m.close(); }
  const docente = montar({ role: 'teacher', requestedView: { create: true } });
  try {
    await docente.view.flush();
    assert.equal(docente.pieza('EditorEvento').props.tipoNuevo, 'MEETING', 'el docente crea reuniones');
  } finally { docente.close(); }
  const d = montar({ requestedView: { date: '2026-12-14', view: 'DAY' } });
  try {
    await d.view.flush();
    const dia = d.pieza('DiaAgenda');
    assert.equal(dia.props.day, '2026-12-14');
    assert.match(d.html(), /<h2 id="ag-periodo"[^>]*>Lunes, 14 de diciembre<\/h2>/);
    assert.match(d.html(), /aria-label="Día anterior"/);
  } finally { d.close(); }
});

test('cambiar de vista conserva la fecha elegida', async () => {
  const m = montar();
  try {
    await m.view.flush();
    m.pieza('MesAgenda').props.onDia('2026-12-23');
    await m.view.flush();
    m.pieza('DiaCompleto').props.onCerrar();
    descendants(m.view.tree, node => node.type?.name === 'Pestanas')[0].props.onChange('WEEK');
    await m.view.flush();
    assert.equal(m.pieza('SemanaAgenda').props.day, '2026-12-23');
    assert.match(m.html(), />Semana del 21 al 27 de dic<\/h2>/);
  } finally { m.close(); }
});

test('la vista Día: «Todo el día» primero y filas de 7 a 21 que se amplían', () => {
  const { todoDia, horas } = modelo.filasDia([ocurrencia, temprano, cierre], '2026-12-14', 'UTC');
  assert.deepEqual(todoDia, []);
  assert.equal(horas[0].hora, 6);
  assert.equal(horas.at(-1).hora, 21);
  assert.deepEqual(horas.find(fila => fila.hora === 9).items.map(item => item.event.title), ['Reunión de área']);
  assert.deepEqual(horas.find(fila => fila.hora === 18).items.map(item => item.title), ['Informe del ecosistema']);
  const conDiaCompleto = modelo.filasDia([repaso], '2026-12-10', 'UTC');
  assert.equal(conDiaCompleto.todoDia.length, 1);
  assert.equal(conDiaCompleto.horas[0].hora, 7);
});

test('la leyenda y el tipo nuevo por rol: el estudiante no ve Clase salvo que tenga una; el docente crea reuniones', () => {
  const nombres = (role, items) => modelo.leyenda(role, items).map(tipo => tipo.label);
  const todos = ['Clase', 'Reunión', 'Tarea', 'Evaluación', 'Estudio', 'Recordatorio', 'Otro', 'Cierre de actividad'];
  assert.deepEqual(nombres('teacher', []), todos);
  assert.deepEqual(nombres('student', []), todos.filter(tipo => tipo !== 'Clase'));
  assert.deepEqual(nombres('student', [repaso, cierre]), todos.filter(tipo => tipo !== 'Clase'));
  assert.deepEqual(nombres('student', [ocurrencia]), todos);
  assert.deepEqual(modelo.leyenda('teacher').map(tipo => tipo.tono), ['azul', 'violeta', 'verde', 'rojo', 'rosa', 'ambar', 'gris', 'naranja']);
  assert.equal(modelo.tipoNuevo('teacher'), 'MEETING');
  assert.equal(modelo.tipoNuevo('student'), 'STUDY');
});

test('los colores: el elegido manda; si no, el del tipo; repasos en rosa y cierres en naranja', () => {
  assert.equal(modelo.tonoItem(ocurrencia), 'azul');
  assert.equal(modelo.tonoItem({ ...ocurrencia, event: { ...reunion, category: 'EVALUATION' } }), 'rojo');
  assert.equal(modelo.tonoItem({ ...ocurrencia, event: { ...reunion, color: 'GRAPHITE' } }), 'gris');
  assert.equal(modelo.tonoItem({ ...ocurrencia, event: { ...reunion, color: 'YELLOW' } }), 'ambar');
  assert.equal(modelo.tonoItem(repaso), 'rosa');
  assert.equal(modelo.tonoItem(cierre), 'naranja');
  assert.equal(modelo.tipoItem(repaso), 'Estudio', 'un repaso anterior a la 12b, guardado como Evaluación, se muestra como Estudio');
  assert.equal(modelo.tipoItem(cierre), 'Cierre de actividad');
  for (const [category, tono, nombre] of [['CLASS', 'azul', 'Clase'], ['MEETING', 'violeta', 'Reunión'], ['ACTIVITY', 'verde', 'Tarea'],
    ['EVALUATION', 'rojo', 'Evaluación'], ['STUDY', 'rosa', 'Estudio'], ['REMINDER', 'ambar', 'Recordatorio'], ['OTHER', 'gris', 'Otro']]) {
    const item = { ...ocurrencia, event: { ...reunion, category, color: undefined } };
    assert.equal(modelo.tonoItem(item), tono, category);
    assert.equal(modelo.tipoItem(item), nombre, category);
    assert.equal(modelo.tonoItem({ ...item, event: { ...item.event, color: 'GREEN' } }), 'verde', `${category} con color propio`);
  }
  assert.equal(modelo.tituloPeriodo('WEEK', '2026-12-30', '2026-12', 'UTC'), 'Semana del 28 de dic al 3 de ene');
});

test('la hoja nueva cubre los ocho colores con su fondo, su texto y su punto', () => {
  const hoja = readFileSync('apps/web/src/features/agenda/styles/rediseno/agenda.css', 'utf8');
  // Cada color sale de tres variables de tokens.css, para que un tema de contraste las pueda pisar.
  for (const tono of ['azul', 'verde', 'naranja', 'ambar', 'rojo', 'rosa', 'violeta', 'gris']) {
    const regla = hoja.match(new RegExp(`\\.fmr \\.fmr-ag-${tono} \\{ --fmr-ag-bg: var\\((--fmr-[\\w-]+)\\); --fmr-ag-fg: var\\((--fmr-[\\w-]+)\\); --fmr-ag-pt: var\\((--fmr-[\\w-]+)\\); \\}`));
    assert.ok(regla, tono);
    for (const nombre of regla.slice(1)) assert.match(valorDeVariable(nombre), /^#[0-9A-F]{6}$/i, `${tono}: ${nombre}`);
  }
  assert.match(hoja, /@media \(max-width: 700px\)[\s\S]*\.fmr \.fmr-ag-semana \{ grid-template-columns: minmax\(0, 1fr\); \}/, 'la semana se apila en pantallas angostas');
  // Lo mostró la captura: con el `contain: inline-size` del componente, las pestañas quedaban sin ancho junto a «Hoy».
  assert.match(hoja, /\.fmr \.fmr-ag-controles \.fmr-pestanas \{ flex: 0 0 auto; contain: none; \}/, 'las pestañas de vista conservan su ancho');
  assert.match(hoja, /\.fmr \.fmr-dialogo:has\(\.fmr-ag-dia-lista\) footer \{ flex-wrap: wrap; \}/, 'el pie del día completo baja de renglón a 390 px');
});
