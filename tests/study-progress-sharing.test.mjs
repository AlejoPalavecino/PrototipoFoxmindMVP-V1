import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

const room = 'b1111111-1111-4111-8111-111111111111';
const folderId = 'c1111111-1111-4111-8111-111111111111';
const period = 'e1111111-1111-4111-8111-111111111111';

test('D5: el consentimiento exige la declaración de edad, la versión vigente y nada más', async () => {
  const { parsePutStudyProgressSharing, STUDY_PROGRESS_SHARING_CONSENT_VERSION: version, studyProgressSharingConsent: consent }
    = await import('../src/core/domain/study/progress-sharing.ts');
  assert.equal(consent.age, 'Tengo 13 años o más');
  assert.deepEqual(parsePutStudyProgressSharing({ classroomId: room.toUpperCase(), consentVersion: version, ageConfirmed: true }),
    { classroomId: room, consentVersion: version, ageConfirmed: true });
  for (const invalid of [null, [], {}, { classroomId: room, consentVersion: version },
    { classroomId: room, consentVersion: version, ageConfirmed: false }, { classroomId: room, consentVersion: version, ageConfirmed: 'true' },
    { classroomId: room, consentVersion: 'study-sharing-v0', ageConfirmed: true }, { classroomId: 'aula', consentVersion: version, ageConfirmed: true },
    { classroomId: room, consentVersion: version, ageConfirmed: true, topics: [] }]) {
    assert.throws(() => parsePutStudyProgressSharing(invalid), { code: 'INVALID_INPUT' });
  }
});

function fakes({ folder = { status: 'ACTIVE', linkedClassroomId: room }, audience = period, existing } = {}) {
  const calls = [];
  const uow = { run: async (_request, write, operation) => { calls.push(['run', write]); return operation('tx', 'owner-1'); } };
  const repository = {
    folder: async (_tx, id, owner, write) => { calls.push(['folder', id, owner, write]); return folder; },
    audience: async (_tx, owner, classroomId) => { calls.push(['audience', owner, classroomId]); return audience; },
    visibleToStudent: async () => existing,
    upsert: async (_tx, input) => { calls.push(['upsert', input]); return { classroomId: input.classroomId, consentVersion: input.consentVersion, consentedAt: '2026-12-03T12:00:00.000Z' }; },
    withdraw: async (_tx, id) => { calls.push(['withdraw', id]); },
  };
  return { uow, repository, calls };
}

test('D5: compartir sólo vale para la carpeta activa, vinculada a esa aula y con inscripción vigente', async () => {
  const { createStudyProgressSharingService } = await import('../apps/api/src/modules/study/sharing/application/service.ts');
  const { STUDY_PROGRESS_SHARING_CONSENT_VERSION: consentVersion } = await import('../src/core/domain/study/progress-sharing.ts');
  const body = { classroomId: room, consentVersion, ageConfirmed: true };
  const ok = fakes();
  const service = createStudyProgressSharingService(ok.uow, ok.repository);
  assert.deepEqual(await service.get({}, folderId), { sharing: null });
  assert.equal((await service.share({}, folderId, body)).sharing.classroomId, room);
  assert.deepEqual(ok.calls.find(call => call[0] === 'upsert'), ['upsert', { folderId, classroomId: room, periodId: period, consentVersion }]);
  assert.deepEqual(await service.withdraw({}, folderId), { sharing: null });
  assert.deepEqual(ok.calls.at(-1), ['withdraw', folderId]);
  for (const options of [{ folder: null }, { folder: { status: 'ARCHIVED', linkedClassroomId: room } },
    { folder: { status: 'ACTIVE', linkedClassroomId: null } }, { folder: { status: 'ACTIVE', linkedClassroomId: period } }, { audience: null }]) {
    const denied = fakes(options);
    await assert.rejects(createStudyProgressSharingService(denied.uow, denied.repository).share({}, folderId, body), { code: 'FORBIDDEN' });
    assert.ok(!denied.calls.some(call => call[0] === 'upsert'));
  }
  const foreign = fakes({ folder: null });
  await assert.rejects(createStudyProgressSharingService(foreign.uow, foreign.repository).withdraw({}, folderId), { code: 'FORBIDDEN' });
  assert.ok(!foreign.calls.some(call => call[0] === 'withdraw'));
});

