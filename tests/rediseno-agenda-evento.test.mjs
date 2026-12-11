// Corte 12 · parte 12a.2: detalle y editor de un evento con el diseño nuevo, y la agenda sin la pantalla anterior.
// Trae las reglas de las pruebas de la agenda anterior (detalle, descarte, resultado, vista del formulario, colores y
// accesos revocados), ahora sobre DetalleEvento, EditorEvento, CamposEvento y AgendaRediseno.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { deferred, descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { day, privateEvent, zone } from './agenda-event-form-helpers.test.mjs';

const { DetalleEvento } = loadTsModule('apps/web/src/features/agenda/rediseno/DetalleEvento.tsx');
const { EditorEvento } = loadTsModule('apps/web/src/features/agenda/rediseno/EditorEvento.tsx');
const { CamposEvento } = loadTsModule('apps/web/src/features/agenda/rediseno/CamposEvento.tsx');
const { AgendaRediseno } = loadTsModule('apps/web/src/features/agenda/rediseno/AgendaRediseno.tsx');
const { AgendaClientError } = loadTsModule('apps/web/src/features/agenda/api/api.ts');
const agenda = loadTsModule('apps/web/src/features/agenda/index.ts');

const later = '2026-10-28';
const series = () => privateEvent({ repeat: { kind: 'DAILY', untilDate: later } });
const text = node => Array.isArray(node) ? node.map(text).join('') : typeof node === 'string' || typeof node === 'number' ? String(node)
  : node?.props ? text(node.props.children) : '';
const esBoton = node => node.type === 'button' || node.type?.name === 'Boton';
const boton = (view, label) => {
  const encontrado = descendants(view.tree, node => esBoton(node) && text(node.props.children) === label)[0];
  assert.ok(encontrado, `Falta el botón «${label}»`);
  return encontrado;
};
const pulsar = async (view, label) => { boton(view, label).props.onClick(); await view.flush(); };
const pieza = (view, nombre) => descendants(view.tree, node => node.type?.name === nombre)[0];
const campos = view => pieza(view, 'CamposEvento');
const enviar = view => descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} });
const detalle = (event, api, options = {}) =>
  hookView(DetalleEvento, { event, api, occurrenceDate: day, onBack() {}, onEdit() {}, onRemoved() {}, ...options });

test('la agenda anterior se retiró: sin componentes, hojas ni escenas, y la entrada pública expone las piezas nuevas', () => {
  for (const archivo of ['calendar/Agenda.tsx', 'calendar/AgendaMonth.tsx', 'calendar/AgendaDay.tsx', 'calendar/AgendaPeriod.tsx',
    'calendar/AgendaToolbar.tsx', 'calendar/agenda-surface.module.css', 'event-details/EventDetails.tsx', 'event-editor/EventForm.tsx',
    'event-editor/EventFields.tsx', 'event-editor/EventColorFields.tsx', 'styles/expedition-agenda.css', 'styles/brujula-agenda.css',
    'styles/workspace-agenda.css']) assert.equal(existsSync(`apps/web/src/features/agenda/${archivo}`), false, archivo);
  for (const escena of ['agenda-1200', 'agenda-2400']) assert.equal(existsSync(`apps/web/public/brand/banners/${escena}.webp`), false, escena);
  for (const hoja of ['product.css', 'workspace.css', 'brand-banners.css'])
    assert.doesNotMatch(readFileSync(`apps/web/src/application/shell/styles/${hoja}`, 'utf8'), /agenda-main|expedition-agenda|brujula-agenda|workspace-agenda/, hoja);
  for (const nombre of ['AgendaRediseno', 'DetalleEvento', 'EditorEvento', 'eventOccurrence', 'useEventEditor', 'createAgendaClient'])
    assert.equal(typeof agenda[nombre], 'function', nombre);
  for (const nombre of ['Agenda', 'EventDetails', 'EventForm', 'EventColorFields', 'agendaSurface', 'eventColorClass'])
    assert.equal(agenda[nombre], undefined, nombre);
  const hoja = readFileSync('apps/web/src/features/agenda/styles/rediseno/agenda.css', 'utf8');
  assert.doesNotMatch(hoja, /fmr-ag-isla/, 'el detalle y el editor ya no van en una isla del tema anterior');
  for (const clase of ['fmr-ag-evento', 'fmr-ag-resumen', 'fmr-ag-alcance', 'fmr-ag-peligro', 'fmr-ag-form', 'fmr-ag-colores', 'fmr-ag-color'])
    assert.match(hoja, new RegExp(`\\.${clase}\\b`), clase);
});

