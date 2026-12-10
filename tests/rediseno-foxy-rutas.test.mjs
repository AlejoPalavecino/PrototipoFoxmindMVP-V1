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
