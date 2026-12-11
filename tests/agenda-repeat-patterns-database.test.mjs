import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 12, parte 12d (AG-3): las repeticiones nuevas en la base migrada, por la API y por Inicio.
const { createAgendaService } = loadTsModule('apps/api/src/modules/agenda/events/application/agenda-service.ts');
const { createAgendaUnitOfWork } = loadTsModule('apps/api/src/bootstrap/agenda-composition.ts');
const { privateHomeEvents } = loadTsModule('apps/api/src/modules/home/dashboard/infrastructure/private-events.ts');

async function owner(query) {
  const id = randomUUID();
  await query(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
    VALUES($1,now(),$2,$2,'Agenda','Fixture','not-a-login',now(),'teacher')`, id, `${id}@example.invalid`);
  return id;
}
const timed = (date, repeat) => ({ title: 'Serie', description: '', category: 'CLASS',
  schedule: { kind: 'TIMED', timeZone: 'America/Argentina/Buenos_Aires', startLocal: `${date}T09:00`, endLocal: `${date}T10:00` }, repeat });
async function rejectsUpdate(query, id, fields, constraint) {
  const entries = Object.entries(fields);
  await query('SAVEPOINT invalid_write');
  await assert.rejects(query(`UPDATE agenda_events SET ${entries.map(([column], i) => `${column}=$${i + 2}`).join(', ')} WHERE id=$1`,
    id, ...entries.map(([, value]) => value)), error => error.code === '23514' && error.constraint === constraint);
  await query('ROLLBACK TO SAVEPOINT invalid_write');
}

test('12d: la base acepta las repeticiones nuevas con sus topes y rechaza días sueltos fuera de «Personalizado»', { timeout: 60000 }, async () => {
  await withAgendaDatabase(async ({ transaction }) => transaction(async ({ database, query }) => {
    const user = await owner(query), id = randomUUID();
    await createAgendaService(createAgendaUnitOfWork(database, async () => user)).put({}, id, timed('2026-11-02', { kind: 'NONE' }));
    const set = (fields) => query(`UPDATE agenda_events SET ${Object.keys(fields).map((column, i) => `${column}=$${i + 2}`).join(', ')} WHERE id=$1 RETURNING id`,
      id, ...Object.values(fields));
    for (const [repeat_kind, lastAllowed, firstRejected] of [
      ['WEEKDAYS', '2027-01-17', '2027-01-18'], // 76 contra 77 días después del inicio
      ['MONTHLY_WEEKDAY', '2031-11-01', '2031-11-02'], // menos de cinco años
    ]) {
      assert.deepEqual(await set({ repeat_kind, repeat_until: lastAllowed, repeat_weekdays: null }), [{ id }]);
      await rejectsUpdate(query, id, { repeat_kind, repeat_until: firstRejected }, 'agenda_event_repeat');
      await rejectsUpdate(query, id, { repeat_kind, repeat_until: lastAllowed, repeat_weekdays: '{1}' }, 'agenda_event_repeat');
    }
    assert.deepEqual(await set({ repeat_kind: 'CUSTOM', repeat_until: '2027-11-07', repeat_weekdays: '{1,3}' }), [{ id }]);
    await rejectsUpdate(query, id, { repeat_until: '2027-11-08' }, 'agenda_event_repeat');
    for (const repeat_weekdays of [null, '{}', '{0}', '{8}', '{1,2,3,4,5,6,7,1}'])
      await rejectsUpdate(query, id, { repeat_weekdays }, 'agenda_event_repeat');
    await rejectsUpdate(query, id, { repeat_kind: 'YEARLY' }, 'agenda_event_repeat');
    assert.deepEqual(await set({ repeat_kind: 'NONE', repeat_until: null, repeat_weekdays: null }), [{ id }]);
  }));
});

test('12d: cada repetición nueva se guarda, se relee, se expande, se edita por fecha y llega a Inicio', { timeout: 60000 }, async () => {
  await withAgendaDatabase(async ({ transaction }) => transaction(async ({ database, query }) => {
    const user = await owner(query), other = await owner(query);
    const make = () => createAgendaService(createAgendaUnitOfWork(database, async (_tx, request) => request.userId));
    const range = { startDate: '2026-12-01', endDateExclusive: '2027-01-01', timeZone: 'America/Argentina/Buenos_Aires' };
    const cases = [
      // Martes 1 de diciembre de 2026: de lunes a viernes hasta el lunes 7 son cinco fechas.
      [{ kind: 'WEEKDAYS', untilDate: '2026-12-07' }, '2026-12-01', ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07']],
      // Primer martes de cada mes.
      [{ kind: 'MONTHLY_WEEKDAY', untilDate: '2027-02-28' }, '2026-12-01', ['2026-12-01'], ['2026-12-01', '2027-01-05', '2027-02-02']],
      // Lunes, miércoles y viernes desde el miércoles 2.
      [{ kind: 'CUSTOM', untilDate: '2026-12-09', weekdays: [1, 3, 5] }, '2026-12-02', ['2026-12-02', '2026-12-04', '2026-12-07', '2026-12-09']],
    ];
    for (const [repeat, start, dates, inicio = dates] of cases) {
      const id = randomUUID(), input = timed(start, repeat);
      const created = (await make().put({ userId: user }, id, input)).event;
      assert.deepEqual(created.repeat, repeat);
      assert.deepEqual((await make().get({ userId: user }, id)).repeat, repeat, `${repeat.kind} se relee igual`);
      const listed = (await make().list({ userId: user }, range)).items.filter(item => item.event?.id === id || item.occurrenceId?.startsWith(id));
      assert.deepEqual(listed.map(item => item.occurrenceDate), dates, `${repeat.kind} se expande en sus fechas`);
      await assert.rejects(make().get({ userId: other }, id), { code: 'FORBIDDEN' });
      const home = await privateHomeEvents({ query }, { userId: user, now: '2026-11-30T12:00:00.000Z' }, range.timeZone);
      assert.deepEqual(home.filter(row => row.item.target.eventId === id).map(row => row.item.target.date), inicio, `${repeat.kind} llega a Inicio`);
      // «Solo este evento» sobre la segunda fecha, si la hay, y una fecha que no es de la serie se rechaza.
      if (dates[1]) {
        const changed = await make().changeOccurrence({ userId: user }, id, dates[1], { revision: created.revision }, true);
        assert.deepEqual(changed.exceptions.map(item => item.date), [dates[1]]);
        await make().remove({ userId: user }, id, { revision: changed.revision });
      } else await make().remove({ userId: user }, id, { revision: created.revision });
    }
    await assert.rejects(make().put({ userId: user }, randomUUID(), timed('2026-12-05', { kind: 'WEEKDAYS', untilDate: '2026-12-10' })),
      { code: 'INVALID_INPUT' }, 'de lunes a viernes no empieza un sábado');
    await assert.rejects(make().put({ userId: user }, randomUUID(), timed('2026-12-02', { kind: 'CUSTOM', untilDate: '2026-12-10', weekdays: [1, 5] })),
      { code: 'INVALID_INPUT' }, 'el día del inicio está entre los elegidos');
    const id = randomUUID(), serie = (await make().put({ userId: user }, id, timed('2026-12-02', { kind: 'CUSTOM', untilDate: '2026-12-09', weekdays: [3, 5] }))).event;
    await assert.rejects(make().changeOccurrence({ userId: user }, id, '2026-12-07', { revision: serie.revision }, true), { code: 'INVALID_INPUT' });
    const weekly = await make().replace({ userId: user }, id, { revision: serie.revision, event: timed('2026-12-02', { kind: 'WEEKLY', untilDate: '2026-12-09' }) });
    assert.deepEqual(weekly.repeat, { kind: 'WEEKLY', untilDate: '2026-12-09' });
    assert.deepEqual(await query('SELECT repeat_weekdays FROM agenda_events WHERE id=$1', id), [{ repeat_weekdays: null }], 'al dejar «Personalizado» se borran los días');
  }));
});
