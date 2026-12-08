// Corte 4, parte 4b: «Seguí donde dejaste» lee Mi estudio desde `/home`, sólo para estudiantes y sin IA.
// Decisiones del usuario (2026-12-07): cuántas preguntas practicó, nunca los aciertos (D2), y el tema de la sugerencia de Foxy (D2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { HOME_MODULES } from '../src/core/domain/home/home.ts';
import { parseHomePageQuery, parseHomeResponse } from '../src/core/domain/home/validation.ts';
import { parseHomePage } from '../src/core/domain/home/rows-validation.ts';
import { studySuggestedTopic, studyTopicMap } from '../src/core/domain/study/topic-map.ts';
import { studyResumeItem } from '../apps/api/src/modules/study/public.ts';
import { createHomeReadPort } from '../apps/api/src/modules/home/dashboard/infrastructure/read-port.ts';
import { createHomeHandler } from '../apps/api/src/modules/home/dashboard/presentation/http.ts';
import { createHomeService } from '../apps/api/src/modules/home/dashboard/application/service.ts';
import { createWebHomeClient } from '../apps/web/src/application/clients/home-client.ts';
import { proxyHomeRequest } from '../apps/web/src/application/server/home-proxy.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const id = n => `11111111-1111-4111-8111-${String(n).padStart(12, '0')}`;
const FOLDER = id(1), now = '2026-12-07T12:00:00.000Z';
const day = n => new Date(Date.parse(now) - n * 86_400_000).toISOString();
const page = items => ({ status: 'ready', items, totalItems: items.length, nextCursor: null });
const item = (extra = {}) => ({ id: FOLDER, title: 'Matemática', target: { kind: 'study-folder', folderId: FOLDER },
  subject: 'Ecuaciones', bannerKey: 'math', lastPractice: { finalizedAt: day(1), questions: 5 },
  suggestedTopic: { id: 't-den', title: 'Denominadores', state: 'STRUGGLING' }, ...extra });

test('el módulo study es parte del contrato y su fila no admite aciertos, respuestas ni aula', () => {
  assert.ok(HOME_MODULES.includes('study'));
  assert.deepEqual(parseHomePage('study', page([item()])).items[0], item());
  assert.deepEqual(parseHomePage('study', page([item({ lastPractice: null, suggestedTopic: null, subject: '' })])).items[0].lastPractice, null);
  for (const bad of [
    item({ correct: 3 }), item({ score: 0.6 }), item({ answers: {} }), item({ classroom: null }),
    item({ lastPractice: { finalizedAt: day(1), questions: 5, correct: 3 } }),
    item({ lastPractice: { finalizedAt: day(1), questions: -1 } }),
    item({ suggestedTopic: { id: 't', title: 'Tema', state: 'MASTERED' } }),
    item({ target: { kind: 'study-folder', folderId: 'no-es-un-id' } }),
    item({ target: { kind: 'classroom', classroomId: FOLDER, section: 'plan' } }),
  ]) assert.throws(() => parseHomePage('study', page([bad])), { code: 'INVALID_INPUT' }, JSON.stringify(bad));
  assert.throws(() => parseHomePage('pending', page([{ ...item(), classroom: null }])), { code: 'INVALID_INPUT' });
});

test('una respuesta sin el módulo study sigue siendo válida y lo lee como no aplicable', () => {
  const modules = Object.fromEntries(HOME_MODULES.filter(name => !['study', 'drafts', 'submitted'].includes(name))
    .map(name => [name, { status: 'not-applicable' }]));
  const result = parseHomeResponse({ version: 1, subjectId: id(9), generatedAt: now, timeZone: 'UTC', participation: 'none',
    memberships: { study: 0, teach: 0, archived: 0 }, setup: { drafts: 0, invitations: 0 }, modules });
  assert.deepEqual(result.modules.study, { status: 'not-applicable' });
});

test('la página del módulo study no acepta orden', () => {
  assert.deepEqual(parseHomePageQuery({ module: 'study', timeZone: 'UTC', cursor: null }), { module: 'study', timeZone: 'UTC', cursor: null });
  assert.throws(() => parseHomePageQuery({ module: 'study', timeZone: 'UTC', cursor: null, order: 'asc' }), { code: 'INVALID_INPUT' });
});

const question = (n, topicId) => ({ id: `q${n}`, topicId, type: 'SINGLE', prompt: `Pregunta ${n}` });
const practice = (n, finalizedAt, questions, scores, extra = {}) => ({
  id: `p${n}`, kind: 'QUIZ', title: `Práctica ${n}`, status: 'FINALIZED', finalizedAt,
  privatePractice: { questions }, answers: { q1: 'respuesta privada' },
  result: { questions: questions.map((q, i) => ({ id: q.id, score: scores[i] })) }, ...extra,
});
const units = [{ id: 'u1', title: 'Unidad', topics: [{ id: 't-den', title: 'Denominadores' }, { id: 't-par', title: 'Paréntesis' }] }];
const folder = practices => ({ id: FOLDER, updated_at: new Date(day(3)), fields: { name: 'Matemática', subject: 'Ecuaciones', bannerKey: 'math', units }, practices });