test('el detalle muestra la fecha reemplazada, su aviso, su nota y el plan de repaso, sin tocar el evento', async () => {
  const original = series();
  const event = {
    ...original, reviewSession: { folderId: 'folder/id', examId: 'exam#1' },
    exceptions: [{ date: later, replacement: {
      ...original, title: 'Repaso de Historia', description: 'Traer el apunte', color: 'PINK',
      reminder: { minutes: 15 }, schedule: { kind: 'TIMED', timeZone: zone, startLocal: `${later}T23:45`, endLocal: '2026-10-29T00:30' },
    } }],
  };
  const copia = structuredClone(event);
  const view = detalle(event, {}, { occurrenceDate: later });
  try {
    await view.flush();
    assert.equal(view.tree.props.titulo, 'Tu evento');
    assert.equal(view.tree.props.sub, 'Estudio · Personal', 'un repaso se muestra como Estudio, aunque se haya guardado como Evaluación');
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /<dialog\b/);
    assert.match(html, /class="fmr-ag-evento fmr-ag-rosa"/);
    assert.equal((html.match(/Repaso de Historia/g) ?? []).length, 1);
    assert.doesNotMatch(html, /Clase de Historia/);
    for (const valor of ['23:45 a 00:30 del jueves, 29 de octubre', '45 min', '15 minutos antes', 'Traer el apunte', 'Todos los días, hasta el miércoles, 28 de octubre',
      'Sólo lo ves vos · Horario de Buenos Aires (UTC−3)']) assert.ok(html.includes(valor), valor);
    assert.match(html, /folder%2Fid\?tab=repaso&amp;exam=exam%231/);
    assert.deepEqual(event, copia);
  } finally { view.close(); }
});

test('una fecha que ya no existe en la serie no se muestra como otra: avisa y vuelve a la agenda', async () => {
  let volvio = 0;
  const view = detalle({ ...series(), exceptions: [{ date: later, replacement: null }] }, {}, { occurrenceDate: later, onBack: () => volvio++ });
  try {
    await view.flush();
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /role="alert">Este evento ya no está disponible\./);
    assert.equal(descendants(view.tree, node => esBoton(node) && /Eliminar|Editar/.test(text(node.props.children))).length, 0);
    await pulsar(view, 'Volver a la agenda');
    assert.equal(volvio, 1);
  } finally { view.close(); }
});

test('editar o eliminar una fecha de una serie pide antes el alcance; abrir la confirmación nunca borra', async () => {
  const base = privateEvent(), date = base.schedule.startLocal.slice(0, 10), llamadas = [], ediciones = [];
  const event = { ...base, repeat: { kind: 'WEEKLY', untilDate: '2026-11-24' }, exceptions: [{ date, replacement: {
    ...base, schedule: { ...base.schedule, startLocal: '2026-11-05T10:00', endLocal: '2026-11-05T11:00' }, repeat: { kind: 'NONE' }, title: 'Clase trasladada' } }] };
  const view = detalle(event, { changeOccurrence: async (...args) => llamadas.push(args), remove: async (...args) => llamadas.push(args) },
    { occurrenceDate: date, onEdit: alcance => ediciones.push(alcance), onRemoved: () => llamadas.push('removed') });
  try {
    await view.flush();
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /Clase trasladada/); assert.match(html, /10:00 a 11:00/);
    await pulsar(view, 'Editar evento');
    assert.equal(view.tree.props.titulo, 'Editar evento recurrente');
    await pulsar(view, 'Solo este evento');
    assert.deepEqual(ediciones, ['single']);
    await pulsar(view, 'Eliminar');
    assert.equal(view.tree.props.titulo, '¿Eliminar este evento?');
    assert.equal(llamadas.length, 0, 'abrir la confirmación no elimina');
    await pulsar(view, 'Eliminar evento');
    assert.deepEqual(llamadas, [[base.id, base.revision, date, null], 'removed']);
  } finally { view.close(); }
  const unico = [];
  const sola = detalle(privateEvent(), {}, { onEdit: alcance => unico.push(alcance) });
  try { await sola.flush(); await pulsar(sola, 'Editar evento'); assert.deepEqual(unico, ['series'], 'un evento sin serie se edita entero, sin preguntar'); }
  finally { sola.close(); }
});

test('eliminar pide confirmación explícita y manda la fecha original de una ocurrencia movida una sola vez', async () => {
  const event = series(), llamadas = [], pedido = deferred();
  event.exceptions = [{ date: later, replacement: {
    ...event, schedule: { kind: 'TIMED', timeZone: zone, startLocal: '2026-11-02T10:00', endLocal: '2026-11-02T10:30' } } }];
  const view = detalle(event, {
    remove(...args) { llamadas.push(['series', ...args]); },
    changeOccurrence(...args) { llamadas.push(['single', ...args]); return pedido.promise; },
  }, { occurrenceDate: later, onRemoved: () => llamadas.push(['removed']) });
  try {
    await view.flush();
    await pulsar(view, 'Eliminar');
    await pulsar(view, 'Conservar evento');
    assert.equal(view.tree.props.titulo, 'Tu evento');
    await pulsar(view, 'Eliminar');
    view.tree.props.onClose();
    await view.flush();
    assert.equal(view.tree.props.titulo, 'Tu evento', 'Escape cierra la confirmación, no el detalle');
    await pulsar(view, 'Eliminar');
    assert.deepEqual(llamadas, []);
    const confirmar = boton(view, 'Eliminar evento').props.onClick;
    confirmar(); confirmar();
    await view.flush();
    assert.deepEqual(llamadas, [['single', event.id, event.revision, later, null]]);
    assert.equal(boton(view, 'Eliminando…').props.ocupado, true);
    pedido.resolve();
    await view.flush();
    assert.deepEqual(llamadas.at(-1), ['removed']);
  } finally { view.close(); }
});

