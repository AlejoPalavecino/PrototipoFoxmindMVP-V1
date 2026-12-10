import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

// Corte 13, parte 13a (odd/tasks/rediseno-notificaciones-perfil.md): el centro de avisos con el diseño nuevo.
const { CentroAvisos } = loadTsModule('apps/web/src/features/notifications/rediseno/CentroAvisos.tsx');
const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : '';
const ahora = new Date();
const aviso = (id, eventType, extra = {}) => ({ id, eventType, classroomName: 'Aula sintética', activityTitle: 'Actividad',
  createdAt: ahora.toISOString(), readAt: null, ...extra });
const base = { role: 'student', items: [], unread: 0, total: 0, onlyUnread: false, kind: 'all', error: '', status: '', busy: false,
  more: false, onFilter() {}, onReadAll() {}, onToggle() {}, onOpen() {}, onReload() {}, onMore() {} };
const vista = props => CentroAvisos({ ...base, ...props });
const buscar = (arbol, predicado) => descendants(arbol, predicado);

test('cabecera: dice cuántas quedan sin leer o que está al día, y marca todas sin «Deshacer» (NO-2)', () => {
  const con = vista({ items: [aviso('a', 'GRADE_PUBLISHED')], unread: 3, total: 5 });
  assert.equal(text(buscar(con, n => n.type === 'h1')[0]), 'Notificaciones');
  assert.match(text(con), /Tenés 3 notificaciones sin leer\./);
  const marcar = buscar(con, n => n.type === 'button' && text(n) === 'Marcar todas como leídas')[0];
  assert.equal(marcar.props.disabled, false);
  const una = vista({ items: [aviso('a', 'GRADE_PUBLISHED')], unread: 1, total: 1 });
  assert.match(text(una), /Tenés 1 notificación sin leer\./);
  const al = vista({ items: [aviso('a', 'GRADE_PUBLISHED', { readAt: ahora.toISOString() })], unread: 0, total: 1 });
  assert.match(text(al), /Estás al día\./);
  assert.equal(buscar(al, n => n.type === 'button' && text(n) === 'Marcar todas como leídas')[0].props.disabled, true);
  for (const arbol of [con, al]) {
    assert.doesNotMatch(text(arbol), /Deshacer/);
    assert.doesNotMatch(text(arbol), /correo/i, 'sin enlace a los avisos por correo (PE-4)');
  }
});

test('filtros: «Todas» y «Sin leer» con los conteos de la cuenta, y el tipo (NO-1)', () => {
  const llamadas = [];
  const arbol = vista({ items: [], unread: 2, total: 9, kind: 'activity', onFilter: (...args) => llamadas.push(args) });
  const lectura = buscar(arbol, n => n.props?.role === 'group' && n.props['aria-label'] === 'Estado de lectura')[0];
  const botones = buscar(lectura, n => n.type === 'button');
  assert.deepEqual(botones.map(text), ['Todas 9', 'Sin leer 2']);
  assert.deepEqual(botones.map(b => b.props['aria-pressed']), [true, false]);
  botones[1].props.onClick();
  const tipos = buscar(arbol, n => n.props?.role === 'group' && n.props['aria-label'] === 'Tipo de notificación')[0];
  const chips = buscar(tipos, n => n.type === 'button');
  assert.deepEqual(chips.map(text), ['Todos los tipos', 'Actividades', 'Aulas', 'Agenda']);
  assert.equal(chips.find(chip => chip.props['aria-pressed']).key, 'activity');
  chips[3].props.onClick();
  assert.deepEqual(llamadas, [[true, 'activity'], [false, 'agenda']]);
  const sinConteo = vista({ items: null, hasCounts: false });
  assert.deepEqual(buscar(sinConteo, n => n.type === 'button' && /^(Todas|Sin leer)/.test(text(n))).map(text), ['Todas —', 'Sin leer —']);
});

