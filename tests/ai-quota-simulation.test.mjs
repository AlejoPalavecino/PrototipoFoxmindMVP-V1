import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultOperations, formatSimulation, operationMicrousd, simulateQuota } from '../scripts/ai-quota-simulation.mjs';

test('the unit cost converts tokens and per-million prices to microdollars', () => {
  assert.equal(operationMicrousd({ inputTokens: 1_000_000, outputTokens: 0 }, { inputUsdPerMillion: 0.25, outputUsdPerMillion: 1.5 }), 250_000);
  assert.equal(operationMicrousd({ inputTokens: 0, outputTokens: 0, imageOutputTokens: 1_000 }, { inputUsdPerMillion: 0, outputUsdPerMillion: 0, imageOutputUsdPerMillion: 30 }), 30_000);
  assert.equal(operationMicrousd(defaultOperations.study_chat, { inputUsdPerMillion: 1, outputUsdPerMillion: 1 }, 1234.4), 1234);
  assert.throws(() => operationMicrousd(defaultOperations.study_chat, { inputUsdPerMillion: -1, outputUsdPerMillion: 1 }));
});

test('profiles add up per operation and compare against the USD 3 student quota', () => {
  const simulation = simulateQuota({ pricing: { inputUsdPerMillion: 1, outputUsdPerMillion: 1, imageOutputUsdPerMillion: 0 },
    profiles: { prueba: { label: 'Prueba', counts: { study_chat: 10, study_note: 1 } } } });
  const [result] = simulation.results;
  assert.equal(result.totalMicrousd, 10 * 6_700 + 15_000);
  assert.equal(result.fits, true);
  assert.equal(simulation.capacity.study_note, Math.floor(3_000_000 / 15_000));
  assert.match(formatSimulation(simulation), /\| Prueba \| USD 0,08 \| 2,7 % \| Sí \|/u);
});

test('observed costs replace estimates and input scale models longer sources', () => {
  const observed = simulateQuota({ observedMicrousd: { study_chat: 3_000_000 } });
  assert.equal(observed.source, 'observado');
  assert.equal(observed.results.find(result => result.key === 'bueno').fits, false);
  const base = simulateQuota().unit.study_note, scaled = simulateQuota({ inputScale: 5 }).unit.study_note;
  assert.ok(scaled > base * 2);
  assert.throws(() => simulateQuota({ inputScale: 0 }));
  assert.throws(() => simulateQuota({ profiles: { x: { label: 'x', counts: { inexistente: 1 } } } }));
});
