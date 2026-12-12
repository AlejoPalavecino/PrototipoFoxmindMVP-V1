// Corte 11, parte 11c (REQ-001, ES-11): vista previa de sólo lectura del plan de un aula, antes de crear la carpeta.
// Sin base: el repositorio con una transacción falsa, el servicio, la ruta HTTP con un servicio falso y el proxy web.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { previewClassroomPlan, importClassroomPlan } from '../apps/api/src/modules/study/sources/infrastructure/sources.ts';
import { createStudyService } from '../apps/api/src/modules/study/folders/application/service.ts';
import { createStudyHandler } from '../apps/api/src/modules/study/folders/presentation/http.ts';

const room = 'a1111111-1111-4111-8111-111111111111';
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
function fakeTx(rooms) {
  const seen = [];
  return { seen, query: async (sql, ...args) => {
    seen.push(sql);
    if (/FROM classrooms c/u.test(sql)) return rooms;
    if (/FROM units/u.test(sql)) return [{ id: 'u1', title: 'Célula' }];
    return [{ id: 't1', unit_id: 'u1', title: 'Membrana' }, { id: 't2', unit_id: 'u1', title: 'Núcleo' }];
  } };
}

test('the preview reads the classroom and its plan without locking, and the import still locks', async () => {
  const tx = fakeTx([{ revision: 4n, name: 'Biología 3°A', subject: 'Biología', bannerKey: 'biology' }]);
  assert.deepEqual(await previewClassroomPlan(tx, 'student', room), {
    classroom: { id: room, name: 'Biología 3°A', subject: 'Biología', bannerKey: 'biology' },
    units: [{ id: 'u1', title: 'Célula', topics: [{ id: 't1', title: 'Membrana' }, { id: 't2', title: 'Núcleo' }] }],
  });
  assert.ok(tx.seen.every(sql => !/FOR SHARE|INSERT|UPDATE|DELETE/u.test(sql)));
  assert.match(tx.seen[0], /e\.student_id=\$1::uuid[\s\S]*p\.ended_at IS NULL/u);
  const locked = fakeTx([{ revision: 4n, name: 'x', subject: 'x', bannerKey: 'x' }]);
  assert.equal((await importClassroomPlan(locked, 'student', room)).revision, '4');
  assert.match(locked.seen[0], /FOR SHARE OF c,p$/u);
  assert.equal(await previewClassroomPlan(fakeTx([]), 'student', room), null);
});

test('the service answers FORBIDDEN outside a current membership and rejects ids that are not uuids', async () => {
  const runs = [];
  const service = createStudyService({
    uow: { run: async (_request, write, work) => { runs.push(write); return work({ tx: true }, 'student'); } },
    folders: { load: async () => assert.fail('no carga carpetas'), list: async () => [] },
    linkedClassrooms: async () => [],
    previewPlan: async (_tx, owner, id) => id === room ? { classroom: { id, name: 'Aula', subject: 'Biología', bannerKey: 'biology' }, units: [] } : null,
  });
  assert.equal((await service.classroomPlan({}, room)).classroom.id, room);
  await assert.rejects(service.classroomPlan({}, 'b1111111-1111-4111-8111-111111111111'), { code: 'FORBIDDEN' });
  await assert.rejects(service.classroomPlan({}, 'no-es-uuid'), { code: 'INVALID_INPUT' });
  assert.deepEqual(runs, [false, false]);
});

test('the route is a GET without query and calls the read-only service', async t => {
  const calls = [];
  const handler = createStudyHandler({ classroomPlan: async (_request, id) => { calls.push(id); return { classroom: { id }, units: [] }; } }, async () => {});
  const server = createServer((request, response) => handler(request, response, () => { response.writeHead(404); response.end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
  const url = `http://127.0.0.1:${server.address().port}/api/v1/study-folders/classroom-plans/${room}`;
  const ok = await fetch(url);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await ok.json(), { classroom: { id: room }, units: [] });
  assert.equal((await fetch(url + '?x=1')).status, 400);
  assert.equal((await fetch(url, { method: 'POST' })).status, 400);
  assert.deepEqual(calls, [room]);
});

test('the web proxy lets only GET through, and the client and contract read the preview', () => {
  const proxy = read('apps/web/src/application/server/study-proxy.ts');
  assert.match(proxy, /const classroomPlan=new RegExp\(`\^\$\{root\}\/classroom-plans\/\$\{uuid\}\$`,'i'\);/u);
  assert.match(proxy, /chatPreview\.test\(path\)\|\|classroomPlan\.test\(path\)\|\|path===`\$\{root\}\/reminders`\?\['GET'\]/u);
  assert.match(read('apps/web/src/features/study/folders/study-folder-persistence.ts'), /client\.call<StudyClassroomPlanPreview>\(`\/classroom-plans\/\$\{encodeURIComponent\(classroomId\)\}`\)/u);
  assert.match(read('apps/web/src/features/study/model/study-contracts.ts'), /export interface StudyClassroomPlanPreview \{/u);
  assert.match(read('apps/api/src/bootstrap/study-composition.ts'), /previewPlan: previewClassroomPlan,/u);
});
