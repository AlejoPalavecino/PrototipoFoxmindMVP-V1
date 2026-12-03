import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const previousWindow = globalThis.window;
test.before(() => { globalThis.window = { addEventListener() {}, removeEventListener() {} }; });
test.after(() => { globalThis.window = previousWindow; });

const folder = { id: 'folder', name: 'Óptica', subject: 'Física', academicYear: 2026, bannerKey: 'literature', status: 'DRAFT', revision: 'r',
  wizardStep: 3, linkedClassroomId: 'class-a', planFileId: null, planOrigin: { classroomId: 'class-a', classroomRevision: 'a1' },
  units: [{ id: 'unit', title: 'Luz', topics: [{ id: 'topic', title: 'Refracción' }] }] };
const catalog = { classrooms: [{ id: 'class-a', name: 'Física 4°A', academicYear: 2026 }] };
const words = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(words).join('') : node?.props ? words(node.props.children) : '';

function wizard({ shareFails = 0, catalogue = catalog, start = folder } = {}) {
  const calls = [], created = [];
  let state = structuredClone(start), failures = shareFails;
  const client = {
    get: async () => ({ folder: state }),
    update: async (_id, data) => { calls.push(['PATCH', data]); state = { ...state, ...data }; return { folder: state }; },
    command: async () => { throw new Error('sin comandos en esta prueba'); },
    shareProgress: async (id, body) => { calls.push(['SHARE', id, body]); if (failures-- > 0) throw new Error('falló'); return { sharing: null }; },
  };
  const { StudyWizard } = componentWithPorts('apps/web/src/features/study/folders/study-folder-wizard.tsx', { '../api.ts': { createStudyClient: () => client } });
  const view = hookView(StudyWizard, { catalog: catalogue, folder: start, onClose() {}, onCreated(value) { created.push(value.id); } });
  const sharing = () => descendants(view.tree, node => node.type?.name === 'StudyFolderSharing')[0];
  const submit = async () => { descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} }); await view.flush(); };
  return { view, calls, created, sharing, submit };
}

test('D5: al crear una carpeta vinculada, el estudiante puede compartir su estudio; por defecto no se comparte', async () => {
  const quiet = wizard();
  try {
    await quiet.view.flush();
    assert.equal(quiet.sharing().props.room, 'Física 4°A');
    await quiet.submit();
    assert.deepEqual(quiet.calls.map(call => call[0]), ['PATCH']);
    assert.equal(quiet.calls[0][1].status, 'ACTIVE');
    assert.deepEqual(quiet.created, ['folder']);
  } finally { quiet.view.close(); }
  const shared = wizard();
  try {
    await shared.view.flush();
    shared.sharing().props.choice.current = { share: true, age: true };
    await shared.submit();
    assert.deepEqual(shared.calls.map(call => call[0]), ['PATCH', 'SHARE']);
    assert.deepEqual(shared.calls[1], ['SHARE', 'folder', { classroomId: 'class-a', consentVersion: 'study-sharing-v1', ageConfirmed: true }]);
    assert.deepEqual(shared.created, ['folder']);
  } finally { shared.view.close(); }
});

test('D5: sin la declaración de edad no se crea; si compartir falla, reintentar no vuelve a crear la carpeta', async () => {
  const noAge = wizard();
  try {
    await noAge.view.flush();
    noAge.sharing().props.choice.current = { share: true, age: false };
    await noAge.submit();
    assert.equal(noAge.calls.length, 0);
    assert.match(words(noAge.view.tree), /confirmá que tenés 13 años o más/);
  } finally { noAge.view.close(); }
  const flaky = wizard({ shareFails: 1 });
  try {
    await flaky.view.flush();
    flaky.sharing().props.choice.current = { share: true, age: true };
    await flaky.submit();
    assert.deepEqual(flaky.created, []);
    assert.match(words(flaky.view.tree), /Tu carpeta ya está creada, pero no pudimos compartir tu estudio/);
    await flaky.submit();
    assert.deepEqual(flaky.calls.map(call => call[0]), ['PATCH', 'SHARE', 'SHARE']);
    assert.deepEqual(flaky.created, ['folder']);
  } finally { flaky.view.close(); }
});

test('D5: sin aula vinculada o con el aula archivada no se ofrece compartir', async () => {
  for (const options of [{ start: { ...folder, linkedClassroomId: null, planOrigin: undefined } },
    { catalogue: { classrooms: [{ ...catalog.classrooms[0], archived: true }] } }]) {
    const view = wizard(options);
    try { await view.view.flush(); assert.equal(view.sharing(), undefined); } finally { view.view.close(); }
  }
});

test('D5: el paso explica qué se comparte y pide la edad sólo al elegir compartir', () => {
  const { StudyFolderSharing } = loadTsModule('apps/web/src/features/study/folders/wizard/study-folder-sharing.tsx');
  const closed = renderToStaticMarkup(createElement(StudyFolderSharing, { room: 'Física 4°A', choice: { current: { share: false, age: false } } }));
  assert.match(closed, /¿Querés compartir tu estudio con el docente de Física 4°A\?/);
  assert.match(closed, /Qué se comparte y qué queda privado/);
  assert.match(closed, /no se comparten nunca/);
  assert.doesNotMatch(closed, /13 años/);
  const open = renderToStaticMarkup(createElement(StudyFolderSharing, { room: 'Física 4°A', choice: { current: { share: true, age: false } } }));
  assert.match(open, /Tengo 13 años o más/);
});
