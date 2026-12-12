import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' || typeof node === 'number' ? String(node) :
  Array.isArray(node) ? node.map(text).join(' ') : text(node?.props?.children ?? '');
const find = (tree, name) => descendants(tree, node => node.type?.name === name)[0];
function button(tree, pattern) {
  const control = descendants(tree, node => node.type === 'button' && pattern.test(node.props['aria-label'] ?? text(node).trim()))[0];
  assert.ok(control, `Missing button: ${pattern}`);
  return control;
}

test('Private drafts stay in their classroom and reopen the exact draft without publishing', async () => {
  const { Activities } = loadTsModule('apps/web/src/application/workflows/activity-session/Activities.tsx');
  const room = { id: 'other', name: 'Aula', role: 'teacher', archived: false, units: [] };
  const draft = { id: 'draft', title: 'Borrador privado', type: 'ASSIGNMENT', status: 'DRAFT' };
  const calls = [];
  const view = hookView(Activities, { room, reload: async () => {}, api: { call: async (path, method) => {
    calls.push([path, method]);
    if (path === '/other/activities') return { activities: [draft] };
    if (path === '/other/progress') return { scope: 'classroom', students: [] };
    if (path === '/other/library') return [];
    if (path === '/other/activities/draft/preview') return { activity: draft, revision: '1' };
    assert.fail(path);
  } } });
  try {
    await view.flush();
    assert.ok(!descendants(view.tree, node => node.type === 'button' && node.props['aria-label'] === 'Abrir Borrador privado').length);
    button(view.tree, /^Borradores privados/).props.onClick();
    await view.flush();
    button(view.tree, /^Abrir Borrador privado$/).props.onClick();
    await view.flush();
    assert.strictEqual(find(view.tree, 'ActivityAuthoring').props.data.activity, draft);
    assert.deepEqual(calls.filter(([path]) => path.includes('/preview')), [['/other/activities/draft/preview', 'GET']]);
    assert.ok(calls.every(([, method]) => method === 'GET'));
  } finally { view.close(); }
});