test('la serie entera se elimina sólo al elegirla; un error deja la confirmación abierta', async () => {
  const event = series(), llamadas = [];
  const view = detalle(event, {
    remove(...args) { llamadas.push(args); throw Error('No pudimos eliminarlo.'); },
    changeOccurrence() { assert.fail('No se elimina una fecha sola'); },
  }, { onRemoved: () => llamadas.push(['removed']) });
  try {
    await view.flush();
    await pulsar(view, 'Eliminar');
    const serie = descendants(view.tree, node => node.type?.name === 'Marca' && node.props.value === 'series')[0];
    assert.ok(serie);
    serie.props.onChange();
    await view.flush();
    assert.equal(view.tree.props.titulo, '¿Eliminar toda la serie?');
    assert.deepEqual(llamadas, []);
    await pulsar(view, 'Eliminar serie');
    assert.deepEqual(llamadas, [[event.id, event.revision]]);
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /role="alert">No pudimos eliminarlo\./);
    assert.match(html, /Conservar evento/);
  } finally { view.close(); }
});

test('cerrar con cambios pide descartar dentro del mismo diálogo; «Seguir editando» conserva los campos y el foco', async () => {
  let cierres = 0, devuelto = 0;
  const activo = { focus() { devuelto++; }, isConnected: true };
  const Arnes = props => {
    const tree = EditorEvento(props);
    descendants(tree, node => node.type === 'form')[0].props.ref.current = { ownerDocument: { activeElement: activo } };
    return tree;
  };
  const view = hookView(Arnes, { api: {}, day, zone, onSaved() {}, onClose() { cierres++; } });
  try {
    await view.flush();
    assert.equal(view.tree.props.titulo, 'Crear evento');
    assert.deepEqual([campos(view).props.draft.category, campos(view).props.draft.color], ['CLASS', 'AUTO'], 'sin tipo pedido, Clase en «Automático»');
    await pulsar(view, 'Cancelar');
    assert.equal(cierres, 1, 'sin cambios, cancelar cierra');
    const nuevo = { ...campos(view).props.draft, title: 'Preparar la exposición', allDay: true, reminderMinutes: 30, color: 'GREEN' };
    campos(view).props.onChange(nuevo);
    await view.flush();
    await pulsar(view, 'Cancelar');
    assert.equal(view.tree.props.titulo, '¿Descartás los cambios?');
    assert.equal(cierres, 1);
    assert.equal(descendants(view.tree, node => node.type === 'form')[0].props.hidden, true, 'el formulario queda montado y oculto');
    assert.match(renderToStaticMarkup(view.tree), /Tu evento todavía no se guardó en la agenda\.[\s\S]*Preparar la exposición/);
    await pulsar(view, 'Seguir editando');
    assert.deepEqual(campos(view).props.draft, nuevo);
    assert.equal(devuelto, 1);
    view.tree.props.onClose();
    await view.flush();
    assert.equal(view.tree.props.titulo, '¿Descartás los cambios?');
    view.tree.props.onClose();
    await view.flush();
    assert.deepEqual(campos(view).props.draft, nuevo, 'Escape en la confirmación vuelve al editor');
    assert.equal(devuelto, 2);
    view.tree.props.onClose();
    await view.flush();
    await pulsar(view, 'Descartar cambios');
    assert.equal(cierres, 2);
  } finally { view.close(); }
});

test('el editor ofrece sólo guardar y cancelar; la acción principal y el alcance de la serie se dicen', async () => {
  const nuevo = renderToStaticMarkup(createElement(EditorEvento, { api: {}, day, zone, onClose() {}, onSaved() {} }));
  assert.match(nuevo, /Crear evento/);
  const reunion = renderToStaticMarkup(createElement(EditorEvento, { api: {}, day, zone, tipoNuevo: 'MEETING', onClose() {}, onSaved() {} }));
  assert.match(reunion, /<input type="hidden" name="category" value="MEETING"\/>[\s\S]*?<span>Reunión<\/span>/);
  assert.match(reunion, /<label class="fmr-ag-color fmr-ag-violeta" title="Automático: el de «Reunión»"><input type="radio" aria-label="Automático" name="color" checked=""/);
  assert.match(nuevo, /Sólo lo ves vos\. No cambia actividades ni fechas de entrega\./);
  const serie = privateEvent({ repeat: { kind: 'WEEKLY', untilDate: '2026-11-24' } });
  const editado = hookView(EditorEvento, { api: {}, event: serie, day, zone, onClose() {}, onSaved() {} });
  try {
    await editado.flush();
    assert.equal(editado.tree.props.titulo, 'Editar evento');
    const acciones = descendants(editado.tree.props.pie, esBoton).map(node => text(node.props.children));
    assert.deepEqual(acciones, ['Cancelar', 'Guardar cambios'], 'eliminar queda en el detalle');
    assert.match(renderToStaticMarkup(editado.tree), /Estás editando toda la serie, incluidas sus fechas pasadas\./);
  } finally { editado.close(); }
  const fecha = hookView(EditorEvento, { api: {}, event: serie, occurrenceDate: day, day, zone, onClose() {}, onSaved() {} });
  try {
    await fecha.flush();
    const alcance = descendants(fecha.tree, node => node.props?.label === 'Aplicar cambios del evento' && Array.isArray(node.props.options))[0];
    assert.equal(alcance.props.value, 'single');
    assert.equal(campos(fecha).props.unaFecha, true, 'una fecha de la serie no se repite');
    alcance.props.onChange('series');
    await fecha.flush();
    assert.equal(campos(fecha).props.unaFecha, false);
  } finally { fecha.close(); }
});

