import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const id = '11111111-1111-4111-8111-111111111111';
const textOf = node => node == null || typeof node === 'boolean' ? '' : typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(textOf).join('') : textOf(node.props?.children);
const room = extra => ({ id, revision: '2', role: 'teacher', archived: false, name: 'Ciencias', subject: 'Ciencias', division: 'A', academicYear: 2026,
  teacher: 'Docente', timezone: 'UTC', coverKey: 'biology', plans: [], units: [], aiGradingEnabled: false, aiGradingAvailable: true, ...extra });
function settingsView(extra = {}, settingsExtra = {}) {
  const { ClassroomSettings } = loadTsModule('apps/web/src/features/classrooms/settings/ClassroomSettings.tsx');
  const calls = [], r = room(extra);
  let settings = { name: r.name, subject: r.subject, division: r.division, academicYear: r.academicYear, coverKey: r.coverKey, ...settingsExtra };
  const props = () => ({ api: { call: async (...args) => { calls.push(args); return { revision: '3' }; } }, id, room: r, settings,
    setSettings: update => { settings = typeof update === 'function' ? update(settings) : update; view.rerender?.(props()); }, settingsRevision: '2', setSettingsRevision() {},
    settingsConflict: false, setSettingsConflict() {}, reloadSettings: async () => {}, isCurrentRoom: () => true, busy: false, load: async () => {},
    action: async work => work(), setNotice() {}, setConfirm() {} });
  const view = hookView(ClassroomSettings, props());
  return { view, calls, settings: () => settings };
}
// Corte 14 (AU-1, REQ-006): la corrección con IA es a pedido desde la mesa de corrección. Ajustes ya no la muestra,
// aunque el aula la tenga encendida de antes o el servicio no esté disponible, y guardar no reenvía aiGradingEnabled.
test('Ajustes: sin interruptor de corrección asistida, y guardar no envía aiGradingEnabled', async () => {
  for (const extra of [{}, { aiGradingEnabled: true }, { aiGradingAvailable: false, aiGradingEnabled: true }]) {
    const { view, calls } = settingsView(extra);
    try {
      await view.flush();
      assert.equal(descendants(view.tree, node => node.props?.role === 'switch').length, 0);
      assert.doesNotMatch(textOf(view.tree), /Corrección asistida|saldo de IA/);
      descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} }); await view.flush();
      assert.equal(Object.hasOwn(calls[0][2], 'aiGradingEnabled'), false);
    } finally { view.close(); }
  }
});

test('Ajustes: ofrece las 7 portadas del catálogo y muestra el ciclo lectivo como dato de sólo lectura', async () => {
  const { view } = settingsView();
  try {
    await view.flush();
    const covers = descendants(view.tree, node => node.type === 'input' && node.props.name === 'classroom-cover');
    assert.equal(covers.length, 7);
    const year = descendants(view.tree, node => node.props?.className === 'classroom-settings-readonly')[0];
    assert.match(textOf(year), /Ciclo lectivo2026Se define al crear el aula\./);
    assert.equal(descendants(year, node => node.type === 'input').length, 0);
  } finally { view.close(); }
});