test('filas: sello por tipo, detalle, origen, hora, punto de sin leer y las dos acciones; una entrega es un aviso (NO-3)', () => {
  const abiertos = [], alternados = [];
  const items = [aviso('a', 'SUBMISSION_RECEIVED', { actorName: 'Ana' }), aviso('b', 'SUBMISSION_RECEIVED', { actorName: 'Beto', readAt: ahora.toISOString() })];
  const arbol = vista({ items, unread: 1, total: 2, onOpen: item => abiertos.push(item.id), onToggle: item => alternados.push(item.id) });
  const filas = buscar(arbol, n => n.type === 'article');
  assert.equal(filas.length, 2, 'cada entrega sigue siendo su propio aviso');
  assert.deepEqual(filas.map(f => f.props['data-notice-id']), ['a', 'b']);
  assert.deepEqual(filas.map(f => f.props['data-sin-leer']), [true, undefined]);
  assert.equal(buscar(filas[0], n => n.props?.className === 'fmr-nt-sello')[0].props['data-tono'], 'sky');
  assert.equal(text(buscar(filas[0], n => n.type === 'h3')[0]), 'Ana entregó su actividad');
  assert.match(text(filas[0]), /Actividad/);
  assert.match(text(filas[0]), /Aula sintética/);
  assert.equal(buscar(filas[0], n => n.type === 'time')[0].props.dateTime, items[0].createdAt);
  assert.equal(buscar(filas[0], n => n.props?.role === 'img' && n.props['aria-label'] === 'Sin leer').length, 1);
  assert.equal(buscar(filas[1], n => n.props?.role === 'img').length, 0);
  buscar(filas[0], n => n.type === 'button' && text(n) === 'Revisar entrega')[0].props.onClick();
  buscar(filas[0], n => n.type === 'button' && n.props.title === 'Marcar como leída')[0].props.onClick();
  assert.equal(buscar(filas[1], n => n.type === 'button' && n.props['aria-label'] === 'Marcar como no leída: Beto entregó su actividad').length, 1);
  assert.deepEqual([abiertos, alternados], [['a'], ['a']]);
  const grupos = buscar(arbol, n => n.type === 'section' && n.props.className === 'fmr-nt-grupo');
  assert.deepEqual(grupos.map(g => g.props['aria-label']), ['Hoy']);
  const evento = vista({ items: [aviso('c', 'AGENDA_REMINDER', { title: 'Repaso', startsAt: ahora.toISOString() })], unread: 1, total: 1 });
  assert.equal(buscar(evento, n => n.type === 'button' && text(n) === 'Ver evento')[0].props['aria-haspopup'], 'dialog');
});

test('páginas, vacíos, error y contenido que ya no está (NO-1)', () => {
  const mas = [];
  const conMas = vista({ items: [aviso('a', 'GRADE_PUBLISHED')], unread: 1, total: 30, more: true, onMore: () => mas.push(1) });
  buscar(conMas, n => n.type === 'button' && text(n) === 'Cargar más notificaciones')[0].props.onClick();
  assert.deepEqual(mas, [1]);
  assert.match(text(vista({ items: [], total: 0 })), /Las próximas novedades llegan acá/);
  const leido = vista({ items: [], total: 4, unread: 0, onlyUnread: true });
  assert.match(text(leido), /No te queda nada por leer/);
  assert.ok(buscar(leido, n => n.type === 'button' && text(n) === 'Ver todas').length);
  assert.match(text(vista({ items: [], total: 4, kind: 'agenda' })), /No hay avisos de este tipo/);
  const cargando = vista({ items: null, hasCounts: false });
  assert.equal(buscar(cargando, n => n.props?.className === 'fmr-carga').length, 1);
  assert.equal(buscar(cargando, n => n.props?.className === 'fmr-nt-lista')[0].props['aria-busy'], true);
  const fallo = vista({ items: [], error: 'No pudimos cargar tus notificaciones.' });
  const alerta = buscar(fallo, n => n.props?.role === 'alert')[0];
  assert.match(text(alerta), /No pudimos cargar/);
  assert.ok(buscar(alerta, n => n.type === 'button' && text(n) === 'Actualizar notificaciones').length);
  assert.doesNotMatch(text(fallo), /Las próximas novedades/);
  const cerrar = [];
  const ya = vista({ items: [], unavailable: true, onDismissUnavailable: () => cerrar.push(1) });
  const dialogo = buscar(ya, n => n.type?.name === 'Dialogo')[0];
  assert.equal(dialogo.props.titulo, 'Este contenido ya no está disponible');
  buscar(ya, n => n.type === 'button' && text(n) === 'Volver a notificaciones')[0].props.onClick();
  assert.deepEqual(cerrar, [1]);
});

