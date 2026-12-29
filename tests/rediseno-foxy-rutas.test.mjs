import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 9, parte 9.0 (TASK-001 de odd/tasks/rediseno-foxy.md): una dirección por conversación (FX-11).
const rutas = () => loadTsModule('apps/web/src/application/navigation/foxy-rutas.ts');
const id = '3f2b8c1e-9a4d-4c7e-8b1f-2d3e4f5a6b7c';

test('foxy: arma y lee /foxy-ai/<conversación>, sin consulta ni segmentos de más', () => {
  const { foxyHref, rutaFoxy } = rutas();
  assert.equal(foxyHref(id), `/foxy-ai/${id}`);
  assert.equal(foxyHref(id.toUpperCase()), `/foxy-ai/${id}`, 'el id se escribe en minúsculas');
  assert.equal(foxyHref(null), '/foxy-ai');
  assert.equal(foxyHref('no-es-un-id'), '/foxy-ai');
  assert.deepEqual(rutaFoxy('/foxy-ai'), { chat: null });
  assert.deepEqual(rutaFoxy(`/foxy-ai/${id}`), { chat: id });
  for (const mala of ['/foxy-ai/x', `/foxy-ai/${id}/otra`, `/foxy-ai/${id}?a=1`, '/foxy-ai-x', `/foxyai/${id}`]) assert.equal(rutaFoxy(mala), null, mala);
});

test('foxy: la forma vieja ?chat= y las direcciones inválidas redirigen; la propia no', () => {
  const { foxyDestino } = rutas();
  assert.equal(foxyDestino('/foxy-ai', ''), null);
  assert.equal(foxyDestino(`/foxy-ai/${id}`, ''), null);
  assert.equal(foxyDestino('/foxy-ai', `?chat=${id}`), `/foxy-ai/${id}`);
  assert.equal(foxyDestino('/foxy-ai', `?chat=${id}&chat=${id}`), '/foxy-ai', 'dos conversaciones no se eligen');
  assert.equal(foxyDestino('/foxy-ai', '?chat=x'), '/foxy-ai');
  assert.equal(foxyDestino('/foxy-ai/x', ''), '/foxy-ai');
  assert.equal(foxyDestino(`/foxy-ai/${id}`, '?otra=1'), `/foxy-ai/${id}`, 'la consulta de más se descarta');
});

test('foxy: la página redirige del lado del servidor, sin caché', async () => {
  const { foxyPageProps } = loadTsModule('apps/web/src/application/server/account-page.ts');
  const pedido = resolvedUrl => { const headers = {}; return { headers, req: { resolvedUrl }, res: { setHeader: (k, v) => { headers[k] = v; } } }; };
  for (const [url, esperado] of [[`/foxy-ai?chat=${id}`, `/foxy-ai/${id}`], ['/foxy-ai/x', '/foxy-ai'], ['/foxy-ai', null], [`/foxy-ai/${id}`, null]]) {
    const p = pedido(url);
    const resultado = await foxyPageProps({ res: p.res, resolvedUrl: url });
    assert.equal(p.headers['Cache-Control'], 'no-store', url);
    assert.deepEqual(resultado, esperado ? { redirect: { destination: esperado, permanent: false } } : { props: {} }, url);
  }
  assert.equal(existsSync('apps/web/pages/foxy-ai.tsx'), false, 'la página vieja se reemplaza por la de conversación');
  assert.match(readFileSync('apps/web/pages/foxy-ai/[[...conversacion]].tsx', 'utf8'), /foxyPageProps as getServerSideProps/);
});

test('foxy: iniciar sesión vuelve a la conversación y sólo admite una dirección de Foxy válida', () => {
  const { safeDestination, authHref } = loadTsModule('apps/web/src/application/navigation/destinations.ts');
  assert.equal(safeDestination(`/foxy-ai/${id}`), `/foxy-ai/${id}`);
  assert.equal(authHref('sign-in', `/foxy-ai/${id}`), `/sign-in?next=${encodeURIComponent(`/foxy-ai/${id}`)}`);
  for (const mala of ['/foxy-ai/x', `/foxy-ai/${id.toUpperCase()}`, `/foxy-ai/${id}/`, `/foxy-ai/${id}?chat=1`, `/foxy-ai/${id}#x`]) assert.equal(safeDestination(mala), null, mala);
  const { isFoxyDocument, captureDocumentEntry } = loadTsModule('apps/web/src/application/navigation/foxy-document-boundary.ts');
  const doc = {}; captureDocumentEntry(doc, `/foxy-ai/${id}`);
  assert.equal(isFoxyDocument(doc), true, 'entrar por una conversación es entrar a Foxy');
});

