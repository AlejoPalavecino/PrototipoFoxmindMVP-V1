import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { aiBudgetMessage } from '../src/core/contracts/ai-budget-copy.ts';

test('los tres rechazos de cupo dicen lo mismo en toda la web y apuntan al saldo del pie del menú', () => {
  assert.equal(aiBudgetMessage('AI_MONTHLY_BUDGET_EXCEEDED'),
    'Tu saldo de IA de este mes no alcanza para este pedido. Mirá tu saldo al pie del menú.');
  assert.equal(aiBudgetMessage('AI_GLOBAL_DAILY_BUDGET_EXCEEDED'),
    'FoxMind alcanzó su límite diario general de IA. Se renueva a la medianoche, hora de Buenos Aires.');
  assert.equal(aiBudgetMessage('AI_BUDGET_EXCEEDED'), 'No se pudo reservar saldo de IA para este pedido. Volvé a intentar.');
  assert.equal(aiBudgetMessage('AI_TIMEOUT'), undefined);
});

test('con el detalle del rechazo mensual dice cuándo se renueva y si queda algo de saldo', () => {
  const renewsAt = '2026-12-01T03:00:00.000Z';
  assert.equal(aiBudgetMessage('AI_MONTHLY_BUDGET_EXCEEDED', { availableMicrousd: 5, requiredMicrousd: 10, renewsAt }),
    'Tu saldo de IA de este mes no alcanza para este pedido. Se renueva el 1 de diciembre. Mirá tu saldo al pie del menú.');
  assert.equal(aiBudgetMessage('AI_MONTHLY_BUDGET_EXCEEDED', { availableMicrousd: 0, requiredMicrousd: 10, renewsAt }),
    'No te queda saldo de IA este mes. Se renueva el 1 de diciembre. Mirá tu saldo al pie del menú.');
});

test('ninguna pantalla manda a buscar la cuota en la cabecera ni repite los textos de cupo', () => {
  const grep = spawnSync('git', ['grep', '-nE', 'cuota en la cabecera|desde la cabecera|No se pudo reservar saldo de IA|límite diario general de IA', '--',
    'apps/web/src', 'apps/shared-ui', ':!*.test.*'], { encoding: 'utf8' });
  assert.ok(grep.status === 0 || grep.status === 1, grep.stderr);
  const stale = grep.stdout.trim();
  assert.equal(stale, '', `textos de cupo fuera de ai-budget-copy:\n${stale}`);
});
