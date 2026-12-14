// Corte 12, parte 12d (AG-3): «De lunes a viernes», «el n-ésimo día de la semana de cada mes» y «Personalizado», con
// final obligatorio y un máximo de 53 fechas, en el dominio, el editor, el detalle y los avisos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { day, privateEvent, zone } from './agenda-event-form-helpers.test.mjs';

const agenda = loadTsModule('src/core/domain/agenda/index.ts');
const { eventDraft, draftPayload, draftRepeat } = loadTsModule('apps/web/src/features/agenda/event-editor/event-draft.ts');
const { repeatPreview, draftSummary } = loadTsModule('apps/web/src/features/agenda/event-editor/event-summary.ts');
const { validateDraft } = loadTsModule('apps/web/src/features/agenda/event-editor/event-validation.ts');
const { CamposEvento, opcionesRepeticion } = loadTsModule('apps/web/src/features/agenda/event-editor/CamposEvento.tsx');
const { fraseSerie, fraseRepeticion } = loadTsModule('apps/web/src/features/agenda/model/modelo.ts');
const { DetalleEvento } = loadTsModule('apps/web/src/features/agenda/calendar/DetalleEvento.tsx');

const rechaza = (fn) => assert.throws(fn, error => error.code === 'INVALID_INPUT');
const fechas = (start, repeat) => agenda.agendaRepeatDates(start, repeat);
const evento = (start, repeat) => ({ title: 'Serie', description: '', category: 'CLASS', repeat,
  schedule: { kind: 'TIMED', timeZone: zone, startLocal: `${start}T09:00`, endLocal: `${start}T10:00` } });

test('de lunes a viernes salta el fin de semana, empieza un día hábil y llega a 53 fechas', () => {
  // Jueves 3 de diciembre de 2026.
  assert.deepEqual(fechas('2026-12-03', { kind: 'WEEKDAYS', untilDate: '2026-12-08' }), ['2026-12-03', '2026-12-04', '2026-12-07', '2026-12-08']);
  rechaza(() => fechas('2026-12-05', { kind: 'WEEKDAYS', untilDate: '2026-12-10' }));
  // Desde el lunes 7, la fecha 53 es el miércoles 17 de febrero; el jueves 18 sería la 54.
  assert.equal(fechas('2026-12-07', { kind: 'WEEKDAYS', untilDate: '2027-02-17' }).length, 53);
  rechaza(() => fechas('2026-12-07', { kind: 'WEEKDAYS', untilDate: '2027-02-18' }));
  assert.equal(fechas('2026-12-07', { kind: 'WEEKDAYS', untilDate: '2027-02-17' }).at(-1), '2027-02-17');
});

test('el n-ésimo día de la semana sigue la semana del inicio y omite los meses sin un quinto', () => {
  // Segundo martes: 8 de diciembre de 2026, 12 de enero y 9 de febrero de 2027.
  assert.deepEqual(fechas('2026-12-08', { kind: 'MONTHLY_WEEKDAY', untilDate: '2027-02-28' }), ['2026-12-08', '2027-01-12', '2027-02-09']);
  // Quinto martes, 29 de diciembre de 2026: el siguiente es el 30 de marzo de 2027.
  assert.deepEqual(fechas('2026-12-29', { kind: 'MONTHLY_WEEKDAY', untilDate: '2027-06-30' }), ['2026-12-29', '2027-03-30', '2027-06-29']);
  assert.equal(agenda.agendaWeekOfMonth('2026-12-29'), 5);
  assert.equal(agenda.agendaWeekday('2026-12-29'), 2);
});

test('el n-ésimo día de la semana respeta 53 fechas y cinco años', () => {
  assert.equal(fechas('2026-12-01', { kind: 'MONTHLY_WEEKDAY', untilDate: '2031-04-30' }).length, 53);
  rechaza(() => fechas('2026-12-01', { kind: 'MONTHLY_WEEKDAY', untilDate: '2031-05-06' }));
  rechaza(() => fechas('2026-12-29', { kind: 'MONTHLY_WEEKDAY', untilDate: '2031-12-29' }));
  assert.ok(fechas('2026-12-29', { kind: 'MONTHLY_WEEKDAY', untilDate: '2031-12-28' }).length < 53);
});

test('«Personalizado» repite los días elegidos, incluye el inicio y respeta el máximo', () => {
  assert.deepEqual(fechas('2026-12-02', { kind: 'CUSTOM', untilDate: '2026-12-11', weekdays: [1, 3, 5] }),
    ['2026-12-02', '2026-12-04', '2026-12-07', '2026-12-09', '2026-12-11']);
  rechaza(() => fechas('2026-12-02', { kind: 'CUSTOM', untilDate: '2026-12-11', weekdays: [1, 5] }));
  assert.equal(fechas('2026-12-06', { kind: 'CUSTOM', untilDate: '2027-12-05', weekdays: [7] }).length, 53);
  rechaza(() => fechas('2026-12-06', { kind: 'CUSTOM', untilDate: '2027-12-12', weekdays: [7] }));
});

