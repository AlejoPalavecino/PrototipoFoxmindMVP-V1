import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { supportPriority } from '../apps/api/src/modules/grading/domain/teacher-support-policy.ts';
import { sharedStudyGroup, sharedStudySignal, SHARED_STUDY_GROUP_MINIMUM } from '../apps/api/src/modules/grading/domain/shared-study-signal.ts';
import { TeacherSupportService } from '../apps/api/src/modules/grading/progress/application/teacher-support.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const room = 'a1111111-1111-4111-8111-111111111111';
const ada = 'b2222222-2222-4222-8222-222222222222';
const bruno = 'b3333333-3333-4333-8333-333333333333';
const topic = (title, state, extra = {}) => ({ title, state, errorTypes: [], persistent: false, ...extra });
const folder = (topics, extra = {}) => ({ folderName: 'Óptica', topics, practices: 4, lastPracticeAt: '2026-12-02T10:00:00.000Z', sharedAt: '2026-11-20T10:00:00.000Z', ...extra });
const persistent = topic('Refracción', 'STRUGGLING', { persistent: true, strugglingSince: '2026-11-22T10:00:00.000Z', errorTypes: ['CONCEPT'] });

test('D5.1: lo compartido sube un nivel como máximo y por sí solo nunca llega a alta', () => {
  const base = { oldestDays: 0, recentDelivered: 0, persistentStudy: true };
  assert.equal(supportPriority({ ...base, pendingCount: 0 }), 'medium');
  assert.equal(supportPriority({ ...base, pendingCount: 0, recentDelivered: 3 }), 'medium');
  assert.equal(supportPriority({ ...base, pendingCount: 1 }), 'high');
  assert.equal(supportPriority({ ...base, pendingCount: 2 }), 'high');
  // Sin señal, ni compartir ni dejar de compartir cambia nada.
  assert.equal(supportPriority({ ...base, persistentStudy: false, pendingCount: 0, recentDelivered: 3 }), 'low');
  assert.equal(supportPriority({ pendingCount: 0, oldestDays: 0, recentDelivered: 0 }), 'insufficient');
});

test('D5.1: sólo cuenta un tema que sigue costando con persistencia; al mejorar, la señal se retira', () => {
  assert.equal(sharedStudySignal([]), null);
  assert.equal(sharedStudySignal([folder([topic('Refracción', 'STRUGGLING'), topic('Lentes', 'TO_REVIEW')])]), null);
  assert.equal(sharedStudySignal([folder([{ ...persistent, state: 'ON_TRACK' }])]), null);
  const later = { ...persistent, strugglingSince: '2026-11-25T10:00:00.000Z' };
  assert.deepEqual(sharedStudySignal([folder([later]), folder([persistent, topic('Sombras', 'STRUGGLING')])]),
    { topics: [{ title: 'Refracción', since: '2026-11-22T10:00:00.000Z' }] });
});

test('D5: el grupo aparece con tres estudiantes que comparten, sin nombres y contando a cada uno una vez', () => {
  assert.equal(SHARED_STUDY_GROUP_MINIMUM, 3);
  const entry = (studentId, topics) => ({ classroomId: room, studentId, progress: folder(topics) });
  const two = [entry(ada, [persistent]), entry(bruno, [persistent])];
  assert.equal(sharedStudyGroup(two), null);
  const group = sharedStudyGroup([...two, entry(ada, [persistent, topic('Lentes', 'STRUGGLING')]), entry('c', [topic('Lentes', 'STRUGGLING'), topic('Sombras', 'TO_REVIEW')])]);
  assert.deepEqual(group, { sharingStudents: 3, topics: [{ title: 'Lentes', students: 2 }, { title: 'Refracción', students: 2 }] });
  assert.ok(!JSON.stringify(group).includes(ada));
});

function service(shared, calls = []) {
  return new TeacherSupportService({
    run: async (_request, _write, read) => read({}, { id: 'teacher', account_role: 'teacher' }),
    classroom: async () => ({ archived_at: null }),
  }, {
    evaluationTime: async () => new Date('2026-12-03T12:00:00Z'),
    classrooms: async () => [{ id: room, name: 'Física', division: 'A', coverKey: 'x' }],
    facts: async (_tx, _teacher, _rooms, studentId) => [ada, bruno].filter(id => !studentId || id === studentId).map(id => ({
      classroomId: room, classroomName: 'Física', studentId: id, firstName: id === ada ? 'Ada' : 'Bruno', lastName: 'Ejemplo',
      timeZone: 'UTC', pending: [], expected: 2, delivered: 2, oldestDays: 0 })),
    grades: async () => [],
  }, async () => [], shared && (async (_tx, audience, now) => { calls.push({ audience, now: now.toISOString() }); return shared; }));
}