test('guardando no se puede cancelar; un error conserva fecha, color y aviso, y reintentar manda lo mismo', async () => {
  const red = deferred(), llamadas = [], resultados = [];
  let cierres = 0;
  const view = hookView(EditorEvento, {
    day, zone, onSaved(valor) { resultados.push(valor); }, onClose() { cierres++; },
    api: { async put(id, payload) { llamadas.push({ id, payload }); return llamadas.length === 1 ? red.promise : privateEvent({ id, ...payload }); } },
  });
  try {
    await view.flush();
    assert.equal(campos(view).props.draft.startDate, day);
    const nuevo = { ...campos(view).props.draft, title: 'Preparar la exposición', allDay: true, reminderMinutes: 30, color: 'GREEN' };
    campos(view).props.onChange(nuevo);
    await view.flush();
    enviar(view);
    await view.flush();
    assert.equal(boton(view, 'Cancelar').props.disabled, true);
    assert.equal(boton(view, 'Guardando…').props.ocupado, true);
    assert.equal(descendants(view.tree, node => node.type === 'fieldset')[0].props.disabled, true);
    view.tree.props.onClose();
    await view.flush();
    assert.equal(view.tree.props.titulo, 'Crear evento');
    assert.equal(cierres, 0);
    red.reject({ code: 'SERVICE_UNAVAILABLE', message: 'Tus cambios siguen acá; podés volver a intentar.' });
    await view.flush();
    assert.match(renderToStaticMarkup(view.tree), /role="alert">Tus cambios siguen acá; podés volver a intentar\./);
    assert.deepEqual(campos(view).props.draft, nuevo);
    enviar(view);
    await view.flush();
    assert.equal(llamadas.length, 2);
    assert.deepEqual(llamadas[1], llamadas[0], 'la misma escritura, con el mismo id');
    assert.equal(resultados[0].mode, 'created');
    assert.equal(resultados[0].event.schedule.kind, 'ALL_DAY');
    assert.equal(resultados[0].event.schedule.startDate, day);
    assert.equal(resultados[0].event.reminder.minutes, 30);
    assert.equal(resultados[0].event.color, 'GREEN');
  } finally { view.close(); }
});

test('un envío inválido no escribe, marca cada campo y el foco va al primero cuando el editor se libera', async () => {
  for (const campo of ['title', 'description']) {
    const intentos = [], form = { querySelector: selector => selector === `[name="${campo}"]` ? control : null };
    let bloqueado = false, foco = null, escrituras = 0;
    const control = { focus() { intentos.push(bloqueado); if (!bloqueado) foco = control; } };
    const Arnes = props => {
      const tree = EditorEvento(props);
      bloqueado = descendants(tree, node => node.type === 'fieldset')[0].props.disabled;
      descendants(tree, node => node.type === 'form')[0].props.ref.current = form;
      return tree;
    };
    const view = hookView(Arnes, { api: { async put() { escrituras++; } }, day, zone, onClose() {}, onSaved() {} });
    try {
      await view.flush();
      if (campo === 'description') { campos(view).props.onChange({ ...campos(view).props.draft, title: 'Plan válido', description: 'x'.repeat(4001) }); await view.flush(); }
      enviar(view);
      await view.flush();
      assert.equal(escrituras, 0);
      assert.equal(foco, control, `${campo}: el foco llega al primer campo con error`);
      assert.ok(intentos.every(estado => estado === false), 'no se enfoca un campo deshabilitado');
      const html = renderToStaticMarkup(view.tree);
      assert.match(html, new RegExp(`name="${campo}"[^>]*aria-invalid="true"[^>]*aria-describedby="agenda-error-${campo}"|aria-invalid="true"[^>]*aria-describedby="agenda-error-${campo}"[^>]*name="${campo}"`));
      assert.match(html, new RegExp(`<p class="fmr-falla" id="agenda-error-${campo}">`));
    } finally { view.close(); }
  }
});

test('los campos: fecha, horas, todo el día, repetición con su final y su tope, aviso y descripción, sin controles de más', () => {
  const draft = { ...agenda.eventDraft(undefined, day, zone), title: 'Plan' };
  const html = renderToStaticMarkup(CamposEvento({ draft, issues: [], onChange() {} }));
  for (const name of ['title', 'category', 'color', 'startDate', 'startTime', 'endTime', 'repeat', 'reminder', 'description']) assert.match(html, new RegExp(`name="${name}"`), name);
  assert.match(html, /maxLength="160"/);
  assert.match(html, /maxLength="4000"/);
  assert.doesNotMatch(html, /datetime-local|type="number"|<details/);
  assert.match(html, /Horario de Buenos Aires \(UTC−3\)/);
  // Las listas son el desplegable del rediseño: sus opciones se leen de sus props.
  const arbol = CamposEvento({ draft, issues: [], onChange() {} });
  const lista = label => descendants(arbol, node => node.props?.label === label && Array.isArray(node.props.options))[0].props.options.map(o => o.label);
  const tipos = descendants(arbol, node => node.props?.label === 'Tipo de evento' && Array.isArray(node.props.options))[0].props.options;
  assert.deepEqual(tipos.map(o => `${o.value}:${o.label}`),
    ['CLASS:Clase', 'MEETING:Reunión', 'ACTIVITY:Tarea', 'EVALUATION:Evaluación', 'STUDY:Estudio', 'REMINDER:Recordatorio', 'OTHER:Otro']);
  for (const opcion of ['No se repite', 'Todos los días', 'Todas las semanas, los martes', 'Todos los meses, el día 27']) assert.ok(lista('Repetición').includes(opcion), opcion);
  assert.deepEqual(lista('Avisarme'), ['Sin aviso', 'Al momento', '5 minutos antes', '15 minutos antes', '30 minutos antes', '1 hora antes', '1 día antes']);
  assert.doesNotMatch(html, /name="until"/, 'sin repetición no hay final');
  const repetido = renderToStaticMarkup(CamposEvento({ draft: { ...draft, weekly: true, frequency: 'DAILY', until: '2027-01-30' }, issues: [], onChange() {} }));
  assert.match(repetido, /Repetir hasta \(incluido\)[\s\S]*name="until"[^>]*required|required[^>]*name="until"/);
  assert.match(repetido, /Hasta 53 fechas/);
  assert.match(repetido, /data-tipo="error"[^>]*>54 fechas: supera el límite de 53/, 'cuenta hasta pasarse del tope');
  const variosDias = renderToStaticMarkup(CamposEvento({ draft: { ...draft, endDate: '2026-10-29' }, issues: [], onChange() {} }));
  assert.match(variosDias, /Fecha de fin[\s\S]*name="endDate"/);
  const unaFecha = renderToStaticMarkup(CamposEvento({ draft: { ...draft, weekly: true, frequency: 'DAILY', until: later }, issues: [], onChange() {}, unaFecha: true }));
  assert.doesNotMatch(unaFecha, /name="repeat"|name="until"/);
});