test('la pantalla y la revisión usan sólo el rediseño, sin el tema anterior ni la capa propia', () => {
  const { usaRediseno } = loadTsModule('apps/web/src/application/shell/rediseno-routes.ts');
  assert.equal(usaRediseno('/notificaciones'), true);
  const pantalla = fs.readFileSync('apps/web/src/screens/notifications-screen.tsx', 'utf8');
  assert.doesNotMatch(pantalla, /foxmind-product|fm3d-theme|p5-app|Notice/);
  assert.match(pantalla, /ArmazonRediseno/);
  const revision = fs.readFileSync('apps/web/src/application/workflows/notification-review/NotificationReview.tsx', 'utf8');
  assert.doesNotMatch(revision, /createPortal|CapaRediseno|feedback\.tsx|InvitationPreview|p5-form-footer/);
  assert.match(revision, /VistaPrevia/);
  const bandeja = fs.readFileSync('apps/web/src/features/notifications/inbox/Notifications.tsx', 'utf8');
  assert.match(bandeja, /CentroAvisos/);
  assert.match(bandeja, /p6-notifications-toggle/, 'el acceso del menú anterior sigue mientras haya pantallas sin migrar');
});

test('la hoja nueva vive en la capa .fmr y la bandeja anterior salió de la cascada', async () => {
  const producto = fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8');
  assert.match(producto, /notifications\/styles\/rediseno\/notificaciones\.css/);
  const estilos = fs.readFileSync('apps/web/src/features/notifications/styles/rediseno/notificaciones.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const regla of estilos.split('}').map(parte => parte.split('{').at(-2) ?? '').map(s => s.trim()).filter(s => s && !s.startsWith('@')))
    for (const selector of regla.split(/,(?![^(]*\))/)) assert.match(selector.trim(), /^\.fmr /, `regla fuera de la capa: ${selector}`);
  assert.doesNotMatch(estilos, /outline:\s*(none|0)/);
  for (const linea of estilos.split('\n')) assert.ok(linea.length <= 200, linea.slice(0, 80));
  const { appStylesheets } = await import('./helpers/global-style-fixture.mjs');
  const retiradas = /\.(nt-(?!nav-link)[\w-]+|parity-notifications|entry-notifications|p6-notifications)(?![\w-])|#notifications-main/;
  for (const hoja of [...appStylesheets(), 'apps/web/src/application/shell/styles/classrooms-surface.module.css']) {
    const css = fs.readFileSync(hoja, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/:(is|where|not)\((?:[^()]|\([^()]*\))*\)/g, '');
    for (const selector of css.split('}').map(parte => parte.split('{').at(-2) ?? '').filter(Boolean))
      assert.doesNotMatch(selector, retiradas, `${hoja.replaceAll('\\', '/').split('apps/').at(-1)}:${selector.trim().slice(0, 120)}`);
  }
  for (const retirado of ['apps/web/src/features/notifications/inbox/NotificationCenter.tsx', 'apps/web/src/features/notifications/inbox/notification-center.module.css',
    'apps/web/src/features/notifications/inbox/styles/expedition-notifications.css', 'apps/web/src/features/notifications/inbox/styles/notifications.css',
    'apps/web/src/features/classrooms/enrollment/InvitationPreview.tsx', 'apps/web/src/features/classrooms/styles/parity-classroom-collection.css',
    'apps/web/public/brand/banners/notificaciones-2400.webp', 'apps/web/public/brand/banners/notificaciones-1200.webp'])
    assert.equal(fs.existsSync(retirado), false, `${retirado} se retiró en la 13a`);
});
