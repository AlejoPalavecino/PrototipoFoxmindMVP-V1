// Corte 11, parte 11a (REQ-001): el resumen de carpeta suma `progressShared` para «Compartida / Sólo vos».
// Sin red ni base: el servicio con puertos falsos, la consulta del repositorio y el cableado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStudyService } from '../apps/api/src/modules/study/folders/application/service.ts';
import { studyProgressSharingRepository } from '../apps/api/src/modules/study/sharing/infrastructure/repository.ts';

const row = id => ({ id, owner_id: 'owner', status: 'ACTIVE', revision: 1n, created_at: new Date('2026-12-01T10:00:00Z'),
  updated_at: new Date('2026-12-02T10:00:00Z'), topics: [], scores: [],
  fields: { name: id, subject: 'Biología', academicYear: 2026, bannerKey: 'biology', linkedClassroomId: null, planFileId: null } });

function service(rows, shared) {
  const calls = [];
  const options = {
    uow: { run: async (_request, _write, work) => work({ tx: true }, 'owner') },
    folders: { load: async () => assert.fail('el listado no carga carpetas completas'), list: async () => rows },
    linkedClassrooms: async () => [],
    ...(shared ? { sharedFolderIds: async (_tx, owner) => { calls.push(owner); return shared; } } : {}),
  };
  return { list: () => createStudyService(options).list({}), calls };
}

test('each folder says whether its progress is shared today, with one query for the whole collection', async () => {
  const { list, calls } = service([row('bio'), row('mate')], ['bio']);
  const { items } = await list();
  assert.deepEqual(items.map(item => [item.id, item.progressShared]), [['bio', true], ['mate', false]]);
  assert.deepEqual(calls, ['owner']);
});

test('without folders it does not ask, and without the sharing port every folder reads as not shared', async () => {
  const empty = service([], []);
  assert.deepEqual((await empty.list()).items, []);
  assert.deepEqual(empty.calls, []);
  assert.equal((await service([row('bio')]).list()).items[0].progressShared, false);
});

test('the shared folders use the same rule as what the teacher sees: active, linked, classroom not archived, current membership', async () => {
  const seen = [];
  const ids = await studyProgressSharingRepository.sharedFolderIds({ query: async (sql, ...args) => { seen.push({ sql, args }); return [{ folderId: 'f1' }]; } }, 'owner-1');
  assert.deepEqual(ids, ['f1']);
  assert.deepEqual(seen[0].args, ['owner-1']);
  for (const rule of [/f\.status='ACTIVE'/u, /f\.linked_classroom_id=s\.classroom_id/u, /c\.archived_at IS NULL/u, /p\.ended_at IS NULL/u, /WHERE f\.owner_id=\$1::uuid/u])
    assert.match(seen[0].sql, rule);
});

test('the API wires the port and the web contract reads the field', () => {
  assert.match(readFileSync(new URL('../apps/api/src/bootstrap/study-composition.ts', import.meta.url), 'utf8'),
    /sharedFolderIds: \(tx, owner\) => studyProgressSharingRepository\.sharedFolderIds\(tx, owner\)/u);
  assert.match(readFileSync(new URL('../apps/web/src/features/study/model/study-contracts.ts', import.meta.url), 'utf8'), /progressShared\?: boolean;/u);
});
