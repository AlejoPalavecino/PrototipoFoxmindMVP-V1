import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const share = loadTsModule('apps/web/src/features/foxy/publication/foxy-multi-share.ts');
const ids = { a: 'a1111111-1111-4111-8111-111111111111', b: 'b2222222-2222-4222-8222-222222222222', c: 'c3333333-3333-4333-8333-333333333333' };
const target = (key, extra = {}) => ({ classroomId: ids[key], classroomName: `Aula ${key.toUpperCase()}`, title: 'Refracción',
  unitId: null, unitName: null, topicId: null, topicName: null, ...extra });
let counter = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;

function server({ failPrepare = [], published = [], slow = [], conflict = [], dropConfirm = [] } = {}) {
  const calls = [], pubs = new Map();
  const pubId = classroomId => `p${classroomId.slice(1)}`;
  return { calls, ports: {
    uuid, wait: async () => {},
    prepare: async (t, requestId) => {
      calls.push(['prepare', t.classroomId, requestId]);
      if (failPrepare.includes(t.classroomId)) { failPrepare.splice(failPrepare.indexOf(t.classroomId), 1); throw Object.assign(new Error('x'), { code: 'SERVICE_UNAVAILABLE' }); }
      const id = pubId(t.classroomId);
      const state = published.includes(t.classroomId) ? 'PUBLISHED' : 'PREPARING';
      pubs.set(id, { polls: slow.includes(t.classroomId) ? 2 : 0, state });
      return { publication: { id, resourceId: 'r', resourceRevision: '3', classroomId: t.classroomId, unitId: t.unitId, topicId: t.topicId, title: t.title, state, revision: '1' } };
    },
    inspect: async id => {
      calls.push(['inspect', id]);
      const pub = pubs.get(id);
      const state = pub.state === 'PUBLISHED' ? 'PUBLISHED' : pub.polls-- > 0 ? 'PREPARING' : 'READY';
      return { publication: { id, state, revision: state === 'READY' ? '2' : '1', classroomId: 'x' }, classroomRevision: '7', classroomArchived: false, errorCode: null };
    },
    confirm: async (id, input) => {
      calls.push(['confirm', id, input]);
      if (conflict.includes(id)) throw Object.assign(new Error('x'), { code: 'CONFLICT', status: 409 });
      if (dropConfirm.includes(id)) { dropConfirm.splice(dropConfirm.indexOf(id), 1); throw Object.assign(new Error('x'), { code: 'SERVICE_UNAVAILABLE' }); }
      return { publicationId: id, materialId: `m-${id}`, publicationRevision: '3', classroomRevision: '8' };
    },
  } };
}
const signal = () => new AbortController().signal;

test('D3: cada aula se prepara por separado y queda lista para la revisión final; nada se confirma antes', async () => {
  const s = server({ slow: [ids.b] });
  const rows = share.shareRows([target('a', { unitId: 'u', unitName: 'Luz' }), target('b')], uuid);
  const seen = [];
  const prepared = await share.prepareShareRows(rows, s.ports, signal(), row => seen.push([row.classroomName, row.state]));
  assert.deepEqual(prepared.map(row => [row.state, row.publicationRevision, row.classroomRevision]), [['READY', '2', '7'], ['READY', '2', '7']]);
  assert.ok(seen.some(([name, state]) => name === 'Aula B' && state === 'PREPARING'));
  assert.equal(s.calls.filter(call => call[0] === 'confirm').length, 0);
  assert.equal(s.calls.filter(call => call[0] === 'inspect' && call[1] === `p${ids.b.slice(1)}`).length, 3);
  const confirmed = await share.confirmShareRows(prepared, s.ports, signal(), () => {});
  assert.deepEqual(confirmed.map(row => row.state), ['PUBLISHED', 'PUBLISHED']);
  assert.deepEqual(s.calls.filter(call => call[0] === 'confirm')[0][2], { requestId: rows[0].confirmRequestId, publicationRevision: '2', classroomRevision: '7', confirm: true });
});

test('D3: un aula que falla no frena a las demás y se reintenta sin duplicar las que ya están', async () => {
  const s = server({ failPrepare: [ids.b], published: [ids.c] });
  const rows = share.shareRows([target('a'), target('b'), target('c')], uuid);
  const first = await share.prepareShareRows(rows, s.ports, signal(), () => {});
  assert.deepEqual(first.map(row => row.state), ['READY', 'FAILED', 'ALREADY_PUBLISHED']);
  assert.match(first[1].error, /Podés reintentarla/);
  assert.notEqual(first[1].prepareRequestId, rows[1].prepareRequestId);
  const second = await share.prepareShareRows(first, s.ports, signal(), () => {});
  assert.deepEqual(second.map(row => row.state), ['READY', 'READY', 'ALREADY_PUBLISHED']);
  assert.deepEqual(s.calls.filter(call => call[0] === 'prepare').map(call => call[1]), [ids.a, ids.b, ids.c, ids.b]);
});