test('el editor muestra en «Automático» el color elegido para el tipo en «Cambiar colores» (12c)', async () => {
  const antes = globalThis.window;
  globalThis.window = Object.assign(new EventTarget(), { localStorage: { getItem: () => '{"MEETING":"GREEN"}', setItem() {}, removeItem() {} } });
  const view = hookView(EditorEvento, { api: {}, day, zone, tipoNuevo: 'MEETING', onClose() {}, onSaved() {} });
  try {
    await view.flush();
    assert.equal(campos(view).props.coloresTipo.MEETING, 'GREEN');
    const html = renderToStaticMarkup(createElement(CamposEvento, campos(view).props));
    assert.match(html, /<label class="fmr-ag-color fmr-ag-verde" title="Automático: el de «Reunión»">/);
  } finally { view.close(); if (antes === undefined) delete globalThis.window; else globalThis.window = antes; }
});

test('colores: «Automático» muestra el del tipo, el dorado guardado se conserva y un color inválido avisa sin romper', () => {
  const base = agenda.eventDraft(undefined, day, zone);
  const radios = tree => descendants(tree, node => node.type === 'input' && node.props.type === 'radio' && node.props.name === 'color');
  for (const [category, tono] of [['CLASS', 'azul'], ['MEETING', 'violeta'], ['ACTIVITY', 'verde'], ['EVALUATION', 'rojo'], ['STUDY', 'rosa'],
    ['REMINDER', 'ambar'], ['OTHER', 'gris']]) for (const color of ['AUTO', 'PURPLE']) {
    const tree = CamposEvento({ draft: { ...base, category, color }, issues: [], onChange() {} });
    const auto = descendants(tree, node => node.type === 'label' && descendants(node, hijo => hijo.props.value === 'AUTO').length)[0];
    assert.equal(auto.props.className, `fmr-ag-color fmr-ag-${tono}`, `${category} con ${color}`);
  }
  const cambios = [];
  const elegido = CamposEvento({ draft: { ...base, color: 'BLUE' }, issues: [], onChange: valor => cambios.push(valor) });
  assert.deepEqual(radios(elegido).map(node => node.props.value), ['AUTO', 'BLUE', 'GREEN', 'ORANGE', 'RED', 'PINK', 'PURPLE', 'GRAPHITE']);
  assert.deepEqual(radios(elegido).map(node => node.props['aria-label']), ['Automático', 'Azul', 'Verde', 'Naranja', 'Rojo', 'Rosa', 'Violeta', 'Pizarra']);
  assert.deepEqual(radios(elegido).filter(node => node.props.checked).map(node => node.props.value), ['BLUE']);
  radios(elegido).find(node => node.props.value === 'GRAPHITE').props.onChange();
  assert.equal(cambios[0].color, 'GRAPHITE');
  const html = renderToStaticMarkup(elegido);
  assert.match(html, /Color propio de este evento\./);
  assert.match(html, /Usar el de «Clase»/);
  const dorado = CamposEvento({ draft: { ...base, color: 'YELLOW' }, issues: [], onChange() {} });
  assert.equal(radios(dorado).length, 9);
  assert.deepEqual(radios(dorado).filter(node => node.props.checked).map(node => node.props.value), ['YELLOW']);
  const invalido = { ...base, title: 'Plan válido', color: '#bad' }, resultado = agenda.validateDraft(invalido);
  assert.equal(resultado.ok, false);
  const falla = resultado.issues.find(issue => issue.field === 'color');
  let tree;
  assert.doesNotThrow(() => { tree = CamposEvento({ draft: invalido, issues: resultado.issues, onChange() {} }); renderToStaticMarkup(tree); });
  assert.ok(renderToStaticMarkup(tree).includes(falla.message));
  assert.ok(radios(tree).every(node => node.props['aria-invalid'] && node.props['aria-describedby'] === 'agenda-error-color'));
  assert.equal(invalido.color, '#bad');
  assert.deepEqual(agenda.eventColorOptions.map(opcion => opcion.label), ['Automático', 'Azul', 'Verde', 'Dorado', 'Naranja', 'Rojo', 'Rosa', 'Violeta', 'Pizarra']);
});

