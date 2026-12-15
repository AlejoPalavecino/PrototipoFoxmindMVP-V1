import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
const { API_ROUTES } = loadTsModule('src/core/contracts/api-routes.ts');

// P6 (2026-12-13 audit): every web proxy lets through exactly the routes and methods of src/core/contracts/api-routes.ts.
// The proxies decide routes with tables, regexes and inline conditionals, so this compares behaviour, not source text:
// - forward: each manifest path passes with its methods (neither 404 nor 405) and answers 405 to every other method;
// - reverse: under every listed path and every parent of one, each path word of the manifest and of the proxy's own
//   source (and each sample value) is tried as the next segment with GET; whatever the manifest does not list must be refused (404, or 400 for a path
//   the proxy does not take at all). A listed route that left the manifest answers 405 or passes, so it is caught,
//   and so is a new route named with a word already in use. A new route under a brand-new word is not: that is the
//   limit of a black box.
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const SAMPLE = { id: '0b7f6c3e-1a2b-4c3d-8e9f-0a1b2c3d4e5f', date: '2026-11-02', notification: '5c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
  index: '3', citation: 'c1' };
const PATTERN = { id: '[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}', date: '\\d{4}-\\d{2}-\\d{2}', index: '(?:[0-9]|[1-4][0-9])',
  citation: 'c[1-9][0-9]*' };
PATTERN.notification = PATTERN.id;
const concrete = path => '/api/v1' + path.replace(/\{(\w+)\}/g, (_, kind) => SAMPLE[kind]);
const listed = (proxy, path) => API_ROUTES[proxy].some(([template]) =>
  new RegExp('^/api/v1' + template.replace(/\{(\w+)\}/g, (_, kind) => PATTERN[kind]) + '$').test(path));

/** Words after `/`, `|`, `(` or `:` in a proxy's source: its path segments, including regex alternatives. */
const sourceWords = files => files.flatMap(file =>
  [...readFileSync(new URL('../' + file, import.meta.url), 'utf8').matchAll(/[/|(:]([a-z][a-z0-9-]{1,40})(?=[/|)$'`"?]|$)/gm)]
    .map(match => match[1]));

/** Every unlisted path made of a listed path or one of its parents plus one segment from the proxy's vocabulary. */
function probes(proxy) {
  const paths = API_ROUTES[proxy].map(([template]) => concrete(template));
  const sources = proxy === 'identity' ? ['apps/web/src/application/server/identity-proxy.ts']
    : proxy === 'ai-quota' ? [PROXIES[proxy][0], 'src/core/contracts/ai-quota.ts'] : [PROXIES[proxy][0]];
  const words = new Set([...Object.values(SAMPLE), 'zz-probe', ...sourceWords(sources)]), bases = new Set();
  for (const path of paths) {
    const segments = path.split('/');
    for (const word of segments.slice(3)) words.add(word);
    for (let end = 3; end <= segments.length; end++) bases.add(segments.slice(0, end).join('/'));
  }
  const candidates = new Set([...bases].flatMap(base => [...words].map(word => base + '/' + word)).concat([...bases]));
  return [...candidates].filter(path => path.split('/').length > 3 && !listed(proxy, path));
}

const PROXIES = {
  agenda: ['apps/web/src/application/server/agenda-proxy.ts', 'proxyAgendaRequest'],
  'ai-quota': ['apps/web/src/application/server/ai-quota-proxy.ts', 'proxyAiQuotaRequest'],
  home: ['apps/web/src/application/server/home-proxy.ts', 'proxyHomeRequest'],
  files: ['apps/web/src/application/server/file-proxy.ts', 'proxyFileRequest'],
  classrooms: ['apps/web/src/application/server/classroom-proxy.ts', 'proxyClassroomRequest'],
  foxy: ['apps/web/src/application/server/foxy-proxy.ts', 'proxyFoxyRequest'],
  study: ['apps/web/src/application/server/study-proxy.ts', 'proxyStudyRequest'],
};

async function serve(handler) {
  const server = createServer(handler); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`,
    async close() { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); } };
}
const answer = (_request, response) => { response.setHeader('content-type', 'application/json'); response.end('{}'); };

// Requests carry no body: a proxy answers 405 before reading one and closes the connection, and a listed method
// without its body still gets past routing (400 or the synthetic API's 200).
/** Returns `send(path, method) -> status` for a proxy, with a synthetic API that answers 200 to whatever reaches it. */
async function proxyClient(proxy) {
  const upstream = await serve(answer);
  if (proxy === 'identity') {
    const { proxyAccountRequest } = loadTsModule('apps/web/src/application/server/identity-proxy.ts');
    const api = async () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
    return { close: upstream.close,
      send: async (path, method) => (await proxyAccountRequest(new Request('http://web.invalid' + path, { method }),
        upstream.origin, api)).status };
  }
  const [file, name] = PROXIES[proxy], handle = loadTsModule(file)[name];
  const web = await serve((request, response) => void handle(request, response, upstream.origin));
  return { async close() { await web.close(); await upstream.close(); },
    send: async (path, method) => { const response = await fetch(web.origin + path, { method }); await response.arrayBuffer(); return response.status; } };
}

for (const proxy of Object.keys(API_ROUTES)) test(`${proxy} proxy lets through exactly the manifest routes and methods`, async () => {
  const client = await proxyClient(proxy), mismatches = [];
  try {
    for (const [template, methods] of API_ROUTES[proxy]) {
      const path = concrete(template);
      for (const method of METHODS) {
        const status = await client.send(path, method), passes = status !== 404 && status !== 405;
        if (methods.includes(method) ? !passes : status !== 405) mismatches.push(`${method} ${template} -> ${status}`);
      }
    }
    for (const probe of probes(proxy)) {
      const status = await client.send(probe, 'GET');
      if (status !== 404 && status !== 400) mismatches.push(`GET ${probe} (not in the manifest) -> ${status}`);
    }
  } finally { await client.close(); }
  assert.deepEqual(mismatches, []);
});

test('manifest paths are unique within each proxy', () => {
  for (const [proxy, routes] of Object.entries(API_ROUTES)) {
    const paths = routes.map(([path]) => path);
    assert.equal(new Set(paths).size, paths.length, proxy);
  }
});
