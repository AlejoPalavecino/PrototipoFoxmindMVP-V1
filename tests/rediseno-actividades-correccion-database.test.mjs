// Corte 7 del rediseño, parte 7a.1 (AT-12): «Cómo se corrige» se elige al crear, se cambia hasta la primera entrega
// y la rúbrica es obligatoria sólo con rúbrica. Base propia; sin proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { withAiDatabase, rollbackCase } from './classroom-ai-database.test.mjs';
import { fixture } from './activity-ai-fixture.test.mjs';

const rubrica = [{ name: 'Claridad', description: 'Explica con sus palabras.', weight: 100 }];

test('PostgreSQL: «Cómo se corrige» se elige al crear, se cambia hasta la primera entrega y queda fijo (7a.1)', { timeout: 120000 }, () =>
  withAiDatabase(async ({ pool }) => rollbackCase(pool, async local => {
    const f = await fixture(local);
    const change = async operation => f.classrooms.changeActivities(f.T, f.room, { revision: await f.revision(), operation });
    const detalle = async id => (await f.classrooms.activityDetail(f.T, f.room, id)).activity;
    const contenido = extra => ({ title: 'Ensayo', unitIds: [], topicIds: f.topicIds.slice(0, 1), instructions: 'Escribí.',
      attachmentRequired: false, instructionFileIds: [], materialIds: [], deadline: null, allowLate: true, questions: [], ...extra });

    // Sin elegir, nace con nota; se puede elegir al crear.
    const { id: conNota } = await change({ action: 'create', type: 'ASSIGNMENT' });
    assert.equal((await detalle(conNota)).gradingMode, 'GRADE');
    const { id: sinNota } = await change({ action: 'create', type: 'ASSIGNMENT', gradingMode: 'UNGRADED' });
    const vista = await detalle(sinNota);
    assert.equal(vista.gradingMode, 'UNGRADED'); assert.equal(vista.gradingModeLocked, false);
    await assert.rejects(change({ action: 'create', type: 'ASSIGNMENT', gradingMode: 'OTRO' }), { code: 'INVALID_INPUT' });

    // Con rúbrica, publicar exige la rúbrica; con nota o sin nota, no.
    const { id: conRubrica } = await change({ action: 'create', type: 'ASSIGNMENT', gradingMode: 'RUBRIC' });
    await change({ action: 'save', id: conRubrica, payload: contenido() });
    await assert.rejects(change({ action: 'publish', id: conRubrica }), { code: 'INVALID_INPUT' });
    await change({ action: 'save', id: conRubrica, payload: contenido({ evaluationRubric: rubrica }) });
    await change({ action: 'publish', id: conRubrica });
    await change({ action: 'save', id: sinNota, payload: contenido() });
    await change({ action: 'publish', id: sinNota });
    // Una publicada no pasa a «con rúbrica» sin rúbrica, ni por guardado ni por el comando propio.
    await assert.rejects(change({ action: 'save', id: sinNota, payload: contenido({ gradingMode: 'RUBRIC' }) }), { code: 'INVALID_INPUT' });
    await assert.rejects(change({ action: 'gradingMode', id: sinNota, gradingMode: 'RUBRIC' }), { code: 'INVALID_INPUT' });
    // El guardado también lo cambia.
    await change({ action: 'save', id: conNota, payload: contenido({ gradingMode: 'UNGRADED' }) });
    assert.equal((await detalle(conNota)).gradingMode, 'UNGRADED');

    // Con un intento abierto el contenido ya no se guarda, pero el modo se cambia hasta la entrega.
    const session = await f.classrooms.startActivity(f.S, f.room, sinNota, {});
    await assert.rejects(change({ action: 'save', id: sinNota, payload: contenido({ gradingMode: 'GRADE' }) }), { code: 'CONFLICT' });
    await change({ action: 'gradingMode', id: sinNota, gradingMode: 'GRADE' });
    assert.equal((await detalle(sinNota)).gradingMode, 'GRADE');
    const editor = { ...f.S, headers: { 'x-attempt-editor': session.editor.token, 'x-attempt-epoch': session.editor.epoch } };
    await f.pool.query("UPDATE attempts SET opened_at=clock_timestamp()-interval '1 second' WHERE id=$1", [session.attempt.id]);
    await f.classrooms.submitPracticalAttempt(editor, f.room, session.attempt.id, { revision: session.attempt.revision, confirm: true });

    // Desde la primera entrega queda fijo, también escribiendo directo en la base.
    assert.equal((await detalle(sinNota)).gradingModeLocked, true);
    await assert.rejects(change({ action: 'gradingMode', id: sinNota, gradingMode: 'UNGRADED' }), { code: 'CONFLICT' });
    await f.pool.query('SAVEPOINT fijo');
    await assert.rejects(f.pool.query(`UPDATE activities SET grading_mode='UNGRADED' WHERE id=$1`, [sinNota]), { code: '23514' });
    await f.pool.query('ROLLBACK TO SAVEPOINT fijo');
    await f.pool.query(`UPDATE activities SET grading_mode='GRADE' WHERE id=$1`, [sinNota]);

    // El estudiante ve cómo se corrige, pero no si quedó fijo.
    const delEstudiante = (await f.classrooms.activityDetail(f.S, f.room, sinNota)).activity;
    assert.equal(delEstudiante.gradingMode, 'GRADE'); assert.equal('gradingModeLocked' in delEstudiante, false);
  })));

test('PostgreSQL: la migración deja con rúbrica sólo las actividades que ya tenían rúbrica (7a.1)', { timeout: 120000 }, () =>
  withAiDatabase(async ({ pool }) => rollbackCase(pool, async local => {
    const { rows } = await local.pool.query(`SELECT count(*)::int AS n FROM activities
      WHERE grading_mode <> (CASE WHEN jsonb_array_length(evaluation_rubric) > 0 THEN 'RUBRIC' ELSE 'GRADE' END)::"GradingMode"`);
    assert.equal(rows[0].n, 0);
    const { rows: [columna] } = await local.pool.query(`SELECT column_default, is_nullable FROM information_schema.columns
      WHERE table_name='activities' AND column_name='grading_mode'`);
    assert.equal(columna.is_nullable, 'NO'); assert.match(columna.column_default, /'GRADE'/);
  })));