test('el contrato acepta los días sólo en «Personalizado», en orden, sin repetir y de 1 a 7', () => {
  const ok = agenda.parseAgendaEvent(evento('2026-12-02', { kind: 'CUSTOM', untilDate: '2026-12-11', weekdays: [1, 3, 5] }));
  assert.deepEqual(ok.repeat, { kind: 'CUSTOM', untilDate: '2026-12-11', weekdays: [1, 3, 5] });
  for (const weekdays of [[], [3, 1], [3, 3], [0, 3], [3, 8], [3.5], ['3'], [1, 2, 3, 4, 5, 6, 7, 1], undefined])
    rechaza(() => agenda.parseAgendaEvent(evento('2026-12-02', { kind: 'CUSTOM', untilDate: '2026-12-11', weekdays })));
  rechaza(() => agenda.parseAgendaEvent(evento('2026-12-02', { kind: 'WEEKDAYS', untilDate: '2026-12-11', weekdays: [3] })));
  rechaza(() => agenda.parseAgendaEvent(evento('2026-12-02', { kind: 'YEARLY', untilDate: '2026-12-11' })));
  for (const kind of ['WEEKDAYS', 'MONTHLY_WEEKDAY'])
    assert.deepEqual(agenda.parseAgendaEvent(evento('2026-12-02', { kind, untilDate: '2026-12-31' })).repeat, { kind, untilDate: '2026-12-31' });
});

test('las fechas de la serie, las fechas cambiadas y los avisos siguen el patrón nuevo', () => {
  const serie = { ...agenda.parseAgendaEvent({ ...evento('2026-12-02', { kind: 'CUSTOM', untilDate: '2026-12-09', weekdays: [3, 5] }),
    reminder: { minutes: 60 } }), id: '00000000-0000-4000-8000-000000000001', revision: '1',
    createdAt: '2026-11-01T00:00:00.000Z', updatedAt: '2026-11-01T00:00:00.000Z', exceptions: [{ date: '2026-12-04', replacement: null }] };
  const rango = { startDate: '2026-12-01', endDateExclusive: '2026-12-15', timeZone: zone };
  assert.deepEqual(agenda.expandAgendaEvent(serie, rango).map(item => item.occurrenceDate), ['2026-12-02', '2026-12-09']);
  const avisos = agenda.agendaEventNotices(serie, '2026-12-31T00:00:00.000Z');
  assert.equal(avisos.length, 2, 'un aviso por fecha que queda, sin la cancelada');
});

test('el editor ofrece las siete repeticiones con la frase de la maqueta y oculta «De lunes a viernes» un fin de semana', () => {
  assert.deepEqual(opcionesRepeticion('2026-12-08').map(opcion => opcion.label), ['No se repite', 'Todos los días', 'De lunes a viernes',
    'Todas las semanas, los martes', 'Todos los meses, el día 8', 'Todos los meses, el segundo martes', 'Personalizado: elegís los días']);
  assert.equal(opcionesRepeticion('2026-12-05').some(opcion => opcion.value === 'WEEKDAYS'), false);
  assert.equal(opcionesRepeticion('2026-12-05').find(opcion => opcion.value === 'WEEKLY').label, 'Todas las semanas, los sábados');
  assert.equal(opcionesRepeticion('2026-12-31').find(opcion => opcion.value === 'MONTHLY_WEEKDAY').label, 'Todos los meses, el quinto jueves');
});

test('«Personalizado» muestra «Qué días» con el inicio fijo y suma el inicio al guardar', () => {
  const borrador = { ...eventDraft(undefined, '2026-12-02', zone), title: 'Gimnasia', weekly: true, frequency: 'CUSTOM', weekdays: [5], until: '2026-12-11' };
  assert.deepEqual(draftRepeat(borrador), { kind: 'CUSTOM', untilDate: '2026-12-11', weekdays: [3, 5] });
  assert.deepEqual(draftPayload(borrador).repeat, { kind: 'CUSTOM', untilDate: '2026-12-11', weekdays: [3, 5] });
  assert.equal(repeatPreview(borrador).count, 4);
  assert.match(draftSummary(borrador), /Días elegidos: 4 eventos/);
  const html = renderToStaticMarkup(createElement(CamposEvento, { draft: borrador, onChange() {}, issues: [] }));
  assert.match(html, /<legend>Qué días<\/legend>/);
  assert.match(html, /aria-pressed="true" aria-label="Miércoles" title="Miércoles: el día del inicio" disabled=""/);
  assert.match(html, /aria-pressed="true" aria-label="Viernes"/);
  assert.match(html, /aria-pressed="false" aria-label="Lunes"/);
  assert.match(html, /El día del inicio siempre se incluye\./);
  assert.match(html, /4 fechas/);
  // Un toque suma o quita un día; el del inicio no se puede quitar.
  let cambiado;
  const campos = CamposEvento({ draft: borrador, onChange: valor => { cambiado = valor; }, issues: [] });
  const dias = buscar(campos, nodo => nodo.type?.name === 'DiasSemana')[0];
  const botones = buscar(dias.type(dias.props), nodo => nodo.type === 'button');
  botones[0].props.onClick();
  assert.deepEqual(cambiado.weekdays, [1, 3, 5]);
  botones[4].props.onClick();
  assert.deepEqual(cambiado.weekdays, [3]);
  assert.equal(botones[2].props.disabled, true);
  // Al volver a abrir la serie se recuperan los días.
  const guardado = privateEvent({ schedule: { kind: 'TIMED', timeZone: zone, startLocal: '2026-12-02T09:00', endLocal: '2026-12-02T10:00' },
    repeat: { kind: 'CUSTOM', untilDate: '2026-12-11', weekdays: [3, 5] } });
  const reabierto = eventDraft(guardado, day, zone);
  assert.equal(reabierto.frequency, 'CUSTOM');
  assert.deepEqual(reabierto.weekdays, [3, 5]);
});

