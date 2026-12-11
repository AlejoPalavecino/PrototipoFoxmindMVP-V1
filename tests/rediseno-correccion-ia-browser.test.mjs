// Corte 14, parte 14c: «Corregir con Foxy» en la aplicación real, con cuentas sintéticas y un proveedor de corrección
// sintético (sin red ni gasto). El docente pide la corrección de una entrega con rúbrica, ve la propuesta con un nivel
// por criterio, la usa y la corrección queda privada con esos niveles; el estudiante no ve nada hasta que se publique.
// Ajustes del aula ya no muestra el interruptor. Las capturas quedan en la carpeta de evidencia del recorrido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { openClassroom } from './p6-integration-helpers.mjs';
import { openTeacherActivity } from './p8-current-ui-helpers.mjs';
import { withJourney, ok, rootOf, detail, changeActivity, editorHeaders, selectClassroomSection,
  openFirstDeliveryForGrading } from './p9-journey-helpers-current.mjs';

const criteria = [{ name: 'Planteo', description: 'Define la incógnita con su unidad.', weight: 60 },
  { name: 'Resolución', description: 'Resuelve sin errores y verifica.', weight: 40 }];
const pedidos = [];
const gradingProvider = {
  countGradingAiTokens: async () => 200,
  generateGradingAi: async input => {
    pedidos.push(input.evidence);
    return { json: { schemaVersion: 'grading-proposal-v2', overallGrade: '8.60', overallFeedback: 'Muy buen planteo: definiste la incógnita con su unidad.',
      questions: [], warnings: [], rubricMarks: (input.evidence.criteria ?? []).map(c => ({ criterionIndex: c.index, level: c.index === 0 ? 'ACHIEVED' : 'IN_PROGRESS' })) },
    inputTokens: 200, outputTokens: 120 };
  },
};
const desborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('Corregir con Foxy: pedir, ver los niveles propuestos y usarlos sin publicar', { timeout: 300000 }, async () => {
  await withJourney('correccion-ia', async world => {
    const { T, S, room, runtime, scratch } = world, root = rootOf(room);
    // Una actividad con rúbrica, entregada por el estudiante. Confirmar la entrega no encola nada (AU-1).
    const state = await detail(T.page, room);
    const { id } = await changeActivity(T.page, room, { action: 'create', type: 'ASSIGNMENT', gradingMode: 'RUBRIC' });
    const titulo = 'Ecuaciones de la vida cotidiana';
    await changeActivity(T.page, room, { action: 'save', id, payload: { title: titulo, unitId: state.units[0].id, topicId: state.units[0].topics[0].id,
      objective: 'Plantear y resolver una ecuación.', instructions: 'Planteá la ecuación y resolvela.', attachmentRequired: false,
      instructionFileIds: [], materialIds: [], deadline: null, allowLate: true, questions: [], evaluationRubric: criteria } });
    await changeActivity(T.page, room, { action: 'publish', id });
    const session = await ok(S.page, 'POST', `${root}/activities/${id}/start`, {});
    const attemptId = session.attempt.id, headers = editorHeaders(session.editor);
    const escrita = await ok(S.page, 'POST', `${root}/attempts/${attemptId}/practical-response`, { revision: session.attempt.revision, text: '3x + 600 = 9600, así que x = 3000.' }, headers);
    await delay(1100);
    await ok(S.page, 'POST', `${root}/attempts/${attemptId}/submit-practical`, { revision: escrita.revision ?? escrita.attempt?.revision ?? session.attempt.revision, confirm: true }, headers);
    assert.equal((await runtime.db.query('SELECT count(*)::int n FROM grading_ai_jobs')).rows[0].n, 0, 'entregar no encola la corrección');

    const page = T.page;
    await page.setViewportSize({ width: 1280, height: 900 });
    await openClassroom(page, runtime.origin, room.name ?? `P9 ${world.label} classroom`);
    await selectClassroomSection(page, 'activities', 'Actividades');
    await openTeacherActivity(page, titulo);
    await openFirstDeliveryForGrading(page);
    const mesa = page.getByRole('region', { name: 'Corrección privada del intento', exact: true });
    const tarjeta = mesa.getByRole('region', { name: 'Corregir con Foxy', exact: true });
    await tarjeta.getByText('no se publica nada', { exact: false }).waitFor();
    await page.screenshot({ path: join(scratch, 'corregir-con-foxy-1280.png'), fullPage: true });

    await tarjeta.getByRole('button', { name: 'Corregir con Foxy', exact: true }).click();
    await tarjeta.getByText('Propuesta de Foxy', { exact: true }).waitFor({ timeout: 90000 });
    assert.equal(pedidos.length, 1);
    assert.deepEqual(pedidos[0].criteria.map(c => c.name), ['Planteo', 'Resolución'], 'Foxy recibe la rúbrica congelada');
    const propuesta = await tarjeta.innerText();
    assert.match(propuesta, /8,60/); assert.match(propuesta, /Planteo\s+Logrado/); assert.match(propuesta, /Resolución\s+En proceso/);
    await page.screenshot({ path: join(scratch, 'propuesta-de-foxy-1280.png'), fullPage: true });

    await tarjeta.getByRole('button', { name: 'Usar la propuesta', exact: true }).click();
    await tarjeta.getByText('quedó como tu corrección privada', { exact: false }).waitFor();
    const privada = await ok(page, 'GET', `${root}/attempts/${attemptId}/grading`);
    assert.equal(privada.grade.isPublished, false);
    assert.deepEqual(privada.grade.rubricMarks.map(mark => mark.score), ['10', '6.5']);
    assert.deepEqual(await ok(S.page, 'GET', `${root}/attempts/${attemptId}/result`), { status: 'pending', attemptId });
    await mesa.getByRole('radiogroup', { name: /Planteo/ }).getByRole('radio', { name: /^Logrado/ }).waitFor();
    assert.equal(await mesa.getByRole('radiogroup', { name: /Planteo/ }).getByRole('radio', { name: /^Logrado/ }).getAttribute('aria-checked'), 'true');
    assert.ok(await tarjeta.getByRole('button', { name: 'Corregir con Foxy', exact: true }).isVisible(), 'se puede volver a pedir después de usarla');

    for (const ancho of [390, 768]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.evaluate(() => document.fonts.ready);
      const sobra = await desborde(page);
      assert.ok(sobra <= 0, `${ancho} px: ${sobra} px de desborde`);
      await page.screenshot({ path: join(scratch, `corregir-con-foxy-${ancho}.png`), fullPage: true });
    }

    // REQ-006: Ajustes del aula ya no ofrece la corrección asistida.
    await page.setViewportSize({ width: 1280, height: 900 });
    await openClassroom(page, runtime.origin, room.name ?? `P9 ${world.label} classroom`);
    await selectClassroomSection(page, 'settings', 'Ajustes');
    await page.getByRole('heading', { name: 'Datos del aula', exact: true }).waitFor();
    assert.equal(await page.getByRole('switch').count(), 0);
    assert.equal(await page.getByText('Corrección asistida', { exact: true }).count(), 0);
  }, { gradingProvider });
});