test('la fila cuenta las preguntas de la última práctica, sin aciertos, y propone el tema que sugiere Foxy', () => {
  const qs = [question(1, 't-den'), question(2, 't-den'), question(3, 't-par')];
  const practices = [
    practice(1, day(9), qs, [0, 0, 1]),
    practice(2, day(1), [...qs, question(4, 't-par'), question(5, 't-den')], [0, 0.2, 1, 1, 0]),
    { ...practice(3, undefined, qs, [1, 1, 1]), status: 'IN_PROGRESS', finalizedAt: undefined },
  ];
  const row = studyResumeItem(folder(practices), Date.parse(now));
  const expected = studySuggestedTopic(studyTopicMap(units.flatMap(unit => unit.topics),
    practices.map(p => ({ ...p, questions: p.privatePractice.questions })), Date.parse(now)));
  assert.equal(expected.topicId, 't-den', 'el caso de prueba tiene una sugerencia');
  assert.deepEqual(row, item({ lastPractice: { finalizedAt: day(1), questions: 5 },
    suggestedTopic: { id: 't-den', title: 'Denominadores', state: expected.state } }));
  const text = JSON.stringify(parseHomePage('study', page([row])));
  for (const secret of ['score', 'answers', 'respuesta privada', 'privatePractice', 'Pregunta 1', 'correct']) assert.equal(text.includes(secret), false, secret);
});

test('una carpeta sin prácticas terminadas no inventa práctica ni sugerencia', () => {
  const row = studyResumeItem({ ...folder([]), fields: { name: 'Historia', bannerKey: 'history', units } }, Date.parse(now));
  assert.deepEqual(row, { id: FOLDER, title: 'Historia', target: { kind: 'study-folder', folderId: FOLDER },
    subject: '', bannerKey: 'history', lastPractice: null, suggestedTopic: null });
  assert.equal(studyResumeItem(folder([{ ...practice(1, day(1), [question(1, 't-den')], [1]), privatePractice: undefined }]), Date.parse(now)).lastPractice, null);
});

function readPort({ role = 'student', fail = false } = {}) {
  const sql = [];
  const tx = { async query(text) {
    sql.push(text);
    if (/ROLLBACK|RELEASE|SAVEPOINT/.test(text)) return [];
    if (text.includes('classroom_drafts')) return [{ study: 0, teach: 0, archived: 0, drafts: 0, invitations: 0 }];
    if (text.includes('account_role')) return [{ account_role: role }];
    if (text.includes('study_folders')) { if (fail) throw Object.assign(new Error('synthetic'), { code: 'XX000' }); return []; }
    throw new Error(`unexpected SQL ${text}`);
  } };
  return { sql, port: createHomeReadPort(tx, { userId: id(9), now }) };
}

test('el docente recibe no aplicable sin leer carpetas y el estudiante sin carpetas, una página vacía', async () => {
  const teacher = readPort({ role: 'teacher' });
  await teacher.port.participation();
  assert.deepEqual(await teacher.port.page('study', { module: 'study', timeZone: 'UTC', cursor: null }), { status: 'not-applicable' });
  assert.equal(teacher.sql.some(text => text.includes('study_folders')), false);
  const student = readPort();
  await student.port.participation();
  assert.deepEqual(await student.port.page('study', { module: 'study', timeZone: 'UTC', cursor: null }), page([]));
});

test('una falla del módulo study queda en el módulo y no tira abajo Inicio', async () => {
  const { port } = readPort({ fail: true });
  await port.participation();
  assert.deepEqual(await port.page('study', { module: 'study', timeZone: 'UTC', cursor: null }), { status: 'error', code: 'SERVICE_UNAVAILABLE', retryable: true });
});

async function withServer(handler, run) {
  const host = createServer(handler);
  await new Promise(resolve => host.listen(0, '127.0.0.1', resolve));
  try { return await run(`http://127.0.0.1:${host.address().port}`); }
  finally { host.closeAllConnections(); await new Promise(resolve => host.close(resolve)); }
}

test('la API y el proxy de la web atienden /home/modules/study y validan la fila', async () => {
  let body = page([item()]);
  const service = createHomeService({ async run(_request, write, operation) {
    assert.equal(write, false);
    return operation({ actor: { userId: id(9), now }, read: { async participation() {}, async page() { return structuredClone(body); } } });
  } });
  const handler = createHomeHandler(service, { async admit() {} });
  await withServer((req, res) => { req.url = req.url.replace(/^\/api\/v1/, ''); handler(req, res, () => res.end()); }, async api => {
    await withServer((req, res) => void proxyHomeRequest(req, res, api), async web => {
      const client = createWebHomeClient((path, options) => fetch(web + path, options));
      assert.deepEqual((await client.page({ module: 'study', timeZone: 'UTC', cursor: null })).page, page([item()]));
      body = page([{ ...item(), correct: 3 }]);
      assert.notEqual((await fetch(`${api}/api/v1/home/modules/study?timeZone=UTC`)).status, 200, 'la API no publica una fila inválida');
    });
  });
});

test('Inicio abre la carpeta de estudio de la fila', async () => {
  const routes = [];
  const router = { isReady: true, asPath: '/inicio', replace: async () => true, push: async href => { routes.push(href); return true; } };
  const { hookView, descendants } = await import('./agenda-ui-helpers.test.mjs');
  const mod = loadTsModule('apps/web/src/screens/home-screen.tsx', { stubs: {
    'next/router': { useRouter: () => router },
    '../features/identity/index.ts': { createAccountClient: () => ({
      session: async () => ({ authenticated: true, user: { id: id(9), emailVerified: true, accountRole: 'student', firstName: 'Ana', lastName: 'Paz' } }),
      mutate: async () => ({}) }) },
    '../application/clients/classroom-client.ts': { createWebClassroomClient: () => ({ call: async () => ({ teach: [], study: [] }) }) },
  } });
  const view = hookView(mod.InicioScreen, {});
  try {
    await view.flush();
    const home = descendants(view.tree, node => node.type?.name === 'InicioEstudiante')[0];
    home.props.onAction({ kind: 'study-folder', folderId: FOLDER }); await view.flush();
    assert.equal(routes.at(-1), `/carpetas-de-estudio/${FOLDER}`);
  } finally { view.close(); }
});
