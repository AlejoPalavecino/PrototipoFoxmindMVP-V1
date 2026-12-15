import { gradingFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView } from './agenda-ui-helpers.test.mjs';

const summary = { state: 'READY', generatedAt: null, evidenceHash: 'a'.repeat(64), error: null,
  evidenceReferences: [{ ref: 'A1', title: 'Experimento de luz' }],
  report: { overview: 'Resumen', strengths: [{ text: 'Entrega puntual', evidenceRefs: ['A1'] }],
    supportNeeds: [], recommendations: [], limitations: [] } };

test('teacher sees the named activity alongside its evidence reference', async () => {
  const { StudentAiSummary } = loadTsModule("apps/web/src/features/grading/progress/StudentAiSummary.tsx");
  const view = hookView(StudentAiSummary, gradingFixtureProps('StudentAiSummary', { api: { call: async () => summary }, classroomId: 'room', studentId: 'student' }));
  try {
    await view.flush();
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /Experimento de luz/); assert.match(html, /A1/); assert.match(html, /Entrega puntual/);
    assert.match(html, /Próximos pasos para acompañar/);
    assert.match(html, /entregas, puntualidad y notas publicadas/);
    assert.match(html, /Volver a consultar/);
  } finally { view.close(); }
});

test("P3: a report refused for budget says when the balance renews, and only from a valid quota", async () => {
  const { StudentAiSummary } = loadTsModule("apps/web/src/features/grading/progress/StudentAiSummary.tsx");
  const failed = { state: "FAILED", generatedAt: null, evidenceHash: "a".repeat(64), error: "AI_MONTHLY_BUDGET_EXCEEDED", report: null };
  for (const [data, expected] of [
    [{ ...failed, quota: { availableMicrousd: 0, renewsAt: "2027-01-01T03:00:00.000Z" } }, /No te queda saldo de IA este mes\. Se renueva el 1 de enero\. Mirá tu saldo al pie del menú\./],
    [{ ...failed, quota: { availableMicrousd: 0 } }, /no alcanza para este pedido\. Mirá tu saldo al pie del menú\.<\//],
  ]) {
    const view = hookView(StudentAiSummary, gradingFixtureProps("StudentAiSummary", { api: { call: async () => data }, classroomId: "room", studentId: "student" }));
    try { await view.flush(); assert.match(renderToStaticMarkup(view.tree), expected); } finally { view.close(); }
  }
});
