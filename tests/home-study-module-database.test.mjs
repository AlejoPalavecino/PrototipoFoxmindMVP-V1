// Corte 4, parte 4b: «Seguí donde dejaste» contra una base migrada. Sólo carpetas propias y activas; el docente no lo ve.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { withAgendaDatabase } from './agenda-database-helpers.test.mjs';
import { homeFixture } from './foxmind-3d-repository-fixture.test.mjs';
import { createHomeService } from '../apps/api/src/modules/home/dashboard/application/service.ts';
import { createHomeUnitOfWork } from '../apps/api/src/modules/home/dashboard/infrastructure/unit-of-work.ts';

test('Inicio propone la carpeta propia y activa con la práctica más reciente, sin aciertos ni respuestas', { timeout: 120000 }, async () => {
  await withAgendaDatabase(async ({ transaction }) => transaction(async local => {
    const f = await homeFixture(local.query);
    const service = createHomeService(createHomeUnitOfWork(local.database, async (_tx, request) => request.userId));
    const ago = days => new Date(Date.parse(f.now) - days * 86_400_000).toISOString();
    const units = [{ id: 'u1', title: 'Unidad', topics: [{ id: 't1', title: 'Fracciones' }] }];
    const practice = (finalizedAt, questions = 4) => ({ id: randomUUID(), kind: 'QUIZ', title: 'Práctica', status: 'FINALIZED', finalizedAt,
      privatePractice: { questions: Array.from({ length: questions }, (_, n) => ({ id: `q${n}`, topicId: 't1', type: 'SINGLE', prompt: 'Consigna privada' })) },
      answers: { q0: 'respuesta privada' }, result: { questions: Array.from({ length: questions }, (_, n) => ({ id: `q${n}`, score: 0 })) } });
    async function folder(owner, status, name, practices) {
      const id = randomUUID();
      await local.query(`INSERT INTO study_folders(id,owner_id,status,state) VALUES($1,$2,$3,$4::jsonb)`, id, owner, status,
        JSON.stringify({ version: 1, fields: { name, subject: 'Matemática', bannerKey: 'math', units }, practices }));
      return id;
    }
    const read = async userId => (await service.read({ userId }, { timeZone: 'UTC' })).modules.study;

    assert.deepEqual(await read(f.outsider), { status: 'ready', items: [], totalItems: 0, nextCursor: null }, 'estudiante sin carpetas ni aulas');
    await folder(f.actor, 'ACTIVE', 'Vieja', [practice(ago(5))]);
    const reciente = await folder(f.actor, 'ACTIVE', 'Reciente', [practice(ago(9)), practice(ago(1), 6)]);
    await folder(f.actor, 'ACTIVE', 'Sin práctica', []);
    await folder(f.actor, 'DELETED', 'Borrada', [practice(ago(0.5))]);
    await folder(f.actor, 'ARCHIVED', 'Archivada', [practice(ago(0.5))]);
    await folder(f.actor, 'DRAFT', 'Borrador', [practice(ago(0.5))]);
    await folder(f.outsider, 'ACTIVE', 'Ajena', [practice(ago(0.2))]);
    await folder(f.teacherActor, 'ACTIVE', 'Del docente', [practice(ago(0.2))]);

    const mine = await read(f.actor);
    assert.equal(mine.status, 'ready');
    assert.equal(mine.totalItems, 3, 'cuenta sólo las carpetas activas propias');
    assert.deepEqual(mine.items.map(row => [row.id, row.title, row.lastPractice]), [[reciente, 'Reciente', { finalizedAt: ago(1), questions: 6 }]]);
    assert.deepEqual(mine.items[0].target, { kind: 'study-folder', folderId: reciente });
    assert.deepEqual(mine.items[0].suggestedTopic, { id: 't1', title: 'Fracciones', state: 'STRUGGLING' });
    const text = JSON.stringify(mine);
    for (const secret of ['respuesta privada', 'Consigna privada', 'score', 'answers']) assert.equal(text.includes(secret), false, secret);
    assert.deepEqual((await read(f.outsider)).items.map(row => row.title), ['Ajena']);
    assert.deepEqual(await read(f.teacherActor), { status: 'not-applicable' }, 'el docente no recibe el módulo aunque tenga carpetas');

    const page = await service.page({ userId: f.actor }, { timeZone: 'UTC', module: 'study', cursor: null });
    assert.deepEqual(page.page, mine);
  }));
});
