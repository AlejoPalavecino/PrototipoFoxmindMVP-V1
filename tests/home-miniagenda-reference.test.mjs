import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const room = { id: 'room-1', name: 'Matemática', division: '3 A', subject: 'Matemática', role: 'student', coverKey: 'blue', archived: false, timeZone: 'UTC' };
const timed = { id: 'event-1', title: 'Clase especial', source: 'ACADEMIC_DEADLINE', startAt: '2026-10-26T01:30:00.000Z', date: '2026-10-26', timeZone: 'UTC', allDay: false, classroom: room, target: { kind: 'activity', classroomId: 'room-1', activityId: 'activity-1' } };
const allDay = { ...timed, id: 'event-2', title: 'Jornada completa', source: 'PRIVATE_EVENT', startAt: null, date: '2026-10-26', allDay: true, classroom: null, target: { kind: 'private-event', eventId: 'event-2', occurrenceId: 'occ-2', date: '2026-10-26' } };

function walk(value) {
  if (Array.isArray(value)) return value.flatMap(walk);
  if (value == null || typeof value === 'boolean') return [];
  if (typeof value !== 'object') return [value];
  if (typeof value.type === 'function') return walk(value.type(value.props));
  return [value, ...walk(value.props?.children)];
}
const textOf = nodes => nodes.filter(node => typeof node === 'string' || typeof node === 'number').join(' ');

test('Agenda time converts timed events across zones and preserves all-day labels', () => {
  const { homeAgendaTime } = loadTsModule('apps/web/src/features/home/model/home-presentation.ts');
  assert.equal(homeAgendaTime(timed, 'America/Argentina/Buenos_Aires'), '22:30');
  assert.equal(homeAgendaTime(timed, 'UTC'), '01:30');
  for (const zone of ['America/Argentina/Buenos_Aires', 'Pacific/Kiritimati']) {
    assert.equal(homeAgendaTime(allDay, zone), 'Todo el día');
  }
});