test('D3: un corte al confirmar reintenta el mismo pedido; un conflicto pide preparar de nuevo esa aula', async () => {
  const pa = `p${ids.a.slice(1)}`, pb = `p${ids.b.slice(1)}`;
  const s = server({ dropConfirm: [pa], conflict: [pb] });
  const prepared = await share.prepareShareRows(share.shareRows([target('a'), target('b')], uuid), s.ports, signal(), () => {});
  const first = await share.confirmShareRows(prepared, s.ports, signal(), () => {});
  assert.deepEqual(first.map(row => row.state), ['READY', 'FAILED']);
  assert.match(first[1].error, /Volvé a preparar/);
  const second = await share.confirmShareRows(first, s.ports, signal(), () => {});
  assert.equal(second[0].state, 'PUBLISHED');
  const confirms = s.calls.filter(call => call[0] === 'confirm' && call[1] === pa);
  assert.equal(confirms.length, 2);
  assert.equal(confirms[0][2].requestId, confirms[1][2].requestId);
});

test('D3: no se repite un aula, se exige título y hay un tope de aulas', () => {
  assert.throws(() => share.shareRows([target('a'), target('a')]));
  assert.throws(() => share.shareRows([target('a', { title: ' ' })]));
  assert.throws(() => share.shareRows([]));
  assert.throws(() => share.shareRows(Array.from({ length: share.multiShareLimit + 1 }, (_, index) => ({ ...target('a'), classroomId: `${index}` }))));
  const ports = share.textSharePorts({ loadClassroom: async () => ({}), inspect: async () => ({}), confirm: async () => ({}),
    prepareText: async (id, input) => ({ publication: { id, input } }) }, { id: 'res', revision: '4' });
  return ports.prepare(target('a', { unitId: 'u' }), 'req', signal()).then(result => assert.deepEqual(result.publication, { id: 'res',
    input: { requestId: 'req', resourceRevision: '4', classroomId: ids.a, title: 'Refracción', unitId: 'u', topicId: null } }));
});

const rooms = [{ id: ids.a, name: 'Física 4°A', role: 'teacher', archived: false }, { id: ids.b, name: 'Física 4°B', role: 'teacher', archived: false },
  { id: ids.c, name: 'Vieja', role: 'teacher', archived: true }];
const detail = id => ({ id, units: [{ id: `u-${id}`, name: 'Luz', topics: [{ id: `t-${id}`, name: 'Refracción' }] }] });

test('D3: el panel elige aulas con unidad y tema, y la revisión final lista cada aula antes de compartir', async () => {
  const s = server();
  const ports = { ...s.ports, loadClassroom: async id => detail(id) };
  const { FoxyMultiSharePanel } = componentWithPorts('apps/web/src/features/foxy/publication/foxy-multi-share-panel.tsx', {});
  const shared = [];
  const view = hookView(FoxyMultiSharePanel, { source: { key: 'r:3', title: 'Refracción' }, classrooms: rooms, ports, onShared: rows => shared.push(rows) });
  try {
    await view.flush();
    const boxes = () => descendants(view.tree, node => node.type === 'input' && node.props.type === 'checkbox');
    assert.equal(boxes().length, 2, 'las aulas archivadas no se ofrecen');
    boxes()[0].props.onChange({ currentTarget: { checked: true } }); await view.flush();
    boxes()[1].props.onChange({ currentTarget: { checked: true } }); await view.flush(); await view.flush();
    const unit = descendants(view.tree, node => node.type === 'select' && node.props['aria-label'] === 'Unidad en Física 4°A')[0];
    unit.props.onChange({ currentTarget: { value: `u-${ids.a}` } }); await view.flush();
    descendants(view.tree, node => node.type === 'select' && node.props['aria-label'] === 'Tema en Física 4°A')[0].props.onChange({ currentTarget: { value: `t-${ids.a}` } });
    await view.flush();
    const prepare = descendants(view.tree, node => node.type === 'button' && /Preparar para 2 aulas/.test(String(node.props.children)))[0];
    prepare.props.onClick(); await view.flush(); await view.flush();
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /Revisión final/);
    assert.match(html, /Física 4°A.*Luz · Refracción.*Lista para compartir/s);
    assert.match(html, /Física 4°B.*Material adicional · Sin tema/s);
    const go = () => descendants(view.tree, node => node.type === 'button' && /Compartir en Biblioteca de 2 aulas/.test(String(node.props.children)))[0];
    assert.equal(go().props.disabled, true, 'sin la revisión marcada no se comparte');
    descendants(view.tree, node => node.type === 'input' && node.props.type === 'checkbox')[0].props.onChange({ currentTarget: { checked: true } });
    await view.flush();
    go().props.onClick(); await view.flush(); await view.flush();
    assert.equal(s.calls.filter(call => call[0] === 'confirm').length, 2);
    assert.deepEqual(shared[0].map(row => row.state), ['PUBLISHED', 'PUBLISHED']);
    assert.match(renderToStaticMarkup(view.tree), /Compartida/);
  } finally { view.close(); }
});

