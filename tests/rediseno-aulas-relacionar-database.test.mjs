// Corte 5 del rediseño, parte 5d.1 (AU-5): relacionar un material con otros temas del plan, contra una base migrada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAiDatabase, rollbackCase } from './classroom-ai-database.test.mjs';
import { fixture } from './activity-ai-fixture.test.mjs';

async function readyFile(local, f, name = 'guia.pdf') {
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

test('El docente relaciona un material con temas de otras unidades; la revisión del aula y los permisos se respetan',
  { timeout: 120000 }, () => withAiDatabase(async ({ pool }) => rollbackCase(pool, async local => {
    const f = await fixture(local), foreign = await fixture(local);
    // Una segunda unidad con dos temas: lo relacionado cruza unidades.
    await f.seedPlan({ action: 'addUnit', name: 'Sonido' });
    const second = (await f.classrooms.detail(f.T, f.room)).units.find(unit => unit.name === 'Sonido');
    await f.seedPlan({ action: 'addTopic', unitId: second.id, name: 'Ondas' });
    await f.seedPlan({ action: 'addTopic', unitId: second.id, name: 'Eco' });
    const [ondas, eco] = (await f.classrooms.detail(f.T, f.room)).units.find(unit => unit.id === second.id).topics.map(topic => topic.id);
    const origen = f.topicIds[0];
    const post = (actor, operation, revision) => (revision ? Promise.resolve(revision) : f.revision())
      .then(value => f.classrooms.changeLibrary(actor, f.room, { revision: value, operation }));
    await post(f.T, { action: 'publish', title: 'Guía', fileId: await readyFile(local, f), unitId: f.unitId, topicId: origen });
    const list = actor => f.classrooms.listMaterials(actor, f.room);
    const [material] = await list(f.T);
    assert.deepEqual(material.relatedTopicIds, [], 'un material nuevo no tiene temas relacionados');

    const before = await f.revision();
    // Caminos negativos: no cambian la revisión ni lo relacionado.
    await assert.rejects(post(f.S, { action: 'relate', id: material.id, topicIds: [ondas] }), { code: 'FORBIDDEN' }, 'el estudiante no relaciona');
    await assert.rejects(post(f.O, { action: 'relate', id: material.id, topicIds: [ondas] }), { code: 'FORBIDDEN' }, 'un ajeno tampoco');
    await assert.rejects(post(f.T, { action: 'relate', id: material.id, topicIds: [foreign.topicIds[0]] }), { code: 'FORBIDDEN' },
      'un tema de otra aula no se puede relacionar');
    await assert.rejects(post(f.T, { action: 'relate', id: material.id, topicIds: [origen] }), { code: 'INVALID_INPUT' },
      'el tema de origen no se repite como relacionado');
    await assert.rejects(post(f.T, { action: 'relate', id: material.id, topicIds: [ondas, ondas.toUpperCase()] }), { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relate', id: material.id, topicIds: 'nada' }), { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relate', id: material.id, topicIds: Array.from({ length: 51 }, () => randomUUID()) }),
      { code: 'INVALID_INPUT' }, 'hasta 50 temas');
    await assert.rejects(post(f.T, { action: 'relate', id: material.id }), { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relate', id: material.id, topicIds: [ondas], title: 'x' }), { code: 'INVALID_INPUT' });
    await assert.rejects(post(f.T, { action: 'relate', id: randomUUID(), topicIds: [ondas] }), { code: 'FORBIDDEN' });
    assert.equal(await f.revision(), before);
    assert.deepEqual((await list(f.T))[0].relatedTopicIds, []);

    // Con una revisión vieja, el aula responde conflicto.
    await post(f.T, { action: 'relate', id: material.id, topicIds: [eco, ondas] });
    await assert.rejects(post(f.T, { action: 'relate', id: material.id, topicIds: [] }, before), { code: 'CONFLICT' });
    assert.notEqual(await f.revision(), before, 'relacionar avanza la revisión del aula');
    // Se listan en el orden del plan, no en el pedido; el estudiante también los ve.
    assert.deepEqual((await list(f.T))[0].relatedTopicIds, [ondas, eco]);
    assert.deepEqual((await list(f.S))[0].relatedTopicIds, [ondas, eco]);
    assert.equal((await list(f.T))[0].topicId, origen, 'el tema de origen se conserva');

    // Reemplazar deja exactamente los pedidos; vacío quita todos.
    await post(f.T, { action: 'relate', id: material.id, topicIds: [eco] });
    assert.deepEqual((await list(f.T))[0].relatedTopicIds, [eco]);

    // Si el material pasa a tener de origen un tema relacionado, ese tema deja de figurar dos veces.
    await post(f.T, { action: 'organize', id: material.id, title: 'Guía', unitId: second.id, topicId: eco });
    const [movido] = await list(f.T);
    assert.equal(movido.topicId, eco);
    assert.deepEqual(movido.relatedTopicIds, []);
    await post(f.T, { action: 'relate', id: material.id, topicIds: [origen, ondas] });
    await post(f.T, { action: 'relate', id: material.id, topicIds: [] });
    assert.deepEqual((await list(f.T))[0].relatedTopicIds, []);

    // Borrar el material quita sus temas relacionados; relacionar un borrado es un conflicto.
    await post(f.T, { action: 'relate', id: material.id, topicIds: [ondas] });
    await post(f.T, { action: 'delete', id: material.id, confirm: true });
    assert.equal((await local.pool.query('SELECT count(*)::int AS n FROM material_topics WHERE material_id=$1', [material.id])).rows[0].n, 0);
    await assert.rejects(post(f.T, { action: 'relate', id: material.id, topicIds: [ondas] }), { code: 'CONFLICT' });

    // Un aula archivada no acepta cambios.
    await post(f.T, { action: 'publish', title: 'Otra', fileId: await readyFile(local, f, 'otra.pdf'), unitId: null, topicId: null });
    const otra = (await list(f.T)).find(item => item.title === 'Otra');
    await local.pool.query('UPDATE classrooms SET archived_at=now() WHERE id=$1', [f.room]);
    await assert.rejects(post(f.T, { action: 'relate', id: otra.id, topicIds: [ondas] }));
    assert.deepEqual((await list(f.T)).find(item => item.id === otra.id).relatedTopicIds, []);
  })));

test('La base rechaza relacionar un material con un tema de otra aula aunque se escriba directo', { timeout: 120000 }, () =>
  withAiDatabase(async ({ pool }) => rollbackCase(pool, async local => {
    const f = await fixture(local), foreign = await fixture(local);
    await f.classrooms.changeLibrary(f.T, f.room, { revision: await f.revision(), operation: { action: 'publish', title: 'Guía',
      fileId: await readyFile(local, f), unitId: null, topicId: null } });
    const [material] = await f.classrooms.listMaterials(f.T, f.room);
    await local.pool.query('SAVEPOINT cruzado');
    await assert.rejects(local.pool.query(`INSERT INTO material_topics(material_id,topic_id,unit_id,classroom_id) VALUES($1,$2,$3,$4)`,
      [material.id, foreign.topicIds[0], foreign.unitId, f.room]), { code: '23503' });
    await local.pool.query('ROLLBACK TO SAVEPOINT cruzado');
    await assert.rejects(local.pool.query(`INSERT INTO material_topics(material_id,topic_id,unit_id,classroom_id) VALUES($1,$2,$3,$4)`,
      [material.id, foreign.topicIds[0], foreign.unitId, foreign.room]), { code: '23503' });
  })));
