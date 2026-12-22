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
  const view = hookView(ClassroomsApp, { displayName: 'Docente sintético', accountRole: 'teacher', subjectId: 'a', rediseno: { user: { id: 'a' }, onCerrarSesion() {} },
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
    assert.equal(componente(view, 'ColeccionRediseno').props.ingreso.abierto, true);
  } finally { view.close(); }
});

test('el aula abre en la pestaña de su dirección', async () => {
  const { view } = coleccion({ accountRole: 'student', requestedTarget: { classroomId: ROOM, activityId: null }, requestedSection: 'activities' });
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
    '../application/clients/classroom-client.ts': { createWebClassroomClient: () => ({ call: async (path, method, _body, signal) => {
      calls.push([path, method, signal]);
      return path === '' ? { teach: [{ id: ROOM, name: 'Biología', archived: false, studentCount: 24 }], study: [] } : path === '/drafts' ? draft : [];
    } }) },
    '../features/participation/index.ts': { grantActivityResponse: (...args) => granted.push(args) },
    '../application/navigation/pedido-coleccion.ts': pedidos,
  } });
  const view = hookView(mod.InicioScreen, {});
  return { view, routes, replaced, calls, granted, draft, pedidos };
}

test('Inicio se arma con el menú nuevo y el rediseño de cada rol', async () => {
  for (const role of ['teacher', 'student']) {
    const { view, calls } = inicio({ role });
    try {
      await view.flush();
      const armazon = componente(view, 'ArmazonRediseno');
      assert.equal(armazon.props.actual, '/inicio');
      if (role === 'teacher') {
        const docente = componente(view, 'InicioDocente');
        assert.equal(componente(view, 'Home'), undefined, 'el docente ya no ve el Inicio anterior');
        assert.equal(docente.props.displayName, 'Ana Paz');
        assert.equal(docente.props.subjectId, 'a');
        assert.deepEqual(docente.props.estudiantes, { [ROOM]: 24 }, '«Tus aulas» muestra los estudiantes que ya trae la lista de aulas');
        assert.equal(docente.props.semaforo.type.name, 'SemaforoDocente');
        const ficha = docente.props.semaforo.props.renderFicha({ classroomId: ROOM, studentId: 's', firstName: 'Tomás', lastName: 'Ejemplo' }, () => {}, () => {});
        assert.equal(ficha.type?.name, 'TeacherSupportDialog', 'la ficha es la vigente y se entrega sin envoltorio del tema anterior');
        assert.equal(ficha.props.className, undefined);
      } else {
        const alumno = componente(view, 'InicioEstudiante');
        assert.equal(componente(view, 'Home'), undefined, 'el estudiante ya no ve el Inicio anterior');
        assert.equal(alumno.props.displayName, 'Ana Paz');
        assert.equal(alumno.props.subjectId, 'a');
      }
      assert.ok(descendants(view.tree, node => node.props?.id === armazon.props.principalId).length, 'el destino de «Saltar al contenido» existe');
      assert.deepEqual(calls.map(([path]) => path), role === 'teacher' ? [''] : [], 'la lista de aulas sólo se pide para contar estudiantes del docente');
    } finally { view.close(); }
  }
});

test('sin sesión, Inicio manda a iniciar sesión y vuelve a Inicio', async () => {
  const { view, replaced } = inicio({ authenticated: false });
  try { await view.flush(); assert.deepEqual(replaced, ['/sign-in?next=%2Finicio']); } finally { view.close(); }
});

