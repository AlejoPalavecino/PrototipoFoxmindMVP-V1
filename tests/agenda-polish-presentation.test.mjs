import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const presentation = () => loadTsModule('apps/web/src/features/agenda/model/agenda-presentation.ts');

test('deadline tile and clock use the supplied classroom zone across midnight, month and year', () => {
  const { deadlineParts } = presentation();
  assert.deepEqual(deadlineParts('2026-10-27T01:00:00Z', 'America/Argentina/Buenos_Aires'), { day: '26', month: 'OCT', time: '22:00' });
  assert.deepEqual(deadlineParts('2027-01-01T01:05:00Z', 'America/Argentina/Buenos_Aires'), { day: '31', month: 'DIC', time: '22:05' });
  assert.deepEqual(deadlineParts('2026-12-31T15:00:00Z', 'Asia/Tokyo'), { day: '1', month: 'ENE', time: '00:00' });
  assert.deepEqual(deadlineParts('2026-10-27T01:00:00Z', 'UTC'), { day: '27', month: 'OCT', time: '01:00' });
});

test('all-day event label never converts absent instants or a viewer zone', () => {
  const { eventTimeLabel } = presentation();
  const item = { kind: 'PRIVATE_EVENT', startAt: null, endAt: null, startDate: '2026-10-28', endDateExclusive: '2026-10-29', event: { schedule: { kind: 'ALL_DAY' } } };
  assert.equal(eventTimeLabel(item), 'Día completo');
});

test('timed event clock uses saved schedule zone and includes both local dates for multi-day events', () => {
  const { eventTimeLabel } = presentation();
  const occurrence = { kind: 'PRIVATE_EVENT', startAt: '2026-10-28T12:00:00Z', endAt: '2026-10-28T13:00:00Z', event: { schedule: { kind: 'TIMED', timeZone: 'America/Argentina/Buenos_Aires' } } };
  const before = JSON.stringify(occurrence);
  assert.equal(eventTimeLabel(occurrence), '09:00 – 10:00');
  assert.equal(JSON.stringify(occurrence), before, 'Formatting must not mutate the projection');
  assert.equal(eventTimeLabel({ ...occurrence, endAt: '2026-10-29T13:00:00Z' }), '28 oct, 09:00 – 29 oct, 10:00');
  assert.equal(eventTimeLabel({ ...occurrence, startAt: '2026-12-31T23:00:00Z', endAt: '2027-01-01T04:00:00Z' }), '31 dic, 20:00 – 1 ene, 01:00');
});