// La agenda entera, con la API inyectada.
function montar({ list, open, get, put, hoy = '2026-11-01T12:00:00.000Z', vista = { month: '2026-11', day: '2026-11-01', zone: 'UTC' }, props = {}, Componente = AgendaRediseno } = {}) {
  const lecturas = [];
  const api = {
    async list(range, cursor, signal) { lecturas.push({ ...range }); return list ? list(range, signal) : { serverTime: hoy, items: [], nextCursor: null }; },
    async upcoming() { throw new Error('La agenda nueva no usa upcoming'); },
    async get(id) { return get ? get(id) : assert.fail(`get ${id}`); },
    async open(value) { return open ? open(value) : value; },
    async put(...args) { return put ? put(...args) : assert.fail('put'); },
  };
  const antes = { window: globalThis.window, storage: globalThis.sessionStorage, now: Date.now };
  globalThis.window = new EventTarget();
  globalThis.sessionStorage = { getItem: () => JSON.stringify(vista), setItem() {} };
  Date.now = () => Date.parse(hoy);
  const view = hookView(Componente, { api, onOpen() {}, ...props });
  return { view, lecturas, html: () => renderToStaticMarkup(view.tree),
    close() { view.close(); globalThis.window = antes.window; globalThis.sessionStorage = antes.storage; Date.now = antes.now; } };
}
const cierre = (extra = {}) => ({ kind: 'ACADEMIC_DEADLINE', id: randomUUID(), target: { classroomId: randomUUID(), activityId: randomUUID() },
  classroomName: 'Aula acceso perdido', title: 'Entrega anteriormente visible', activityType: 'ASSIGNMENT', role: 'student',
  deadlineAt: '2026-11-01T18:00:00.000Z', timeZone: 'UTC', pending: true, resubmission: false, ...extra });
const pagina = items => ({ serverTime: '2026-11-01T12:00:00.000Z', items, nextCursor: null });

test('un cierre revocado se va del calendario aunque falle la nueva lectura, y «Reintentar» vuelve a leer sin restaurarlo', async () => {
  const visible = cierre(), pendiente = deferred(), navegaciones = [];
  let fase = 'visible';
  const m = montar({
    list: () => fase === 'pendiente' ? pendiente.promise : pagina(fase === 'visible' ? [visible] : []),
    open: () => { fase = 'pendiente'; throw new AgendaClientError('FORBIDDEN', 403); },
    props: { onOpen: valor => navegaciones.push(valor) },
  });
  try {
    await m.view.flush();
    assert.ok(m.html().includes(visible.title));
    assert.equal(pieza(m.view, 'MesAgenda').props.items.length, 1);
    const antes = m.lecturas.length;
    pieza(m.view, 'Laterales').props.onItem(visible);
    await m.view.flush();
    assert.deepEqual(navegaciones, []);
    assert.ok(m.lecturas.length > antes, 'un acceso revocado vuelve a leer');
    pendiente.reject(new AgendaClientError('SERVICE_UNAVAILABLE', 503));
    await m.view.flush();
    assert.equal(pieza(m.view, 'MesAgenda'), undefined, 'una lectura fallida no parece un mes vacío');
    const html = m.html();
    assert.ok(!html.includes(visible.title)); assert.ok(!html.includes(visible.classroomName));
    assert.match(html, /role="alert">Este contenido ya no está disponible para tu cuenta\./);
    fase = 'recuperado';
    const fallidas = m.lecturas.length;
    pieza(m.view, 'EstadoError').props.onReintentar();
    await m.view.flush();
    assert.ok(m.lecturas.length > fallidas);
    assert.deepEqual(pieza(m.view, 'MesAgenda').props.items, []);
    assert.ok(!m.html().includes(visible.title));
  } finally { m.close(); }
});

test('un acceso revocado que llega después de cambiar de mes vuelve a leer el mes nuevo, no el anterior', async () => {
  const viejo = cierre({ classroomName: 'Aula revocada noviembre', title: 'Entrega revocada noviembre' });
  const diciembre = cierre({ classroomName: 'Aula vigente diciembre', title: 'Entrega vigente diciembre', deadlineAt: '2026-12-01T18:00:00.000Z' });
  const abriendo = deferred(), listaDiciembre = deferred(), navegaciones = [];
  let negado = false;
  const m = montar({
    list: range => range.startDate === '2026-11-30' ? listaDiciembre.promise : pagina(negado ? [] : [viejo]),
    open: () => abriendo.promise,
    props: { onOpen: valor => navegaciones.push(valor) },
  });
  try {
    await m.view.flush();
    pieza(m.view, 'Laterales').props.onItem(viejo);
    await m.view.flush();
    descendants(m.view.tree, node => node.type === 'button' && node.props['aria-label'] === 'Mes siguiente')[0].props.onClick();
    await m.view.flush();
    assert.equal(pieza(m.view, 'MesAgenda').props.month, '2026-12');
    assert.ok(m.lecturas.some(range => range.startDate === '2026-11-30'), 'la grilla de diciembre empieza el lunes 30 de noviembre');
    negado = true;
    abriendo.reject(new AgendaClientError('FORBIDDEN', 403));
    await m.view.flush();
    listaDiciembre.resolve(pagina([diciembre]));
    await m.view.flush();
    assert.deepEqual(navegaciones, []);
    assert.equal(pieza(m.view, 'MesAgenda').props.month, '2026-12');
    assert.deepEqual(pieza(m.view, 'MesAgenda').props.items.map(item => item.id), [diciembre.id], 'noviembre no reemplaza a diciembre');
    const html = m.html();
    assert.ok(html.includes(diciembre.title)); assert.match(html, /role="alert"/);
    assert.ok(!html.includes(viejo.title)); assert.ok(!html.includes(viejo.classroomName));
  } finally { m.close(); }
});

