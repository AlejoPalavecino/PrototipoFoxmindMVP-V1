// Corte 5 del rediseño, parte 5f.2 (AU-14): «Lo que mejor te sale» y «Para reforzar» en el progreso propio del estudiante,
// sólo de notas publicadas y por tema del plan. Base propia; sin proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { withAiDatabase, rollbackCase } from './classroom-ai-database.test.mjs';
import { fixture } from './activity-ai-fixture.test.mjs';

test('PostgreSQL: los temas que mejor le salen y los que conviene reforzar salen sólo de notas publicadas (5f.2)', { timeout: 120000 }, () =>
  withAiDatabase(async ({ pool }) => rollbackCase(pool, async local => {
    const f = await fixture(local);
    const [exposicion] = f.topicIds;
    await f.seedPlan({ action: 'addTopic', unitId: f.unitId, name: 'Velocidad' });
    await f.seedPlan({ action: 'addTopic', unitId: f.unitId, name: 'Diafragma' });
    await f.seedPlan({ action: 'addTopic', unitId: f.unitId, name: 'Encuadre' });
    const temas = (await f.classrooms.detail(f.T, f.room)).units[0].topics;
    const id = name => temas.find(topic => topic.name === name).id;
    const change = async operation => f.classrooms.changeActivities(f.T, f.room, { revision: await f.revision(), operation });
    // Una entrega práctica del estudiante, corregida con la nota pedida; publicada o no.
    const corregida = async (title, topicIds, nota, publicar = true) => {
      const { id: activityId } = await change({ action: 'create', type: 'ASSIGNMENT' });
      await change({ action: 'save', id: activityId, payload: { title, unitIds: [], topicIds, instructions: 'Resolvé.',
        attachmentRequired: false, instructionFileIds: [], materialIds: [], deadline: null, allowLate: true, questions: [] } });
      await change({ action: 'publish', id: activityId });
      const session = await f.classrooms.startActivity(f.S, f.room, activityId, {});
      const editor = { ...f.S, headers: { 'x-attempt-editor': session.editor.token, 'x-attempt-epoch': session.editor.epoch } };
      await f.pool.query("UPDATE attempts SET opened_at=clock_timestamp()-interval '1 second' WHERE id=$1", [session.attempt.id]);
      await f.classrooms.submitPracticalAttempt(editor, f.room, session.attempt.id, { revision: session.attempt.revision, confirm: true });
      let view = await f.classrooms.getAttemptGrading(f.T, f.room, session.attempt.id);
      view = await f.classrooms.saveAttemptGrading(f.T, f.room, session.attempt.id,
        { revision: view.revision, overallGrade: nota, overallFeedback: null, questions: [] });
      if (publicar) await f.classrooms.publishAttemptGrade(f.T, f.room, session.attempt.id, { revision: await f.revision(), confirm: true });
      return activityId;
    };
    const temasDelEstudiante = async () => (await f.classrooms.getProgress(f.S, f.room)).topics;

    assert.deepEqual(await temasDelEstudiante(), { best: [], reinforce: [] }, 'sin notas publicadas no hay temas');
    await corregida('Exposición A', [exposicion], '9.00');
    await corregida('Exposición B', [exposicion, id('Velocidad')], '8.00');
    await corregida('Diafragma', [id('Diafragma')], '4.50');
    await corregida('Velocidad', [id('Velocidad')], '5.00');
    // Una corrección guardada sin publicar no cuenta.
    await corregida('Encuadre', [id('Encuadre')], '2.00', false);

    const { best, reinforce } = await temasDelEstudiante();
    assert.deepEqual(best, [{ topicId: exposicion, name: 'Exposición', average: '8.50', graded: 2 }]);
    assert.deepEqual(reinforce, [
      { topicId: id('Diafragma'), name: 'Diafragma', average: '4.50', graded: 1 },
      { topicId: id('Velocidad'), name: 'Velocidad', average: '6.50', graded: 2 },
    ].filter(row => Number(row.average) < 6), 'Velocidad promedia 6,50: no es para reforzar');
    assert.equal(reinforce.some(row => row.name === 'Encuadre'), false, 'lo no publicado no aparece');

    // Sólo el propio estudiante: la vista del docente y la ficha no lo traen.
    const docente = await f.classrooms.getProgress(f.T, f.room);
    assert.equal(docente.scope, 'classroom'); assert.equal('topics' in docente, false);
    const ficha = await f.classrooms.getStudentProgress(f.T, f.room, f.student);
    assert.equal('topics' in ficha, false);
  })));
