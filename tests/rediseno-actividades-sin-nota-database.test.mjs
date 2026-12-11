// Corte 7 del rediseño, parte 7a.2 (AT-12): una actividad sin nota publica la devolución sin nota. Cuenta para el
// cumplimiento y nunca como cero: queda fuera de promedios y de «Para reforzar». Base propia; sin proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { withAiDatabase, rollbackCase } from './classroom-ai-database.test.mjs';
import { fixture } from './activity-ai-fixture.test.mjs';

test('PostgreSQL: una devolución sin nota se publica sin nota y no entra en promedios (7a.2)', { timeout: 120000 }, () =>
  withAiDatabase(async ({ pool }) => rollbackCase(pool, async local => {
    const f = await fixture(local);
    const change = async operation => f.classrooms.changeActivities(f.T, f.room, { revision: await f.revision(), operation });
    const entregada = async gradingMode => {
      const { id } = await change({ action: 'create', type: 'ASSIGNMENT', gradingMode });
      await change({ action: 'save', id, payload: { title: `Ensayo ${gradingMode}`, unitIds: [], topicIds: f.topicIds.slice(0, 1),
        instructions: 'Escribí.', attachmentRequired: false, instructionFileIds: [], materialIds: [], deadline: null, allowLate: true, questions: [] } });
      await change({ action: 'publish', id });
      const session = await f.classrooms.startActivity(f.S, f.room, id, {});
      const editor = { ...f.S, headers: { 'x-attempt-editor': session.editor.token, 'x-attempt-epoch': session.editor.epoch } };
      await f.pool.query("UPDATE attempts SET opened_at=clock_timestamp()-interval '1 second' WHERE id=$1", [session.attempt.id]);
      await f.classrooms.submitPracticalAttempt(editor, f.room, session.attempt.id, { revision: session.attempt.revision, confirm: true });
      return { id, attempt: session.attempt.id };
    };
    const guardar = async (attempt, extra) => {
      const view = await f.classrooms.getAttemptGrading(f.T, f.room, attempt);
      return f.classrooms.saveAttemptGrading(f.T, f.room, attempt, { revision: view.revision, overallGrade: null, overallFeedback: null, questions: [], ...extra });
    };
    const publicar = async attempt => f.classrooms.publishAttemptGrade(f.T, f.room, attempt, { revision: await f.revision(), confirm: true });

    const sinNota = await entregada('UNGRADED');
    // Sin nota no admite nota, nota a mano ni rúbrica.
    await assert.rejects(guardar(sinNota.attempt, { overallGrade: '8.00' }), { code: 'INVALID_INPUT' });
    await assert.rejects(guardar(sinNota.attempt, { finalGradeOverride: '8.00' }), { code: 'INVALID_INPUT' });
    // Sin devolución queda pendiente y no se publica.
    let view = await guardar(sinNota.attempt, {});
    assert.equal(view.grade.pending, true); assert.equal(view.grade.finalGrade, null);
    await assert.rejects(publicar(sinNota.attempt), { code: 'CONFLICT' });
    view = await guardar(sinNota.attempt, { overallFeedback: 'Muy buena argumentación.' });
    assert.equal(view.grade.pending, false); assert.equal(view.grade.finalGrade, null); assert.equal(view.grade.calculatedGrade, null);
    view = await publicar(sinNota.attempt);
    assert.equal(view.grade.isPublished, true); assert.equal(view.grade.finalGrade, null);

    // El estudiante ve la devolución publicada sin nota.
    const resultado = await f.classrooms.getAttemptResult(f.S, f.room, sinNota.attempt);
    assert.equal(resultado.status, 'published'); assert.equal(resultado.grade.finalGrade, null);
    assert.equal(resultado.activity.gradingMode, 'UNGRADED'); assert.equal(resultado.grade.overallFeedback, 'Muy buena argumentación.');
    // Una corrección con motivo cambia una nota: sin nota no hay qué corregir.
    await assert.rejects(f.classrooms.correctPublishedGrade(f.T, f.room, sinNota.attempt,
      { revision: await f.revision(), newGrade: '7.00', reason: 'Revisión docente', confirm: true }), { code: 'CONFLICT' });

    // Cuenta para el cumplimiento, no para el promedio ni para «Para reforzar».
    const conNota = await entregada('GRADE');
    await guardar(conNota.attempt, { overallGrade: '4.00' });
    await publicar(conNota.attempt);
    const progreso = await f.classrooms.getProgress(f.S, f.room);
    const fila = progreso.activities.find(row => row.id === sinNota.id);
    assert.equal(fila.gradingMode, 'UNGRADED'); assert.equal(fila.grade, null); assert.equal(fila.publishedAttemptId, sinNota.attempt);
    assert.deepEqual(progreso.performance, { graded: 1, average: '4.00' }, 'nunca cuenta como cero');
    assert.equal(progreso.completion.delivered, 2);
    assert.deepEqual(progreso.topics.reinforce.map(row => row.graded), [1], 'sólo la nota publicada entra en «Para reforzar»');

    // La base lo sostiene aunque se escriba directo.
    for (const sentencia of [
      [`UPDATE attempt_grades SET final_grade=5 WHERE attempt_id=$1`, sinNota.attempt],
      [`UPDATE attempt_grades SET ungraded=true WHERE attempt_id=$1`, conNota.attempt],
    ]) {
      await f.pool.query('SAVEPOINT directo');
      await assert.rejects(f.pool.query(sentencia[0], [sentencia[1]]), { code: '23514' }, sentencia[0]);
      await f.pool.query('ROLLBACK TO SAVEPOINT directo');
    }
  })));