test('una lectura fallida del calendario se ve como error y se puede reintentar', async () => {
  let lecturas = 0;
  const m = montar({ list: () => { if (++lecturas <= 2) throw Error('Error sintético'); return pagina([]); } });
  try {
    await m.view.flush();
    assert.equal(pieza(m.view, 'MesAgenda'), undefined);
    assert.match(m.html(), /role="alert"><div><h3>Error sintético<\/h3>/);
    pieza(m.view, 'EstadoError').props.onReintentar();
    await m.view.flush();
    assert.ok(pieza(m.view, 'MesAgenda'));
  } finally { m.close(); }
});

test('detalle y editor dejan el calendario montado; cerrar el editor vuelve al mismo detalle', async () => {
  const event = privateEvent();
  const m = montar({ get: async () => event, vista: { month: '2026-10', day, zone: 'UTC' }, hoy: '2026-10-27T12:00:00.000Z' });
  try {
    await m.view.flush();
    pieza(m.view, 'MesAgenda').props.onDia(day);
    await m.view.flush();
    pieza(m.view, 'DiaCompleto').props.onEvento({ kind: 'PRIVATE_EVENT', occurrenceId: `${event.id}:${day}`, occurrenceDate: day, event });
    await m.view.flush();
    assert.ok(pieza(m.view, 'MesAgenda'));
    assert.equal(pieza(m.view, 'DetalleEvento').props.occurrenceDate, day);
    pieza(m.view, 'DetalleEvento').props.onEdit('series');
    await m.view.flush();
    assert.equal(pieza(m.view, 'DetalleEvento'), undefined);
    assert.equal(pieza(m.view, 'EditorEvento').props.initialScope, 'series');
    pieza(m.view, 'EditorEvento').props.onClose();
    await m.view.flush();
    assert.equal(pieza(m.view, 'DetalleEvento').props.event.id, event.id);
    pieza(m.view, 'DetalleEvento').props.onBack();
    await m.view.flush();
    assert.equal(pieza(m.view, 'DetalleEvento'), undefined);
    assert.ok(pieza(m.view, 'MesAgenda'));
  } finally { m.close(); }
});

test('el editor abierto sobrevive a un refresco de la pantalla que lo contiene', async () => {
  const { useState } = await import('react');
  let refrescar;
  const api = { async list() { return pagina([]); } };
  const antes = { window: globalThis.window, storage: globalThis.sessionStorage };
  globalThis.window = new EventTarget();
  globalThis.sessionStorage = { getItem: () => null, setItem() {} };
  const view = hookView(() => { const [n, setN] = useState(0); refrescar = () => setN(n + 1); return AgendaRediseno({ api, onOpen() {}, onEventSelected() {} }); }, {});
  try {
    await view.flush();
    await pulsar(view, 'Crear evento');
    assert.ok(pieza(view, 'EditorEvento'));
    refrescar();
    await view.flush();
    assert.ok(pieza(view, 'EditorEvento'), 'un refresco ajeno no cierra un evento sin guardar');
  } finally { view.close(); globalThis.window = antes.window; globalThis.sessionStorage = antes.storage; }
});

test('crear lleva al mes de la fecha guardada y lee sólo ese rango; el aviso se mantiene aunque falle la lectura', async () => {
  let falla = false;
  const m = montar({ list: () => { if (falla) throw Error('Consulta no disponible'); return pagina([]); }, vista: { month: '2026-10', day, zone }, hoy: '2026-10-27T12:00:00.000Z' });
  try {
    await m.view.flush();
    await pulsar(m.view, 'Crear evento');
    const antes = m.lecturas.length;
    const event = privateEvent({ schedule: { kind: 'TIMED', timeZone: 'Asia/Tokyo', startLocal: '2026-12-01T00:30', endLocal: '2026-12-01T01:30' } });
    pieza(m.view, 'EditorEvento').props.onSaved({ kind: 'saved', mode: 'created', event });
    await m.view.flush();
    assert.equal(pieza(m.view, 'EditorEvento'), undefined);
    assert.equal(pieza(m.view, 'MesAgenda').props.month, '2026-11');
    assert.equal(pieza(m.view, 'MesAgenda').props.day, '2026-11-30', 'la fecha se pasa a la zona de la agenda');
    assert.deepEqual(m.lecturas.slice(antes).filter(range => range.startDate !== '2026-10-27'),
      [{ startDate: '2026-10-26', endDateExclusive: '2026-12-07', timeZone: zone }], 'sólo se lee el mes nuevo');
    assert.match(m.html(), /role="status">Evento creado\./);
    assert.ok(boton(m.view, 'Ver evento'));
    falla = true;
    await pulsar(m.view, 'Crear evento');
    pieza(m.view, 'EditorEvento').props.onSaved({ kind: 'saved', mode: 'created', event: privateEvent() });
    await m.view.flush();
    const html = m.html();
    assert.match(html, /role="status">Evento creado\./);
    assert.match(html, /role="alert"><div><h3>Consulta no disponible/);
    assert.doesNotMatch(html, /Evento creado\. No pudimos/);
  } finally { m.close(); }
});

