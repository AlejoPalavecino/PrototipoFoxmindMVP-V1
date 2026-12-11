import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView } from './agenda-ui-helpers.test.mjs';

test('month navigation preserves selected day and clamps at month end, including leap years', async () => {
  const { useAgendaView } = loadTsModule('apps/web/src/features/agenda/calendar/useAgendaView.ts');
  const prior = globalThis.sessionStorage;
  globalThis.sessionStorage = { getItem: () => JSON.stringify({ month: '2026-01', day: '2026-01-31', zone: 'UTC' }), setItem() {} };
  const view = hookView(useAgendaView, {});
  try {
    await view.flush(); view.tree.move(1); await view.flush();
    assert.equal(view.tree.day, '2026-02-28');
    view.tree.select('2028-01-31'); await view.flush(); view.tree.move(1); await view.flush();
    assert.equal(view.tree.day, '2028-02-29');
    view.tree.select('2026-12-18'); await view.flush(); view.tree.move(1); await view.flush();
    assert.equal(view.tree.day, '2027-01-18');
    view.tree.move(-1); await view.flush(); assert.equal(view.tree.day, '2026-12-18');
  } finally { view.close(); globalThis.sessionStorage = prior; }
});
