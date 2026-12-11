// Corte 11, parte 11b (REQ-002): las aulas del listado de Mi estudio suman materia, portada y cantidad de temas.
// Sin red ni base: la consulta del repositorio con una transacción falsa, el servicio y los contratos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linkedClassrooms } from '../apps/api/src/modules/study/sources/infrastructure/sources.ts';
import { createStudyService } from '../apps/api/src/modules/study/folders/application/service.ts';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the classrooms query returns subject, cover and the plan topic count for current memberships only', async () => {
  const seen = [];
  const row = { id: 'c1', name: 'Biología 3°A', academicYear: 2026, archived: false, subject: 'Biología', bannerKey: 'biology', topicCount: 7 };
  const rows = await linkedClassrooms({ query: async (sql, ...args) => { seen.push({ sql, args }); return [row]; } }, 'student-1');
  assert.deepEqual(rows, [row]);
  assert.deepEqual(seen[0].args, ['student-1']);
  for (const rule of [/c\.subject/u, /c\.cover_key AS "bannerKey"/u, /count\(\*\)::int FROM topics t WHERE t\.classroom_id=c\.id\) AS "topicCount"/u,
    /e\.student_id=\$1::uuid/u, /p\.ended_at IS NULL/u])
    assert.match(seen[0].sql, rule);
});

test('the listing passes the new classroom fields through unchanged', async () => {
  const classroom = { id: 'c1', name: 'Biología 3°A', academicYear: 2026, archived: false, subject: 'Biología', bannerKey: 'biology', topicCount: 0 };
  const service = createStudyService({
    uow: { run: async (_request, _write, work) => work({ tx: true }, 'owner') },
    folders: { load: async () => assert.fail('no carga carpetas'), list: async () => [] },
    linkedClassrooms: async () => [classroom],
  });
  assert.deepEqual((await service.list({})).classrooms, [classroom]);
});

test('the port and the web contract declare the fields as optional', () => {
  assert.match(read('apps/api/src/modules/study/application/ports.ts'), /subject\?: string; bannerKey\?: string; topicCount\?: number/u);
  const web = read('apps/web/src/features/study/model/study-contracts.ts');
  for (const field of [/subject\?: string;/u, /bannerKey\?: string;/u, /topicCount\?: number;/u]) assert.match(web, field);
});