test('«De lunes a viernes» con un inicio de fin de semana pide cambiar la fecha, sin hablar del máximo', () => {
  const borrador = { ...eventDraft(undefined, '2026-12-05', zone), title: 'Guardia', weekly: true, frequency: 'WEEKDAYS', until: '2026-12-11' };
  const resultado = validateDraft(borrador);
  assert.equal(resultado.ok, false);
  assert.deepEqual(resultado.issues.map(issue => issue.field), ['startDate']);
  assert.match(resultado.issues[0].message, /empieza un día hábil/);
  assert.equal(repeatPreview(borrador), null);
  const habil = validateDraft({ ...borrador, startDate: '2026-12-07', endDate: '2026-12-07' });
  assert.equal(habil.ok, true);
  assert.deepEqual(habil.payload.repeat, { kind: 'WEEKDAYS', untilDate: '2026-12-11' });
  const larga = validateDraft({ ...borrador, startDate: '2026-12-07', endDate: '2026-12-07', until: '2027-03-01' });
  assert.deepEqual(larga.issues.map(issue => issue.field), ['until']);
});

test('la frase de cada serie, en el día completo y en el detalle', () => {
  assert.equal(fraseSerie({ kind: 'WEEKDAYS', untilDate: '2026-12-31' }, '2026-12-07'), 'De lunes a viernes');
  assert.equal(fraseSerie({ kind: 'MONTHLY_WEEKDAY', untilDate: '2027-05-31' }, '2026-12-08'), 'El segundo martes de cada mes');
  assert.equal(fraseSerie({ kind: 'CUSTOM', untilDate: '2026-12-31', weekdays: [1, 3, 5] }, '2026-12-07'), 'Los lunes, miércoles y viernes');
  assert.equal(fraseSerie({ kind: 'CUSTOM', untilDate: '2026-12-31', weekdays: [6] }, '2026-12-05'), 'Los sábados');
  const ocurrencia = { kind: 'PRIVATE_EVENT', occurrenceId: 'x:2027-01-12', occurrenceDate: '2027-01-12', startDate: '2027-01-12',
    endDateExclusive: '2027-01-13', startAt: null, endAt: null,
    event: privateEvent({ schedule: { kind: 'ALL_DAY', startDate: '2027-01-12', endDateExclusive: '2027-01-13' },
      repeat: { kind: 'MONTHLY_WEEKDAY', untilDate: '2027-05-31' } }) };
  assert.equal(fraseRepeticion(ocurrencia), 'El segundo martes de cada mes, hasta el 31 de mayo');
  const serie = privateEvent({ schedule: { kind: 'TIMED', timeZone: zone, startLocal: '2026-12-02T09:00', endLocal: '2026-12-02T10:00' },
    repeat: { kind: 'CUSTOM', untilDate: '2026-12-11', weekdays: [3, 5] } });
  const html = renderToStaticMarkup(createElement(DetalleEvento, { event: serie, api: {}, occurrenceDate: '2026-12-02',
    onBack() {}, onEdit() {}, onRemoved() {} }));
  assert.match(html, /<dt>Se repite<\/dt><dd>Los miércoles y viernes, hasta el /);
});

test('la migración agrega la columna y amplía los CHECK sin reescribir filas', () => {
  const sql = readFileSync('prisma/migrations/202612100003_agenda_repeat_patterns/migration.sql', 'utf8');
  assert.match(sql, /ADD COLUMN repeat_weekdays smallint\[\];/);
  assert.match(sql, /'WEEKDAYS', 'MONTHLY_WEEKDAY', 'CUSTOM'\)\) NOT VALID;/);
  assert.match(sql, /VALIDATE CONSTRAINT agenda_event_repeat;/);
  assert.doesNotMatch(sql, /\bUPDATE\b|\bDELETE\b/);
});

function buscar(nodo, condicion, encontrados = []) {
  if (Array.isArray(nodo)) { for (const hijo of nodo) buscar(hijo, condicion, encontrados); return encontrados; }
  if (!nodo || typeof nodo !== 'object') return encontrados;
  if (condicion(nodo)) encontrados.push(nodo);
  if (nodo.props) buscar(nodo.props.children, condicion, encontrados);
  return encontrados;
}