test('una serie actualizada conserva la fecha elegida hasta «Ver inicio de la serie»; eliminar avisa sin ofrecer ver', async () => {
  const m = montar({ vista: { month: '2026-10', day, zone }, hoy: '2026-10-27T12:00:00.000Z' });
  try {
    await m.view.flush();
    await pulsar(m.view, 'Crear evento');
    const event = privateEvent({ schedule: { kind: 'ALL_DAY', startDate: '2026-09-01', endDateExclusive: '2026-09-02' }, repeat: { kind: 'WEEKLY', untilDate: '2026-12-01' } });
    pieza(m.view, 'EditorEvento').props.onSaved({ kind: 'saved', mode: 'updated', event });
    await m.view.flush();
    assert.equal(pieza(m.view, 'MesAgenda').props.day, day);
    await pulsar(m.view, 'Ver inicio de la serie');
    assert.equal(pieza(m.view, 'MesAgenda').props.day, '2026-09-01');
    await pulsar(m.view, 'Crear evento');
    pieza(m.view, 'EditorEvento').props.onSaved({ kind: 'removed', id: event.id });
    await m.view.flush();
    assert.match(m.html(), /role="status">[^<]*eliminad/i);
    assert.equal(descendants(m.view.tree, node => esBoton(node) && /^Ver /.test(text(node.props.children))).length, 0);
  } finally { m.close(); }
});

// «Avisos que no empujan» (maqueta): dentro del armazón, la confirmación sale en el aviso común, arriba a la derecha,
// con «Ver evento» como acción, y el calendario no se mueve. Sin proveedor (pantalla suelta) sigue en la página.
test('guardar o eliminar un evento avisa arriba a la derecha sin empujar el calendario', async () => {
  const avisos = [];
  const ui = componentWithPorts('apps/shared-ui/rediseno/index.ts', {});
  const { AgendaRediseno: ConAvisos } = componentWithPorts('apps/web/src/features/agenda/rediseno/AgendaRediseno.tsx', {
    '../../../../../shared-ui/rediseno/index.ts': { ...ui, useAvisosSiHay: () => aviso => avisos.push(aviso) },
  });
  const m = montar({ vista: { month: '2026-10', day, zone }, hoy: '2026-10-27T12:00:00.000Z', Componente: ConAvisos });
  try {
    await m.view.flush();
    await pulsar(m.view, 'Crear evento');
    const event = privateEvent({ schedule: { kind: 'ALL_DAY', startDate: '2026-09-01', endDateExclusive: '2026-09-02' }, repeat: { kind: 'WEEKLY', untilDate: '2026-12-01' } });
    pieza(m.view, 'EditorEvento').props.onSaved({ kind: 'saved', mode: 'updated', event });
    await m.view.flush();
    assert.equal(avisos.length, 1);
    assert.equal(avisos[0].tipo, 'ok');
    assert.equal(avisos[0].titulo, 'Cambios guardados.');
    assert.equal(avisos[0].accion.label, 'Ver inicio de la serie');
    assert.doesNotMatch(m.html(), /fmr-ag-aviso/, 'la confirmación no ocupa lugar en la página');
    avisos[0].accion.fn();
    await m.view.flush();
    assert.equal(pieza(m.view, 'MesAgenda').props.day, '2026-09-01', 'la acción del aviso lleva al evento');
    await pulsar(m.view, 'Crear evento');
    pieza(m.view, 'EditorEvento').props.onSaved({ kind: 'removed', id: event.id });
    await m.view.flush();
    assert.equal(avisos.length, 2);
    assert.match(avisos[1].titulo, /eliminad/i);
    assert.equal(avisos[1].accion, undefined, 'eliminar no ofrece ver ni deshacer (decisión de 12a.2)');
    assert.doesNotMatch(m.html(), /fmr-ag-aviso/);
  } finally { m.close(); }
});

// Terminación (TASK-005): el editor resume la repetición en una frase, como la maqueta, y sus listas usan el desplegable del rediseño.
test('el editor resume la serie en una frase y no usa listas nativas', () => {
  const base = { ...agenda.eventDraft(undefined, day, zone), title: 'Plan', startTime: '10:00', endTime: '11:00' };
  const html = draft => renderToStaticMarkup(CamposEvento({ draft, issues: [], onChange() {} }));
  assert.doesNotMatch(html(base), /<select/, 'sin <select> nativo');
  assert.match(html({ ...base, weekly: true, frequency: 'WEEKLY', until: '2026-12-29' }), /Todos los martes, hasta el 29 de diciembre, de 10:00 a 11:00\./);
  assert.match(html({ ...base, weekly: true, frequency: 'MONTHLY_WEEKDAY', until: '2027-03-30' }), /El cuarto martes de cada mes, hasta el 30 de marzo, de 10:00 a 11:00\./);
  assert.match(html({ ...base, allDay: true, weekly: true, frequency: 'DAILY', until: '2026-11-05' }), /Todos los días, hasta el 5 de noviembre\./);
  assert.doesNotMatch(html(base), /hasta el/, 'sin repetición no hay frase');
});
