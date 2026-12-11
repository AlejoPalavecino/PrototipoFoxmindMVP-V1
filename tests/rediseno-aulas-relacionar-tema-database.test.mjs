// Corte 5 del rediseño, parte 5d.3 (AU-5): desde un tema del plan se relacionan materiales y actividades que ya existen, de
// cualquier unidad, contra una base migrada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAiDatabase, rollbackCase } from './classroom-ai-database.test.mjs';
import { fixture } from './activity-ai-fixture.test.mjs';

async function readyFile(local, f, name) {
  const fileId = randomUUID(), digest = 'a'.repeat(64);
  await local.pool.query(`INSERT INTO files(id,updated_at,classroom_id,uploaded_by_id,storage_key,original_name,extension,size_bytes,
    validation_status,scan_status,validated_at,scanned_at,detected_mime_type)
    VALUES($1,now(),$2,$3,$4,$5,'pdf',10,'APPROVED','CLEAN',now(),now(),'application/pdf')`,
    [fileId, f.room, f.teacher, `p4/${fileId}/blob`, name]);
  await local.pool.query(`INSERT INTO uploads(id,updated_at,file_id,status,reserved_bytes,completed_at)
    VALUES($1,now(),$2,'COMPLETED',10,now())`, [randomUUID(), fileId]);
  await local.pool.query(`INSERT INTO file_custodies(file_id,purpose,phase,digest,validated_digest,scanned_digest)
    VALUES($1,'material','ready',$2,$2,$2)`, [fileId, digest]);
  return fileId;
}

/** Un aula con una segunda unidad («Sonido», temas Ondas y Eco): lo relacionado cruza unidades. */
async function aula(local) {
  const f = await fixture(local), foreign = await fixture(local);
  await f.seedPlan({ action: 'addUnit', name: 'Sonido' });
  const second = (await f.classrooms.detail(f.T, f.room)).units.find(unit => unit.name === 'Sonido');
  for (const name of ['Ondas', 'Eco']) await f.seedPlan({ action: 'addTopic', unitId: second.id, name });
  const [ondas, eco] = (await f.classrooms.detail(f.T, f.room)).units.find(unit => unit.id === second.id).topics.map(topic => topic.id);
  return { f, foreign, second, ondas, eco, origen: f.topicIds[0] };
}

test('Desde un tema se relacionan materiales de cualquier unidad; permisos, revisión y estados se respetan', { timeout: 120000 }, () =>
  withAiDatabase(async ({ pool }) => rollbackCase(pool, async local => {
    const { f, foreign, second, ondas, eco, origen } = await aula(local);
    const post = (actor, operation, revision) => (revision ? Promise.resolve(revision) : f.revision())
      .then(value => f.classrooms.changeLibrary(actor, f.room, { revision: value, operation }));
    const list = actor => f.classrooms.listMaterials(actor, f.room);
    await post(f.T, { action: 'publish', title: 'Guía', fileId: await readyFile(local, f, 'guia.pdf'), unitId: f.unitId, topicId: origen });
    await post(f.T, { action: 'publish', title: 'Mapa', fileId: await readyFile(local, f, 'mapa.pdf'), unitId: null, topicId: null });
    await post(f.T, { action: 'publish', title: 'Eco', fileId: await readyFile(local, f, 'eco.pdf'), unitId: second.id, topicId: eco });
    const byTitle = async title => (await list(f.T)).find(item => item.title === title);
    const [guia, mapa, propio] = [await byTitle('Guía'), await byTitle('Mapa'), await byTitle('Eco')];

    const before = await f.revision();
    await assert.rejects(post(f.S, { action: 'relateTopic', topicId: eco, materialIds: [guia.id] }), { code: 'FORBIDDEN' }, 'el estudiante no');
    await assert.rejects(post(f.O, { action: 'relateTopic', topicId: eco, materialIds: [guia.id] }), { code: 'FORBIDDEN' }, 'un ajeno tampoco');
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: foreign.topicIds[0], materialIds: [guia.id] }), { code: 'FORBIDDEN' },
      'un tema de otra aula');
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [randomUUID()] }), { code: 'FORBIDDEN' },
      'un material que no es del aula');
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [propio.id] }), { code: 'INVALID_INPUT' },
      'el que nace en el tema no se relaciona con él');
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [guia.id, guia.id.toUpperCase()] }), { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, materialIds: Array.from({ length: 201 }, () => randomUUID()) }),
      { code: 'INVALID_INPUT' }, 'hasta 200 materiales');
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: 'eco', materialIds: [] }), { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco }), { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [], id: guia.id }), { code: 'INVALID_INPUT' });
    assert.equal(await f.revision(), before);

    await post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [guia.id, mapa.id] });
    assert.notEqual(await f.revision(), before, 'relacionar avanza la revisión');
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [] }, before), { code: 'CONFLICT' });
    assert.deepEqual((await byTitle('Guía')).relatedTopicIds, [eco]);
    assert.deepEqual((await list(f.S)).find(item => item.id === mapa.id).relatedTopicIds, [eco], 'el estudiante lo ve');
    // Lo que se relacionó desde el material sigue: relacionar desde el tema sólo cambia ese tema.
    await post(f.T, { action: 'relate', id: guia.id, topicIds: [ondas, eco] });
    await post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [mapa.id] });
    assert.deepEqual((await byTitle('Guía')).relatedTopicIds, [ondas]);
    assert.deepEqual((await byTitle('Mapa')).relatedTopicIds, [eco]);
    await post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [] });
    assert.deepEqual((await byTitle('Mapa')).relatedTopicIds, []);

    // Un material borrado no se relaciona.
    await post(f.T, { action: 'delete', id: mapa.id, confirm: true });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [mapa.id] }), { code: 'CONFLICT' });
    // Un aula archivada no acepta cambios.
    await local.pool.query('UPDATE classrooms SET archived_at=now() WHERE id=$1', [f.room]);
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, materialIds: [guia.id] }));
    assert.deepEqual((await byTitle('Guía')).relatedTopicIds, [ondas]);
  })));