test('D5: el docente recibe sólo el estado de los temas, los tipos de error y el conteo de prácticas', async () => {
  const { sharedStudyProgress } = await import('../apps/api/src/modules/study/sharing/application/service.ts');
  const now = Date.parse('2026-12-03T12:00:00Z');
  const day = days => new Date(now - days * 86_400_000).toISOString();
  const practice = (id, days, score, status = 'FINALIZED') => ({
    id, title: 'Práctica privada ' + id, kind: 'QUIZ', status, finalizedAt: day(days),
    privatePractice: { questions: [{ id: id + 'q', topicId: 't1', type: 'DEVELOPMENT', prompt: 'Respuesta secreta del enunciado' }] },
    answers: { [id + 'q']: 'Mi respuesta escrita privada' },
    result: { questions: [] },
    feedback: { status: 'COMPLETE', evaluations: [{ questionId: id + 'q', level: score, errorType: 'CONCEPT', feedback: 'Comentario privado' }] },
  });
  const state = {
    fields: { name: 'Óptica', units: [{ id: 'u1', title: 'Luz', topics: [{ id: 't1', title: 'Refracción' }, { id: 't2', title: 'Sombras' }] }] },
    practices: [practice('a', 10, 'REVIEW'), practice('b', 1, 'REVIEW'), practice('c', 0, 'REVIEW', 'IN_PROGRESS')],
    conversations: [{ id: 'chat', messages: [{ text: 'chat privado' }] }],
  };
  const shared = sharedStudyProgress({ studentId: 'student', state, consentedAt: '2026-12-01T00:00:00.000Z' }, now);
  assert.deepEqual(Object.keys(shared).sort(), ['folderName', 'lastPracticeAt', 'practices', 'sharedAt', 'topics']);
  assert.equal(shared.practices, 2);
  assert.equal(shared.lastPracticeAt, day(1));
  assert.deepEqual(shared.topics.map(topic => [topic.title, topic.state]), [['Refracción', 'STRUGGLING'], ['Sombras', 'UNPRACTICED']]);
  assert.deepEqual(shared.topics[0].errorTypes, ['CONCEPT']);
  assert.ok(shared.topics.every(topic => Object.keys(topic).every(key => ['title', 'state', 'errorTypes', 'persistent', 'strugglingSince'].includes(key))));
  const text = JSON.stringify(shared);
  for (const secret of ['secreta', 'escrita privada', 'Comentario privado', 'chat privado', 'Práctica privada']) assert.ok(!text.includes(secret), secret);
  // Una carpeta sin plan ni prácticas no rompe la ficha.
  assert.deepEqual(sharedStudyProgress({ studentId: 's', state: {}, consentedAt: 'x' }, now), { folderName: 'Carpeta de estudio', topics: [], practices: 0, sharedAt: 'x' });
});

async function serve(t, handler) {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
  return 'http://127.0.0.1:' + server.address().port;
}

test('D5: la ruta del estudiante admite GET, PUT y DELETE exactos con respuestas privadas', async t => {
  const { createStudyHandler } = await import('../apps/api/src/modules/study/folders/presentation/http.ts');
  const calls = [];
  const progressSharing = {
    get: async (_req, ...input) => { calls.push(['get', ...input]); return { sharing: null }; },
    share: async (_req, ...input) => { calls.push(['share', ...input]); return { sharing: null }; },
    withdraw: async (_req, ...input) => { calls.push(['withdraw', ...input]); return { sharing: null }; },
  };
  const handler = createStudyHandler({ progressSharing }, async (req, write) => {
    if (req.headers['x-test-student'] !== 'verified') throw Object.assign(Error('denied'), { code: 'FORBIDDEN' });
    if (write && req.headers['x-csrf-token'] !== 'fixture') throw Object.assign(Error('csrf'), { code: 'CSRF_INVALID' });
  });
  const base = await serve(t, (request, response) => handler(request, response, () => { response.writeHead(404); response.end(); }));
  const root = base + '/api/v1/study-folders/' + folderId + '/progress-sharing';
  const headers = { 'x-test-student': 'verified', 'x-csrf-token': 'fixture' };
  const body = JSON.stringify({ classroomId: room, consentVersion: 'study-sharing-v1', ageConfirmed: true });
  for (const response of [await fetch(root, { headers }),
    await fetch(root, { method: 'PUT', headers: { ...headers, 'content-type': 'application/json' }, body }),
    await fetch(root, { method: 'DELETE', headers })]) {
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  assert.deepEqual(calls, [['get', folderId], ['share', folderId, JSON.parse(body)], ['withdraw', folderId]]);
  assert.equal((await fetch(root + '?classroomId=' + room, { headers })).status, 400);
  assert.equal((await fetch(root, { method: 'DELETE', headers, body })).status, 400);
  assert.equal((await fetch(root, { method: 'POST', headers })).status, 400);
  assert.equal((await fetch(root)).status, 403);
  assert.equal((await fetch(root, { method: 'DELETE', headers: { 'x-test-student': 'verified' } })).status, 403);
  assert.equal(calls.length, 3);
});

test('D5: el proxy web deja pasar la ruta de consentimiento y rechaza otros métodos y parámetros', async t => {
  const { proxyStudyRequest } = await import('../apps/web/src/application/server/study-proxy.ts');
  const requests = [];
  const upstream = await serve(t, async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    requests.push([req.method, req.url, body]);
    res.setHeader('content-type', 'application/json'); res.end('{"sharing":null}');
  });
  const proxy = await serve(t, (req, res) => void proxyStudyRequest(req, res, upstream));
  const path = '/api/v1/study-folders/' + folderId + '/progress-sharing';
  const body = JSON.stringify({ classroomId: room, consentVersion: 'study-sharing-v1', ageConfirmed: true });
  const headers = { 'content-type': 'application/json', 'x-csrf-token': 'test-token' };
  for (const [method, payload] of [['GET'], ['PUT', body], ['DELETE']]) {
    assert.equal((await fetch(proxy + path, { method, headers, body: payload })).status, 200);
    assert.deepEqual(requests.at(-1), [method, path, payload ?? '']);
  }
  const before = requests.length;
  assert.equal((await fetch(proxy + path, { method: 'POST', headers, body })).status, 405);
  assert.equal((await fetch(proxy + path + '?classroomId=' + room)).status, 400);
  assert.equal((await fetch(proxy + '/api/v1/study-folders/carpeta/progress-sharing')).status, 404);
  assert.equal(requests.length, before);
});