test('D3: con cambios sin guardar no se prepara', () => {
  const { FoxyMultiSharePanel } = loadTsModule('apps/web/src/features/foxy/publication/foxy-multi-share-panel.tsx');
  const html = renderToStaticMarkup(createElement(FoxyMultiSharePanel, { source: null, classrooms: rooms, ports: {} }));
  assert.match(html, /Guardá los cambios antes de compartir/);
});

test('D3: una imagen o un esquema prepara la misma versión del archivo y de su texto en cada aula', async () => {
  const ports = share.visualSharePorts({ loadClassroom: async () => ({}), inspect: async () => ({}), confirm: async () => ({}),
    prepareVisual: async (id, input) => ({ publication: { id, input } }) }, { id: 'asset', revision: '2', editorialRevision: '5' });
  const result = await ports.prepare(target('b', { topicId: 't' }), 'req', signal());
  assert.deepEqual(result.publication, { id: 'asset', input: { requestId: 'req', assetRevision: '2', editorialRevision: '5', classroomId: ids.b,
    title: 'Refracción', unitId: null, topicId: 't' } });
});

const activity = loadTsModule('apps/web/src/features/foxy/resources/foxy-activity-multi-room.ts');
const content = { title: 'Refracción', objective: 'Explicar la refracción.', instructions: 'Respondé las preguntas.', teacherComment: '',
  evaluationRubric: [], activityKind: 'QUESTIONNAIRE' };
const uuidOf = n => `${String(n).repeat(8)}-1111-4111-8111-111111111111`;
const room = (key, extra = {}) => ({ classroomId: ids[key], classroomName: `Aula ${key}`, classroomRevision: '4', unitId: uuidOf(5), unitName: 'Luz',
  topicIds: [uuidOf(6)], topicNames: ['Refracción'], requestId: uuidOf(key === 'a' ? 7 : key === 'b' ? 8 : 9), state: 'PENDING', activityId: null, error: null, ...extra });

test('D3: el mismo borrador privado se crea en cada aula con su unidad, sus temas y su revisión', async () => {
  const calls = [];
  let drop = 1;
  const prepare = async (id, input) => {
    calls.push([id, input]);
    if (input.classroomId === ids.b && drop-- > 0) throw Object.assign(new Error('x'), { code: 'SERVICE_UNAVAILABLE' });
    if (input.classroomId === ids.c) throw Object.assign(new Error('x'), { code: 'CONFLICT' });
    return { activityId: uuidOf(input.classroomId === ids.a ? 1 : 2), classroomId: input.classroomId, revision: '5' };
  };
  const first = await activity.createActivityDrafts([room('a'), room('b'), room('c')], content, { id: 'res', revision: '3' }, prepare, signal(), () => {});
  assert.deepEqual(first.map(row => row.state), ['CREATED', 'UNCERTAIN', 'FAILED']);
  assert.deepEqual(calls[0][1], { requestId: uuidOf(7), resourceRevision: '3', classroomId: ids.a, classroomRevision: '4',
    payload: { title: 'Refracción', objective: 'Explicar la refracción.', instructions: 'Respondé las preguntas.', teacherComment: '',
      unitId: uuidOf(5), topicIds: [uuidOf(6)], evaluationRubric: [], activityKind: 'QUESTIONNAIRE' } });
  const second = await activity.createActivityDrafts(first, content, { id: 'res', revision: '3' }, prepare, signal(), () => {});
  assert.deepEqual(second.map(row => row.state), ['CREATED', 'CREATED', 'FAILED']);
  const retries = calls.filter(call => call[1].classroomId === ids.b);
  assert.equal(retries[0][1].requestId, retries[1][1].requestId, 'el reintento usa el mismo pedido');
  assert.equal(calls.filter(call => call[1].classroomId === ids.a).length, 1, 'lo ya creado no se repite');
  // Si el contenido no sirve para un aula, no se crea ninguna.
  await assert.rejects(activity.createActivityDrafts([room('a'), room('b', { topicIds: [] })], content, { id: 'res', revision: '3' }, prepare, signal(), () => {}));
  assert.equal(calls.length, 4);
});

