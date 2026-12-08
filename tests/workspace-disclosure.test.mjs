import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { loadPlanWorkspace } from './helpers/plan-workspace.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join(' ') : text(node?.props?.children ?? '');
const room = { id: 'room', revision: '1', role: 'teacher', archived: false, plans: [], units: [
  { id: 'unit', name: 'Los seres vivos', topics: [{ id: 'topic', name: 'La célula', status: 'NEXT' }] },
] };

test('Plan exposes the reference learning workspace without retired administration or implicit writes', async () => {
  const { Plan } = loadTsModule("apps/web/src/application/workflows/classroom-workspace/ClassroomPlan.tsx");
  const calls = [], view = hookView(Plan, { room, api: { call: async (...args) => calls.push(args) }, reload: async () => {} });
  try {
    await view.flush();
    const management = descendants(view.tree, n => n.type === 'details' && n.props.className === 'fm-plan-management')[0];
    assert.equal(management,undefined,'The supplied reference retires curriculum maintenance from this screen');
    assert.equal(descendants(view.tree, n => n.type?.name === 'PlanWorkspace').length, 1);
    assert.equal(calls.length, 0);
  } finally { view.close(); }
});

for (const state of [{ role: 'student' }, { archived: true }]) test(`Read-only Plan never exposes management ${JSON.stringify(state)}`, async () => {
  const { Plan } = loadTsModule("apps/web/src/application/workflows/classroom-workspace/ClassroomPlan.tsx");
  const view = hookView(Plan, { room: { ...room, ...state }, api: {}, reload: async () => {} });
  try {
    await view.flush();
    assert.equal(descendants(view.tree, n => n.type === 'details' && n.props.className === 'fm-plan-management').length, 0);
    assert.equal(descendants(view.tree, n => n.type?.name === 'PlanWorkspace').length, 1);
    assert.equal(descendants(view.tree, n => n.type?.name === 'PlanWorkspace')[0].props.onTopicState, undefined);
  } finally { view.close(); }
});

test('focused topic progress uses the classroom revision and reloads after the authorized change', async () => {
  const { Plan } = loadTsModule("apps/web/src/application/workflows/classroom-workspace/ClassroomPlan.tsx");
  const calls = []; let reloaded = 0;
  const view = hookView(Plan, { room, api: { call: async (...args) => calls.push(args) }, reload: async () => { reloaded++; } });
  try {
    await view.flush();
    descendants(view.tree, n => n.type?.name === 'PlanWorkspace')[0].props.onTopicState('topic', 'TAUGHT');
    await view.flush();
    assert.deepEqual(calls, [['/room/plan', 'POST', { revision: '1', operation: { action: 'setTopicState', id: 'topic', status: 'TAUGHT' } }]]);
    assert.equal(reloaded, 1);
    assert.match(text(view.tree), /Tema marcado como dado/);
    assert.match(text(view.tree), /Deshacer avance/);
  } finally { view.close(); }
});

test('Compact topic chooser uses the same selected context without issuing writes', async () => {
  const { PlanWorkspace } = loadPlanWorkspace();
  const calls = [], extended = { ...room, units: [{ ...room.units[0], topics: [...room.units[0].topics, { id: 'second', name: 'Ecosistemas', status: 'PENDING' }] }] };
  const view = hookView(PlanWorkspace, { room: extended, onOpenActivity() {}, api: { call: async (...args) => { calls.push(args); return args[0].endsWith('/library') ? [] : { activities: [] }; } } });
  try {
    await view.flush();
    const chooser = descendants(view.tree, n => n.type === 'button' && n.props['aria-haspopup'] === 'dialog' && /Elegir tema/.test(text(n)))[0];
    assert.ok(chooser); assert.match(text(chooser), /La célula/);
    chooser.props.onClick(); await view.flush();
    const dialog = () => descendants(view.tree, n => n.type?.name === 'Dialog' && n.props.title === 'Elegir tema')[0];
    assert.ok(dialog());
    const choice = descendants(dialog(), n => n.type === 'button' && n.props['data-topic-choice'] === 'second')[0];
    assert.ok(choice);
    choice.props.onClick(); await view.flush();
    assert.equal(dialog(), undefined);
    const context = descendants(view.tree, n => n.props['aria-label'] === 'Tema seleccionado')[0];
    assert.match(text(context), /Ecosistemas/);
    const map = descendants(view.tree, n => n.type === 'nav' && n.props['aria-label'] === 'Unidades del plan')[0];
    assert.equal(descendants(map, n => n.props['aria-current'] === 'true')[0]?.props['data-topic-choice'], 'second');
    assert.ok(calls.every(([,method]) => !method || method === 'GET'));
  } finally { view.close(); }
});
