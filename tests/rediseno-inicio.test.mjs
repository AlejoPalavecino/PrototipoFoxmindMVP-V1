// Corte 4 del rediseño: Inicio deja de vivir dentro de la colección de aulas y usa el menú nuevo.
// Sin red ni proveedores: la sesión, el cliente de aulas y el router son sintéticos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const pedido = () => loadTsModule('apps/web/src/application/navigation/pedido-coleccion.ts');
const ROOM = '11111111-1111-4111-8111-111111111111';
const componente = (view, name) => descendants(view.tree, node => node.type?.name === name)[0];

test('Inicio es una ruta del rediseño con su propia pantalla', () => {
  const { usaRediseno } = loadTsModule('apps/web/src/application/shell/rediseno-routes.ts');
  assert.equal(usaRediseno('/inicio'), true);
  const pagina = fs.readFileSync('apps/web/pages/inicio.tsx', 'utf8');
  assert.match(pagina, /InicioScreen/);
  assert.doesNotMatch(pagina, /ClassroomsScreen|HomeScreen/);
});

test('el pedido a Mis aulas vale una vez, para la misma cuenta y el mismo destino', () => {
  const { dejarPedido, verPedido, soltarPedido } = pedido();
  const unirse = { userId: 'a', destino: '/mis-aulas', kind: 'join' };
  dejarPedido(unirse);
  assert.equal(verPedido('b', '/mis-aulas'), undefined);
  assert.equal(verPedido('a', `/mis-aulas?aula=${ROOM}`), undefined);
  assert.equal(verPedido('a', '/mis-aulas'), unirse);
  soltarPedido({ ...unirse });
  assert.equal(verPedido('a', '/mis-aulas'), unirse, 'sólo lo suelta quien lo recibió');
  soltarPedido(unirse);
  assert.equal(verPedido('a', '/mis-aulas'), undefined);
});

function coleccion(props) {
  const { ClassroomsApp } = loadTsModule('apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx');
  const calls = [];
  const view = hookView(ClassroomsApp, { displayName: 'Docente sintético', accountRole: 'teacher', subjectId: 'a',
    api: { call: async (path, method) => { calls.push([path, method]); return path === '' ? { teach: [], study: [] } : []; } }, ...props });
  return { view, calls };
}

test('Mis aulas abre el borrador que creó Inicio sin crear otro', async () => {
  const draft = { id: 'draft-1', step: 1, name: '', subject: '', division: '', schoolYear: 2026, timeZone: 'America/Argentina/Buenos_Aires', coverKey: 'biology' };
  const { view, calls } = coleccion({ requestedIntent: { userId: 'a', destino: '/mis-aulas', kind: 'draft', draft } });
  try {
    await view.flush();
    const wizard = descendants(view.tree, node => typeof node.props.onPublished === 'function')[0];
    assert.equal(wizard?.props.draft, draft);
    assert.equal(calls.some(([path, method]) => path === '/drafts' && method === 'POST'), false);
  } finally { view.close(); }
});

test('Mis aulas abre el ingreso con código que pidió Inicio', async () => {
  const { view } = coleccion({ requestedIntent: { userId: 'a', destino: '/mis-aulas', kind: 'join' } });
  try {
    await view.flush();
    assert.ok(descendants(view.tree, node => String(node.props?.className ?? '').includes('collection-join-dialog')).length);
  } finally { view.close(); }
});

test('Mis aulas abre las actividades del aula que eligió Inicio', async () => {
  const { view } = coleccion({ accountRole: 'student', requestedTarget: { classroomId: ROOM, activityId: null },
    requestedIntent: { userId: 'a', destino: `/mis-aulas?aula=${ROOM}`, kind: 'activities', classroomId: ROOM } });
  try {
    await view.flush();
    assert.ok(descendants(view.tree, node => node.props?.initialSection === 'activities').length);
  } finally { view.close(); }
});

