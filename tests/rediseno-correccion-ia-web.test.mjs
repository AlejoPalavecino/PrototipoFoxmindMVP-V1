// Corte 14, parte 14c (REQ-005 y REQ-006): «Corregir con Foxy» en la mesa de corrección. Foxy propone y el docente
// aprueba; usar la propuesta la guarda como corrección privada y nada se publica desde la tarjeta.
import { gradingFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const roomId = '11111111-1111-4111-8111-111111111111', attemptId = '22222222-2222-4222-8222-222222222222';
const path = `/${roomId}/attempts/${attemptId}/grading-ai`;
const criteria = [{ name: 'Planteo', description: 'Define la incógnita.', weight: 60 }, { name: 'Resolución', description: 'Resuelve sin errores.', weight: 40 }];
const v2 = { schemaVersion: 'grading-proposal-v2', overallGrade: '8.60', overallFeedback: 'Muy buen planteo.', questions: [], warnings: ['Revisá el punto 2.'],
  rubricMarks: [{ criterionIndex: 1, level: 'IN_PROGRESS' }, { criterionIndex: 0, level: 'ACHIEVED' }] };
const v1 = { schemaVersion: 'grading-proposal-v1', overallGrade: '7.00', overallFeedback: 'Propuesta anterior', questions: [], warnings: [] };
const raw = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(raw).join(' ') : node?.props ? raw(node.props.children) : '';
// El texto se lee como en pantalla: espacios simples y sin espacio antes de la puntuación.
const text = node => raw(node).replace(/\s+/g, ' ').replace(/ ([.,:])/g, '$1');
const button = (view, re) => descendants(view.tree, n => n.type === 'button' && re.test(text(n).trim()))[0];
const writes = calls => calls.filter(call => call[1] !== 'GET');

async function fixture({ job = null, dirty = false, failure = false, request } = {}) {
  const { CorregirConFoxy } = loadTsModule('apps/web/src/features/grading/ai-review/CorregirConFoxy.tsx');
  const calls = [], applied = [];
  let current = job;
  const api = { call: async (...args) => {
    calls.push(args);
    if (args[1] === 'GET') { if (failure) throw new Error('Carga fallida.'); return current; }
    if (args[0] === path) { const next = request ? await request(args[2]) : { id: 'job', state: 'QUEUED', snapshotHash: null, proposal: null, error: null }; current = next; return next; }
    return args[0].endsWith('/apply') ? { applied: true } : { discarded: true };
  } };
  const view = hookView(CorregirConFoxy, gradingFixtureProps('CorregirConFoxy', { api, roomId, attemptId, revision: '2', criteria,
    studentName: 'Ana', dirty, disabled: false, onApplied: async result => { applied.push(result); } }));
  await view.flush();
  return { view, calls, applied, set: next => { current = next; } };
}
const ready = proposal => ({ id: 'job', state: 'READY', snapshotHash: 'snapshot', proposal: structuredClone(proposal), error: null });

test('sin propuesta explica qué hace Foxy, que no publica nada y deja corregir a mano', async () => {
  const f = await fixture(); try {
    const body = text(f.view.tree);
    assert.match(body, /Corregir con Foxy/); assert.match(body, /no se publica nada/i); assert.match(body, /corregí a mano/i);
    assert.equal(button(f.view, /Usar la propuesta/), undefined);
    assert.deepEqual(writes(f.calls), []);
  } finally { f.view.close(); }
});

const trabajando = view => descendants(view.tree, node => node.type?.name === 'FoxyTrabajando')[0];

test('pedir envía requestId y revisión y avisa que Foxy está corrigiendo', async () => {
  const f = await fixture(); try {
    button(f.view, /^Corregir con Foxy$/).props.onClick(); await f.view.flush();
    const [call] = writes(f.calls);
    assert.equal(call[0], path); assert.equal(call[1], 'POST');
    assert.deepEqual(Object.keys(call[2]).sort(), ['requestId', 'revision']);
    assert.equal(call[2].revision, '2'); assert.match(call[2].requestId, /^[0-9a-f-]{36}$/);
    assert.equal(trabajando(f.view)?.props.titulo, 'Foxy lee la entrega de Ana');
    assert.equal(button(f.view, /^Corregir con Foxy$/), undefined);
    assert.ok(!f.calls.some(c => /apply|discard|publish/.test(c[0])));
  } finally { f.view.close(); }
});

test('un reintento después de un error de red reutiliza el mismo requestId', async () => {
  let attempts = 0;
  const f = await fixture({ request: async () => { if (++attempts === 1) throw new Error('Sin conexión.'); return { id: 'job', state: 'QUEUED', snapshotHash: null, proposal: null, error: null }; } });
  try {
    button(f.view, /^Corregir con Foxy$/).props.onClick(); await f.view.flush();
    assert.match(text(f.view.tree), /Sin conexión\. La corrección manual sigue disponible/);
    button(f.view, /^Corregir con Foxy$/).props.onClick(); await f.view.flush();
    const [first, second] = writes(f.calls);
    assert.equal(first[2].requestId, second[2].requestId);
  } finally { f.view.close(); }
});

test('mientras corre, «Actualizar» trae la propuesta lista', async () => {
  const f = await fixture({ job: { id: 'job', state: 'RUNNING', snapshotHash: null, proposal: null, error: null } }); try {
    assert.ok(trabajando(f.view), 'mientras corre se ve la tarjeta de Foxy');
    f.set(ready(v2)); button(f.view, /^Actualizar$/).props.onClick(); await f.view.flush();
    assert.match(text(f.view.tree), /Propuesta de Foxy/);
  } finally { f.view.close(); }
});

test('la propuesta lista muestra la nota, un nivel por criterio y la devolución', async () => {
  const f = await fixture({ job: ready(v2) }); try {
    const body = text(f.view.tree);
    assert.match(body, /Nota propuesta\s+8,60/);
    assert.match(body, /Planteo\s+Logrado[\s\S]*Resolución\s+En proceso/);
    assert.match(body, /Muy buen planteo\./); assert.match(body, /Revisá el punto 2\./);
    assert.match(body, /no se publica nada/i);
    assert.ok(button(f.view, /^Usar la propuesta$/)); assert.ok(button(f.view, /^Descartar$/));
  } finally { f.view.close(); }
});

test('usar la propuesta sin cambios locales la aplica en privado, sin publicar', async () => {
  const f = await fixture({ job: ready(v2) }); try {
    button(f.view, /^Usar la propuesta$/).props.onClick(); await f.view.flush();
    const call = writes(f.calls).find(c => c[0] === `${path}/job/apply`); assert.ok(call);
    assert.equal(call[2].revision, '2'); assert.equal(call[2].snapshotHash, 'snapshot'); assert.match(call[2].requestId, /^[0-9a-f-]{36}$/);
    assert.deepEqual(call[2].proposal, v2);
    assert.deepEqual(f.applied, [{ applied: true }]);
    assert.match(text(f.view.tree), /quedó como tu corrección privada/);
    assert.ok(button(f.view, /^Corregir con Foxy$/), 'se puede volver a pedir después de usarla');
    assert.ok(!f.calls.some(c => c[0].includes('publish')));
  } finally { f.view.close(); }
});

test('con cambios sin guardar, usar la propuesta pide confirmar el reemplazo', async () => {
  const f = await fixture({ job: ready(v2), dirty: true }); try {
    button(f.view, /^Usar la propuesta$/).props.onClick(); await f.view.flush();
    assert.deepEqual(writes(f.calls), []);
    const dialog = descendants(f.view.tree, n => n.type?.name === 'Dialogo')[0]; assert.ok(dialog);
    assert.match(text(dialog), /cambios sin guardar se reemplazan/);
    descendants(dialog, n => n.type === 'button' && /^Usar la propuesta$/.test(text(n).trim()))[0].props.onClick(); await f.view.flush();
    assert.ok(writes(f.calls).some(c => c[0] === `${path}/job/apply`));
  } finally { f.view.close(); }
});

test('descartar se confirma, no aplica y permite pedir otra', async () => {
  const f = await fixture({ job: ready(v2) }); try {
    button(f.view, /^Descartar$/).props.onClick(); await f.view.flush();
    assert.deepEqual(writes(f.calls), []);
    const dialog = descendants(f.view.tree, n => n.type?.name === 'Dialogo')[0];
    assert.match(text(dialog), /No se puede deshacer/);
    descendants(dialog, n => n.type === 'button' && /^Descartar la propuesta$/.test(text(n).trim()))[0].props.onClick(); await f.view.flush();
    const call = writes(f.calls).find(c => c[0] === `${path}/job/discard`); assert.ok(call);
    assert.deepEqual(Object.keys(call[2]).sort(), ['requestId', 'revision']);
    assert.ok(!f.calls.some(c => /apply|publish/.test(c[0])));
    assert.deepEqual(f.applied, []);
    assert.match(text(f.view.tree), /Descartaste la propuesta/);
    assert.ok(button(f.view, /^Corregir con Foxy$/));
  } finally { f.view.close(); }
});

test('una propuesta automática anterior (v1) se sigue mostrando y se puede usar', async () => {
  const f = await fixture({ job: ready(v1) }); try {
    assert.match(text(f.view.tree), /Nota propuesta\s+7,00/);
    assert.doesNotMatch(text(f.view.tree), /Niveles/);
    button(f.view, /^Usar la propuesta$/).props.onClick(); await f.view.flush();
    assert.deepEqual(writes(f.calls).find(c => c[0] === `${path}/job/apply`)[2].proposal, v1);
  } finally { f.view.close(); }
});

test('sin saldo, una falla o una propuesta vieja dicen el motivo y dejan corregir a mano', async () => {
  const cases = [
    [{ id: null, state: 'FAILED', snapshotHash: null, proposal: null, error: 'AI_MONTHLY_BUDGET_EXCEEDED' }, /saldo de IA de este mes no alcanza para este pedido\. Mirá tu saldo al pie del menú\. Podés/],
    // P3: con el saldo agotado que trae el FAILED, el motivo dice cuándo se renueva; una cuota inválida no inventa fecha.
    [{ id: null, state: 'FAILED', snapshotHash: null, proposal: null, error: 'AI_MONTHLY_BUDGET_EXCEEDED',
      quota: { availableMicrousd: 0, renewsAt: '2027-01-01T03:00:00.000Z' } }, /No te queda saldo de IA este mes\. Se renueva el 1 de enero\. Mirá tu saldo al pie del menú\. Podés/],
    [{ id: null, state: 'FAILED', snapshotHash: null, proposal: null, error: 'AI_MONTHLY_BUDGET_EXCEEDED',
      quota: { availableMicrousd: -1, renewsAt: 'mañana' } }, /no alcanza para este pedido\. Mirá tu saldo al pie del menú\. Podés/],
    [{ id: 'job', state: 'FAILED', snapshotHash: null, proposal: null, error: 'AI_TIMEOUT' }, /tardó demasiado/],
    [{ id: 'job', state: 'FAILED', snapshotHash: null, proposal: null, error: 'PROVIDER_ERROR' }, /Foxy no pudo corregir esta entrega/],
    [{ id: 'job', state: 'STALE', snapshotHash: null, proposal: null, error: null }, /quedó desactualizada/],
  ];
  for (const [job, reason] of cases) {
    const f = await fixture({ job }); try {
      assert.match(text(f.view.tree), reason);
      assert.equal(button(f.view, /^Usar la propuesta$/), undefined);
      assert.equal(button(f.view, /^Corregir con Foxy$/).props.disabled, false);
    } finally { f.view.close(); }
  }
  const failed = await fixture({ failure: true }); try {
    assert.match(text(failed.view.tree), /Carga fallida\. La corrección manual sigue disponible/);
    assert.equal(button(failed.view, /^Usar la propuesta$/), undefined);
  } finally { failed.view.close(); }
});

test('el pedido sin saldo devuelve el motivo sin crear un trabajo', async () => {
  const f = await fixture({ request: async () => ({ id: null, state: 'FAILED', snapshotHash: null, proposal: null, error: 'AI_MONTHLY_BUDGET_EXCEEDED' }) });
  try {
    button(f.view, /^Corregir con Foxy$/).props.onClick(); await f.view.flush();
    assert.match(text(f.view.tree), /saldo de IA de este mes no alcanza[\s\S]*corregirla a mano/);
  } finally { f.view.close(); }
});

async function editor({ activity = {}, grade = {}, aiAvailable = true } = {}) {
  const { GradingEditor } = loadTsModule('apps/web/src/features/grading/editing/GradingEditor.tsx');
  const data = { revision: '2', canSave: true, archived: false,
    activity: { title: 'Trabajo', type: 'ASSIGNMENT', questions: [], gradingMode: 'GRADE', ...activity },
    attempt: { number: 1, firstName: 'Ana', lastName: 'Sintética', attachments: [] },
    grade: { id: null, isPublished: false, pending: true, finalGrade: null, overallFeedback: null, ...grade } };
  const view = hookView(GradingEditor, gradingFixtureProps('GradingEditor', { api: { call: async (_path, method) => method === 'GET' && _path.endsWith('grading-ai') ? null : data,
    fileUrl: () => '' }, roomId, attemptId, aiAvailable, onClose() {}, onChanged: async () => {} }));
  await view.flush();
  return view;
}
const card = view => descendants(view.tree, n => n.type?.name === 'CorregirConFoxy')[0];

test('la mesa de corrección muestra la tarjeta y le avisa los cambios locales', async () => {
  const view = await editor(); try {
    assert.ok(card(view)); assert.equal(card(view).props.dirty, false); assert.equal(card(view).props.studentName, 'Ana');
    descendants(view.tree, n => n.type === 'input' && n.props['aria-label'] === 'Calificación general')[0].props.onChange({ target: { value: '6' } });
    await view.flush();
    assert.equal(card(view).props.dirty, true);
  } finally { view.close(); }
});

test('la tarjeta se oculta sin servicio, sin nota o con la nota publicada', async () => {
  for (const options of [{ aiAvailable: false }, { activity: { gradingMode: 'UNGRADED' } }, { grade: { isPublished: true, id: 'g', pending: false } }]) {
    const view = await editor(options); try { assert.equal(card(view), undefined, JSON.stringify(options)); } finally { view.close(); }
  }
});

test('la rúbrica congelada llega a la tarjeta para nombrar los criterios', async () => {
  const view = await editor({ activity: { evaluationRubric: criteria }, grade: { rubricSnapshot: null } }); try {
    assert.deepEqual(card(view).props.criteria, criteria);
  } finally { view.close(); }
});