test('D5.1: el semáforo y la ficha usan sólo lo que el estudiante comparte con ese docente', async () => {
  const calls = [];
  const support = service([{ classroomId: room, studentId: ada, progress: folder([persistent, topic('Lentes', 'TO_REVIEW')]) }], calls);
  const list = await support.listTeacherSupport({}, { classroomId: null, page: 1, roster: true });
  assert.deepEqual(calls[0], { audience: { teacherId: 'teacher', classroomIds: [room] }, now: '2026-12-03T12:00:00.000Z' });
  const byName = Object.fromEntries(list.items.map(item => [item.firstName, item]));
  assert.equal(byName.Ada.priority, 'medium');
  assert.equal(byName.Ada.sharedStudySignal, true);
  assert.equal(byName.Bruno.priority, 'low');
  assert.ok(!('sharedStudySignal' in byName.Bruno));
  assert.deepEqual(list.counts, { high: 0, medium: 1, low: 1 });
  const record = await support.getTeacherSupport({}, room, ada);
  assert.deepEqual(calls.at(-1).audience, { teacherId: 'teacher', classroomIds: [room], studentId: ada });
  assert.equal(record.sharedStudy.folders.length, 1);
  assert.deepEqual(record.sharedStudy.signal, { topics: [{ title: 'Refracción', since: '2026-11-22T10:00:00.000Z' }] });
  const other = await support.getTeacherSupport({}, room, bruno);
  assert.deepEqual(other.sharedStudy, { folders: [], signal: null });
  // Sin el lector, nadie comparte y el color sigue la regla de entregas.
  const plain = await service(undefined).getTeacherSupport({}, room, ada);
  assert.deepEqual(plain.sharedStudy, { folders: [], signal: null });
  assert.equal(plain.priority, 'low');
});

test('D5: Progreso del aula agrega «Temas que le cuestan al grupo» sólo para el docente', async () => {
  const { ProgressService } = await import('../apps/api/src/modules/grading/progress/application/progress.ts');
  const reads = [];
  const repository = {
    students: async () => [], progressRows: async () => [], topics: async () => [{ total: 0, taught: 0 }], units: async () => [],
    sharedStudy: async (_tx, audience) => { reads.push(audience); return ['x', 'y', 'z'].map(studentId => ({ classroomId: room, studentId, progress: folder([persistent]) })); },
  };
  const progress = (teacher) => new ProgressService({
    run: async (_request, _write, read) => read({}, { id: teacher ? 'teacher' : ada, account_role: teacher ? 'teacher' : 'student' }),
    classroom: async () => ({ revision: 1n, archived_at: null, teacher_id: 'teacher' }), ports: {},
  }, repository);
  const view = await progress(true).getProgress({}, room);
  assert.deepEqual(view.studyGroup, { sharingStudents: 3, topics: [{ title: 'Refracción', students: 3 }] });
  assert.deepEqual(reads, [{ teacherId: 'teacher', classroomIds: [room] }]);
  const own = await progress(false).getProgress({}, room).catch(error => error);
  assert.ok(!('studyGroup' in own));
  assert.equal(reads.length, 1);
});

test('D5: la ficha muestra «Estudio compartido» y explica el color; Progreso muestra el grupo', async () => {
  const { SharedStudyBlock, SharedStudySignalNote } = loadTsModule('apps/web/src/features/teacher-support/SharedStudyBlock.tsx');
  const { SharedStudyGroupPanel } = loadTsModule('apps/web/src/features/grading/progress/SharedStudyGroupPanel.tsx');
  const { supportReason } = loadTsModule('apps/web/src/features/teacher-support/SupportPriority.tsx');
  const record = { timeZone: 'UTC', sharedStudy: { folders: [folder([persistent, topic('Lentes', 'TO_REVIEW'), topic('Luz', 'MASTERED')])],
    signal: { topics: [{ title: 'Refracción', since: '2026-11-22T10:00:00.000Z' }] } } };
  const block = renderToStaticMarkup(createElement(SharedStudyBlock, { record }));
  assert.match(block, /Estudio compartido/);
  assert.match(block, /no es evaluación/i);
  assert.match(block, /Refracción.*Le está costando.*Concepto/s);
  assert.match(block, /Lentes.*Para repasar/s);
  assert.doesNotMatch(block, /Luz/);
  assert.match(block, /4 prácticas/);
  assert.match(renderToStaticMarkup(createElement(SharedStudySignalNote, { record })), /«Refracción» desde el 22 de noviembre/);
  assert.equal(renderToStaticMarkup(createElement(SharedStudyBlock, { record: { timeZone: 'UTC', sharedStudy: { folders: [], signal: null } } })), '');
  assert.equal(supportReason({ priority: 'medium', pending: [], timeZone: 'UTC', sharedStudySignal: true }),
    'Sin entregas pendientes. Además, un tema de su estudio compartido le sigue costando hace una semana o más.');
  const panel = renderToStaticMarkup(createElement(SharedStudyGroupPanel, { group: { sharingStudents: 4, topics: [{ title: 'Refracción', students: 2 }] } }));
  assert.match(panel, /Temas que le cuestan al grupo/);
  assert.match(panel, /Refracción.*2 de 4/s);
  assert.equal(renderToStaticMarkup(createElement(SharedStudyGroupPanel, { group: null })), '');
});