function inicio({ role = 'teacher', authenticated = true } = {}) {
  const routes = [], replaced = [], calls = [], granted = [];
  const router = { isReady: true, asPath: '/inicio', replace: async href => { replaced.push(href); return true; }, push: async href => { routes.push(href); return true; } };
  const draft = { id: 'draft-1' }, pedidos = pedido();
  const mod = loadTsModule('apps/web/src/screens/home-screen.tsx', { stubs: {
    'next/router': { useRouter: () => router },
    '../features/identity/index.ts': { createAccountClient: () => ({
      session: async () => authenticated ? { authenticated: true, user: { id: 'a', emailVerified: true, accountRole: role, firstName: 'Ana', lastName: 'Paz' } } : { authenticated: false },
      mutate: async () => ({}),
    }) },
    '../application/clients/classroom-client.ts': { createWebClassroomClient: () => ({ call: async (path, method) => {
      calls.push([path, method]);
      return path === '' ? { teach: [{ id: ROOM, name: 'Biología', archived: false }], study: [] } : path === '/drafts' ? draft : [];
    } }) },
    '../features/participation/index.ts': { grantActivityResponse: (...args) => granted.push(args) },
    '../application/navigation/pedido-coleccion.ts': pedidos,
  } });
  const view = hookView(mod.InicioScreen, {});
  return { view, routes, replaced, calls, granted, draft, pedidos };
}

test('Inicio se arma con el menú nuevo y el Inicio vigente por rol', async () => {
  for (const role of ['teacher', 'student']) {
    const { view, calls } = inicio({ role });
    try {
      await view.flush();
      const armazon = componente(view, 'ArmazonRediseno');
      assert.equal(armazon.props.actual, '/inicio');
      const home = componente(view, 'Home');
      assert.equal(home.props.accountRole, role);
      assert.equal(home.props.displayName, 'Ana Paz');
      assert.equal(Boolean(home.props.teacherSupport), role === 'teacher');
      assert.deepEqual(home.props.data.teach.map(room => room.id), [ROOM]);
      assert.ok(descendants(view.tree, node => node.props?.id === armazon.props.principalId).length, 'el destino de «Saltar al contenido» existe');
      assert.deepEqual(calls.map(([path]) => path), ['']);
    } finally { view.close(); }
  }
});

test('sin sesión, Inicio manda a iniciar sesión y vuelve a Inicio', async () => {
  const { view, replaced } = inicio({ authenticated: false });
  try { await view.flush(); assert.deepEqual(replaced, ['/sign-in?next=%2Finicio']); } finally { view.close(); }
});

test('las acciones de Inicio navegan a su destino', async () => {
  const { view, routes, calls, granted, draft, pedidos: { verPedido, soltarPedido } } = inicio();
  try {
    await view.flush();
    let home = componente(view, 'Home');
    home.props.onCreate(); await view.flush();
    assert.deepEqual(calls.filter(([path]) => path === '/drafts').map(([, method]) => method), ['POST']);
    assert.equal(routes.at(-1), '/mis-aulas');
    const creado = verPedido('a', '/mis-aulas');
    assert.equal(creado?.kind, 'draft'); assert.equal(creado.draft, draft); soltarPedido(creado);

    home = componente(view, 'Home');
    home.props.onJoin(); await view.flush();
    assert.equal(routes.at(-1), '/mis-aulas');
    const unirse = verPedido('a', '/mis-aulas'); assert.equal(unirse?.kind, 'join'); soltarPedido(unirse);

    home.props.onOpenActivities(ROOM); await view.flush();
    assert.equal(routes.at(-1), `/mis-aulas?aula=${ROOM}`);
    const actividades = verPedido('a', `/mis-aulas?aula=${ROOM}`); assert.equal(actividades?.classroomId, ROOM); soltarPedido(actividades);

    home.props.onAction({ kind: 'activity', classroomId: ROOM, activityId: ROOM, mode: 'respond' }); await view.flush();
    assert.deepEqual(granted, [[ROOM, ROOM]]);
    assert.equal(routes.at(-1), `/mis-aulas?aula=${ROOM}&destino=activity&activityId=${ROOM}&mode=respond`);
    home.props.onAction({ kind: 'private-event', eventId: 'e1', occurrenceId: 'o1', date: '2026-12-07' }); await view.flush();
    assert.equal(routes.at(-1), '/agenda?event=e1&date=2026-12-07');
    home.props.onClassrooms(); home.props.onAgenda(); await view.flush();
    assert.deepEqual(routes.slice(-2), ['/mis-aulas', '/agenda']);
  } finally { view.close(); }
});