test('D3: el panel de actividades pide unidad y temas por aula y una revisión final antes de crear', async () => {
  const calls = [];
  const { FoxyActivityMultiRoom } = componentWithPorts('apps/web/src/features/foxy/resources/foxy-activity-multi-room.tsx', {});
  const detailOf = id => ({ id, revision: '4', units: [{ id: uuidOf(5), name: 'Luz', topics: [{ id: uuidOf(6), name: 'Refracción' }] }] });
  let n = 0;
  const view = hookView(FoxyActivityMultiRoom, { content, source: { id: 'res', revision: '3' }, classrooms: rooms, loadClassroom: async id => detailOf(id),
    uuid: () => uuidOf(7 + n++), prepare: async (id, input) => { calls.push(input); return { activityId: uuidOf(1), classroomId: input.classroomId, revision: '5' }; } });
  try {
    await view.flush();
    const boxes = () => descendants(view.tree, node => node.type === 'input' && node.props.type === 'checkbox' && !node.props['aria-label']);
    boxes()[0].props.onChange({ currentTarget: { checked: true } }); await view.flush(); await view.flush();
    const review = () => descendants(view.tree, node => node.type === 'button' && node.props.children === 'Revisar borradores')[0];
    assert.equal(review().props.disabled, true, 'falta la unidad y el tema');
    descendants(view.tree, node => node.type === 'select')[0].props.onChange({ currentTarget: { value: uuidOf(5) } }); await view.flush();
    descendants(view.tree, node => node.props?.['aria-label'] === 'Refracción en Física 4°A')[0].props.onChange(); await view.flush();
    review().props.onClick(); await view.flush();
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /Revisión final.*Física 4°A.*Luz · Refracción.*Por crear/s);
    const go = descendants(view.tree, node => node.type === 'button' && node.props.children === 'Crear 1 borrador privado')[0];
    assert.equal(go.props.disabled, true);
    descendants(view.tree, node => node.type === 'input' && node.props.type === 'checkbox')[0].props.onChange({ currentTarget: { checked: true } });
    await view.flush();
    descendants(view.tree, node => node.type === 'button' && node.props.children === 'Crear 1 borrador privado')[0].props.onClick();
    await view.flush(); await view.flush();
    assert.equal(calls.length, 1);
    assert.match(renderToStaticMarkup(view.tree), /Borrador creado/);
  } finally { view.close(); }
});

test('F3 (D3): la creación avisa en cuántas aulas está y ofrece actualizarlas', () => {
  const { sharedClassroomIds, roomCount } = loadTsModule('apps/web/src/application/workflows/foxy-workspace/foxy-resource-multi-share.tsx');
  const rooms = [{ id: ids.a, role: 'teacher' }, { id: ids.b, role: 'teacher' }, { id: ids.c, role: 'teacher', archived: true }, { id: 'd', role: 'student' }];
  assert.deepEqual(sharedClassroomIds(rooms, [ids.b.toUpperCase(), ids.a, ids.b, ids.c, 'd', null]), [ids.a, ids.b]);
  assert.deepEqual(sharedClassroomIds(rooms, []), []);
  assert.equal(roomCount(1), 'Esta creación está en 1 aula.');
  assert.equal(roomCount(3), 'Esta creación está en 3 aulas.');
});

test('F3 (D3): Creaciones filtra por aula lo creado en ella y lo compartido en ella', async () => {
  const { readFileSync } = await import('node:fs');
  const sql = readFileSync('apps/api/src/modules/foxy/resources/infrastructure/creation-repository.ts', 'utf8');
  assert.match(sql, /x\.classroom_id::text=\$2\s+OR x\.destinations @> jsonb_build_array\(jsonb_build_object\('classroomId',\$2::text\)\)/);
  assert.doesNotMatch(sql, /c\.classroom_id::text=\$2/);
  const { FoxyCollectionPanel } = componentWithPorts('apps/web/src/features/foxy/collections/foxy-collection-panel.tsx', {});
  const item = { id: 'one', kind: 'NOTE', title: 'Luz', context: { kind: 'GENERAL' }, status: 'PUBLISHED', destinations: [
    { kind: 'MATERIAL', classroomId: ids.a, classroomName: 'Física 4°A', id: 'm', state: 'PUBLISHED' },
    { kind: 'ACTIVITY', classroomId: ids.a, classroomName: 'Física 4°A', id: 'x', state: 'DRAFT' },
    { kind: 'MATERIAL', classroomId: ids.b, classroomName: 'Química', id: 'n', state: 'PUBLISHED' }] };
  const view = hookView(FoxyCollectionPanel, { page: { items: [item], next: null, loading: false, error: null },
    query: { q: '', context: 'ALL', type: 'ALL', status: 'ALL' }, classrooms: [], onQuery() {}, onMore() {}, onOpen() {}, onRefresh() {} });
  try { await view.flush(); assert.match(renderToStaticMarkup(view.tree), / · En Física 4°A, Química/); } finally { view.close(); }
});