test('Desde un tema se relacionan actividades de cualquier unidad; el tema donde nace no se toca', { timeout: 120000 }, () =>
  withAiDatabase(async ({ pool }) => rollbackCase(pool, async local => {
    const { f, foreign, ondas, eco, origen } = await aula(local);
    const post = (actor, operation, revision) => (revision ? Promise.resolve(revision) : f.revision())
      .then(value => f.classrooms.changeActivities(actor, f.room, { revision: value, operation }));
    const crear = async (title, topicIds) => {
      const { id } = await post(f.T, { action: 'create', type: 'ASSIGNMENT' });
      if (topicIds) await post(f.T, { action: 'metadata', id, title, unitId: topicIds.length ? f.unitId : null, topicIds });
      return id;
    };
    const informe = await crear('Informe', [origen]), suelta = await crear('Suelta', []);
    const temas = async id => (await f.classrooms.listActivities(f.T, f.room)).activities.find(item => item.id === id).topicIds;

    const before = await f.revision();
    await assert.rejects(post(f.S, { action: 'relateTopic', topicId: eco, activityIds: [informe] }), { code: 'FORBIDDEN' });
    await assert.rejects(post(f.O, { action: 'relateTopic', topicId: eco, activityIds: [informe] }), { code: 'FORBIDDEN' });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: foreign.topicIds[0], activityIds: [informe] }), { code: 'FORBIDDEN' });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, activityIds: [randomUUID()] }), { code: 'FORBIDDEN' });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: origen, activityIds: [informe] }), { code: 'INVALID_INPUT' },
      'el tema donde nace no se relaciona');
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, activityIds: [informe, informe.toUpperCase()] }), { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, activityIds: Array.from({ length: 101 }, () => randomUUID()) }),
      { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, activityIds: [], id: informe }), { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco }), { code: 'INVALID_INPUT' });
    assert.equal(await f.revision(), before);

    // Relacionar suma el tema al final; una actividad sin temas pasa a nacer en él.
    await post(f.T, { action: 'relateTopic', topicId: eco, activityIds: [informe, suelta] });
    assert.notEqual(await f.revision(), before);
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, activityIds: [] }, before), { code: 'CONFLICT' });
    assert.deepEqual(await temas(informe), [origen, eco]);
    assert.deepEqual(await temas(suelta), [eco]);
    const [sueltaFila] = (await local.pool.query('SELECT unit_id,topic_id FROM activities WHERE id=$1', [suelta])).rows;
    assert.deepEqual(sueltaFila, { unit_id: (await f.classrooms.detail(f.T, f.room)).units[1].id, topic_id: eco });
    // Repetir el pedido no duplica; la que ya nace en el tema no se vuelve a pedir; otro tema se suma después.
    await post(f.T, { action: 'relateTopic', topicId: eco, activityIds: [informe] });
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, activityIds: [informe, suelta] }), { code: 'INVALID_INPUT' });
    await post(f.T, { action: 'relateTopic', topicId: ondas, activityIds: [informe] });
    assert.deepEqual(await temas(informe), [origen, eco, ondas]);
    // Quitar lo saca de las relacionadas, pero no de la que nace en el tema.
    await post(f.T, { action: 'relateTopic', topicId: eco, activityIds: [] });
    assert.deepEqual(await temas(informe), [origen, ondas]);
    assert.deepEqual(await temas(suelta), [eco], 'en la que nace en el tema, el tema se queda');
    const guardados = async id => (await local.pool.query('SELECT topic_id FROM activity_topics WHERE activity_id=$1 ORDER BY position', [id])).rows
      .map(row => row.topic_id);
    assert.deepEqual(await guardados(suelta), [eco], 'la fila del tema donde nace sigue guardada');
    assert.deepEqual(await guardados(informe), [origen, ondas]);
    // Publicada, el estudiante la ve en el tema relacionado.
    await post(f.T, { action: 'save', id: informe, payload: { title: 'Informe', unitIds: [], topicIds: [origen, ondas], instructions: 'Escribí.',
      attachmentRequired: false, instructionFileIds: [], materialIds: [], questions: [], deadline: null, allowLate: false } });
    await post(f.T, { action: 'publish', id: informe });
    assert.deepEqual((await f.classrooms.listActivities(f.S, f.room)).activities.find(item => item.id === informe).topicIds, [origen, ondas]);
    await local.pool.query('UPDATE classrooms SET archived_at=now() WHERE id=$1', [f.room]);
    await assert.rejects(post(f.T, { action: 'relateTopic', topicId: eco, activityIds: [informe] }));
    assert.deepEqual(await temas(informe), [origen, ondas]);
  })));