test('las acciones de Inicio navegan a su destino', async () => {
  const { view, routes, calls, granted, draft, pedidos: { verPedido, soltarPedido } } = inicio();
  const alumno = inicio({ role: 'student' });
  try {
    await view.flush(); await alumno.view.flush();
    const docente = componente(view, 'InicioDocente');
    docente.props.onCreate(); await view.flush();
    assert.deepEqual(calls.filter(([path]) => path === '/drafts').map(([, method]) => method), ['POST']);
    assert.equal(routes.at(-1), '/mis-aulas');
    const creado = verPedido('a', '/mis-aulas');
    assert.equal(creado?.kind, 'draft'); assert.equal(creado.draft, draft); soltarPedido(creado);

    const home = componente(alumno.view, 'InicioEstudiante');
    home.props.onJoin(); await alumno.view.flush();
    assert.equal(alumno.routes.at(-1), '/mis-aulas');
    const unirse = alumno.pedidos.verPedido('a', '/mis-aulas'); assert.equal(unirse?.kind, 'join'); alumno.pedidos.soltarPedido(unirse);

    home.props.onOpenActivities(ROOM); await alumno.view.flush();
    assert.equal(alumno.routes.at(-1), `/aulas/${ROOM}/actividades`, 'la pestaña va en la dirección, sin pedido en memoria');

    home.props.onAction({ kind: 'activity', classroomId: ROOM, activityId: ROOM, mode: 'respond' }); await alumno.view.flush();
    assert.deepEqual(alumno.granted, [[ROOM, ROOM]]);
    assert.equal(alumno.routes.at(-1), `/aulas/${ROOM}/actividades?destino=activity&activityId=${ROOM}&mode=respond`);
    docente.props.onAction({ kind: 'create-activity', classroomId: ROOM }); await view.flush();
    assert.equal(routes.at(-1), `/aulas/${ROOM}/actividades?destino=create-activity`, 'crear actividad abre el aula elegida');
    docente.props.onAction({ kind: 'private-event', eventId: 'e1', occurrenceId: 'o1', date: '2026-12-07' }); await view.flush();
    assert.equal(routes.at(-1), '/agenda?event=e1&date=2026-12-07');
    docente.props.onClassrooms(); docente.props.onAgenda(); await view.flush();
    assert.deepEqual(routes.slice(-2), ['/mis-aulas', '/agenda']);
    assert.deepEqual(granted, []);
  } finally { view.close(); alumno.view.close(); }
});

test('cada rol ve su Inicio del rediseño y ninguno el anterior', () => {
  const pantalla = fs.readFileSync('apps/web/src/screens/home-screen.tsx', 'utf8');
  assert.match(pantalla, /<InicioDocente\b/);
  assert.match(pantalla, /<SemaforoDocente\b/);
  assert.match(pantalla, /<TeacherSupportDialog\b/, 'la ficha sigue siendo la vigente');
  assert.doesNotMatch(pantalla, /TeacherSupportWidget/);
  assert.match(pantalla, /accountRole === 'teacher'/);
  assert.match(pantalla, /<InicioEstudiante\b/);
  assert.doesNotMatch(pantalla, /<Home\b/, 'el estudiante ya no usa el Inicio anterior');
});

// ---- Parte 4d.3a: reglas del Inicio anterior que pasan a las piezas nuevas antes de retirarlo ----
test('la lista de aulas del docente se pide una vez, sólo con GET, y se cancela al salir de Inicio', async () => {
  const { view, calls } = inicio();
  await view.flush();
  view.close();
  assert.deepEqual(calls.map(([path, method]) => [path, method]), [['', undefined]]);
  assert.equal(calls[0][2]?.aborted, true, 'salir de Inicio cancela la lectura');
});

// ---- Terminación: Inicio sin el tema anterior ----
test('Inicio no usa el tema anterior: ni envoltorio, ni aviso, ni diálogos viejos', () => {
  const leer = ruta => fs.readFileSync(ruta, 'utf8');
  const pantalla = leer('apps/web/src/screens/home-screen.tsx');
  assert.doesNotMatch(pantalla, /fm3d-theme|foxmind-product|temaAnterior|fmr-h-app|classrooms-surface|<Notice\b|shared-ui\/feedback/u);
  assert.match(pantalla, /PaginaSesion/u, 'sin sesión, el fallo ocupa el lugar del contenido');
  assert.match(pantalla, /useAvisosSiHay/u, 'con sesión, el fallo emerge como aviso');
  const docente = leer('apps/web/src/features/home/inicio/InicioDocente.tsx');
  assert.doesNotMatch(docente, /dialogo\b/u, 'el selector ya no necesita que la pantalla lo envuelva');
  const selector = leer('apps/web/src/features/home/dashboard/HomeRoomPicker.tsx');
  assert.match(selector, /<Dialogo\b/u);
  assert.doesNotMatch(selector, /shared-ui\/feedback|fm-home-room|<Dialog\b/u);
  const ficha = leer('apps/web/src/features/teacher-support/TeacherSupportDialog.tsx');
  assert.match(ficha, /<Dialogo\b/u);
  assert.doesNotMatch(ficha, /<Dialog\b/u);
});