test('foxy: la pantalla abre la conversación de la dirección y la dirección sigue a la conversación', () => {
  const sesion = readFileSync('apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx', 'utf8');
  assert.match(sesion, /rutaFoxy\(window\.location\.pathname\)\?\.chat/);
  assert.match(sesion, /window\.history\.replaceState\(window\.history\.state,'',destino\)/);
  assert.doesNotMatch(sesion, /searchParams\.set\('chat'/, 'ya no escribe ?chat=');
});

// Terminación: «Volver a Foxy». El origen viaja en la dirección de la actividad (`volver=`), validado de forma estricta.
const R = '11111111-1111-4111-8111-111111111111';
const A = '22222222-2222-4222-8222-222222222222';
const destinos = () => loadTsModule('apps/web/src/application/navigation/destinations.ts');
const aulaRutas = () => loadTsModule('apps/web/src/application/navigation/aula-rutas.ts');
const volver = `volver=%2Ffoxy-ai%2F${id}`;

test('volver a foxy: arma y lee sólo la forma canónica de /foxy-ai o /foxy-ai/<conversación>', () => {
  const { volverFoxyConsulta, volverFoxyDe } = rutas();
  assert.equal(volverFoxyConsulta(id), volver);
  assert.equal(volverFoxyConsulta(null), 'volver=%2Ffoxy-ai');
  assert.equal(volverFoxyDe(volver), `/foxy-ai/${id}`);
  assert.equal(volverFoxyDe('volver=%2Ffoxy-ai'), '/foxy-ai');
  for (const mala of ['', 'volver=https%3A%2F%2Fevil.com', 'volver=%2F%2Fevil.com', 'volver=//evil', `volver=%2Ffoxy-ai%2F..%2Fx`,
    'volver=%2Ffoxy-ai%2Fx', `volver=%2Ffoxy-ai%2F${id}%3Fa%3D1`, `volver=%2Ffoxy-ai%2F${id.toUpperCase()}`, `volver=%2Ffoxy-ai%2F${id}%2F`,
    `${volver}&otra=1`, `otra=1&${volver}`, `${volver}&${volver}`, `volver=/foxy-ai/${id}`, 'volver=%2Fmis-aulas', 'volver=javascript%3Aalert(1)'])
    assert.equal(volverFoxyDe(mala), null, mala);
});

test('volver a foxy: la actividad abierta desde Foxy cruza el inicio de sesión y la redirección vieja', () => {
  const { actividadDesdeFoxyHref, classroomHomeDestination, safeDestination, aulaDesdeVieja, origenFoxy } = destinos();
  const vieja = actividadDesdeFoxyHref(R, A, id);
  assert.equal(vieja, `/mis-aulas?aula=${R}&destino=activity&activityId=${A}&${volver}`);
  assert.deepEqual(classroomHomeDestination(vieja), { kind: 'activity', classroomId: R, activityId: A });
  assert.equal(safeDestination(vieja), vieja);
  assert.equal(origenFoxy(vieja), `/foxy-ai/${id}`);
  assert.equal(aulaDesdeVieja(vieja), `/aulas/${R}/actividades?destino=activity&activityId=${A}&${volver}`);
  const nueva = `/aulas/${R}/actividades/${A}?${volver}`;
  assert.equal(safeDestination(nueva), nueva);
  assert.equal(origenFoxy(nueva), `/foxy-ai/${id}`);
  assert.equal(aulaDesdeVieja(`/mis-aulas?aula=${R}&actividad=${A}&${volver}`), nueva);
  assert.equal(origenFoxy(`/aulas/${R}/actividades/${A}`), null);
  assert.equal(origenFoxy(`/mis-aulas?aula=${R}`), null);
});

test('volver a foxy: un origen que no sea Foxy no cruza, ni en la actividad ni en otro destino', () => {
  const { classroomHomeDestination, safeDestination, origenFoxy } = destinos();
  const { rutaAula } = aulaRutas();
  for (const mala of ['volver=https%3A%2F%2Fevil.com', 'volver=%2F%2Fevil.com', 'volver=%2Ffoxy-ai%2F..%2Fx', 'volver=%2Fmis-aulas', `volver=%2Ffoxy-ai%2Fx`]) {
    const vieja = `/mis-aulas?aula=${R}&destino=activity&activityId=${A}&${mala}`;
    assert.equal(classroomHomeDestination(vieja), null, vieja);
    assert.equal(safeDestination(vieja), null, vieja);
    assert.equal(safeDestination(`/aulas/${R}/actividades/${A}?${mala}`), null, mala);
    assert.equal(safeDestination(`/mis-aulas?aula=${R}&actividad=${A}&${mala}`), null, mala);
    assert.equal(origenFoxy(vieja), null);
  }
  assert.equal(classroomHomeDestination(`/mis-aulas?aula=${R}&destino=wall&postId=${A}&${volver}`), null, 'sólo la actividad lleva origen');
  assert.equal(safeDestination(`/mis-aulas?aula=${R}&${volver}`), null);
  assert.equal(safeDestination(`/aulas/${R}/muro?${volver}`), null, "otra pestaña no lleva origen");
  assert.equal(rutaAula(`/aulas/${R}/actividades/${A}?otra=1`), null);
  assert.equal(rutaAula(`/aulas/${R}/actividades/${A}?${volver}&otra=1`), null);
  assert.deepEqual(rutaAula(`/aulas/${R}/actividades/${A}?${volver}`),
    { id: R, tab: 'activities', consulta: volver, vieja: `/mis-aulas?aula=${R}&actividad=${A}&${volver}`, actividad: A });
});

test('volver a foxy: la pantalla de aulas conserva el origen y la actividad muestra «Volver a Foxy»', async () => {
  const { readFileSync } = await import('node:fs');
  const pantalla = readFileSync('apps/web/src/screens/classrooms-screen.tsx', 'utf8');
  assert.match(pantalla, /origenFoxy\(/);
  assert.match(pantalla, /VolverFoxyContext/);
  const historial = readFileSync('apps/web/src/application/workflows/activity-session/AttemptHistory.tsx', 'utf8');
  assert.match(historial, /cabeceraActividad\(/);
  assert.match(readFileSync('apps/web/src/application/workflows/activity-session/cabecera-actividad.tsx', 'utf8'), /<VueltasActividad>/);
  assert.match(readFileSync('apps/web/src/application/navigation/volver-foxy.tsx', 'utf8'), /Volver a Foxy/);
  const panel = readFileSync('apps/web/src/application/workflows/foxy-workspace/llevar/LlevarAula.tsx', 'utf8');
  assert.equal((panel.match(/actividadDesdeFoxyHref\(/g) ?? []).length, 1, 'el acceso a la actividad lleva el origen');
  assert.doesNotMatch(panel, /classroomHomeHref\(\{ kind: 'activity'/);
});
