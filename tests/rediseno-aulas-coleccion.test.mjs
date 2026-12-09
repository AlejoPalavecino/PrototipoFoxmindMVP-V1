// Corte 5 del rediseño, parte 5b.1: Mis aulas e ingreso con código con el diseño nuevo.
// Sin red ni proveedores: funciones puras, el marcado del servidor y el código fuente.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const datos = () => loadTsModule('apps/web/src/features/classrooms/collection/coleccion-rediseno.ts');
const codigo = () => loadTsModule('apps/web/src/features/classrooms/enrollment/codigo-ingreso.ts');
const coleccion = () => loadTsModule('apps/web/src/features/classrooms/collection/ColeccionAulas.tsx');
const invitaciones = () => loadTsModule('apps/web/src/features/classrooms/enrollment/InvitacionesEnLinea.tsx');
const html = (Component, props) => renderToStaticMarkup(createElement(Component, props));
const room = (id, extra = {}) => ({ id, role: 'teacher', name: `Aula ${id}`, subject: 'Matemática', division: '3.° A', academicYear: 2026, timezone: 'UTC',
  coverKey: 'math', teacher: 'Ana Ensayo', revision: '1', archived: false, ...extra });
const draft = (id, payload = {}, extra = {}) => ({ id, revision: '1', publishedClassroomId: null, payload: { name: `Borrador ${id}`, coverKey: 'math', ...payload }, ...extra });
const invitacion = (id, extra = {}) => ({ id, expiresAt: '2026-12-15T12:00:00.000Z', name: `Taller ${id}`, subject: 'Lengua', division: '3.° A',
  coverKey: 'literature', academicYear: 2026, teacher: 'Ana Ensayo', ...extra });
const nada = () => {};
const base = { search: '', onSearch: nada, onCreate: nada, onJoin: nada, onContinue: nada, onDelete: nada, onEnter: nada, busy: false };
const contar = (marcado, patron) => (marcado.match(patron) ?? []).length;

test('el código se agrupa como XXXX-XXXX sin romper los códigos de 6 dígitos', () => {
  const { agruparCodigo } = codigo();
  const { normalizeAccessCodeInput } = loadTsModule('src/core/domain/classrooms/access-code.ts');
  assert.equal(agruparCodigo('abcd'), 'ABCD');
  assert.equal(agruparCodigo('abcde'), 'ABCD-E');
  assert.equal(agruparCodigo('w8rt 3esc'), 'W8RT-3ESC');
  assert.equal(agruparCodigo('W8RT-3ESC-XYZ'), 'W8RT-3ESC', 'no pasa de 8 caracteres');
  assert.equal(agruparCodigo('012345'), '012345', 'un código anterior de 6 dígitos queda junto');
  assert.equal(agruparCodigo('2345678'), '2345-678');
  assert.equal(agruparCodigo('23456789'), '2345-6789');
  for (const escrito of ['w8rt3esc', '012345', '23456789']) assert.ok(normalizeAccessCodeInput(agruparCodigo(escrito)), escrito);
});

test('el resumen de la cabecera cuenta aulas activas y estudiantes según el rol', () => {
  const { resumenColeccion } = datos();
  assert.equal(resumenColeccion('teacher', [room('a', { studentCount: 12 }), room('b', { studentCount: 3 }), room('c', { archived: true, studentCount: 9 })]),
    '2 aulas activas · 15 estudiantes');
  assert.equal(resumenColeccion('teacher', [room('a', { studentCount: 1 })]), '1 aula activa · 1 estudiante');
  assert.equal(resumenColeccion('teacher', [room('a', { studentCount: 4 }), room('b')]), '2 aulas activas', 'sin la cantidad de todas, no la suma');
  assert.equal(resumenColeccion('teacher', []), '0 aulas activas');
  assert.equal(resumenColeccion('student', []), 'Entrá con el código que te pasa tu docente');
  assert.equal(resumenColeccion('student', [room('a', { role: 'student', archived: true })]), 'Entrá con el código que te pasa tu docente');
  assert.equal(resumenColeccion('student', [room('a', { role: 'student' })]), 'Estás en 1 aula');
  assert.equal(resumenColeccion('student', [room('a', { role: 'student' }), room('b', { role: 'student' })]), 'Estás en 2 aulas');
});

test('la fila del borrador dice en qué paso quedó, con los nombres del asistente', () => {
  const { pasoBorrador, PASOS_AULA } = datos();
  const asistente = fs.readFileSync('apps/web/src/application/workflows/classroom-creation/ClassroomWizard.tsx', 'utf8');
  assert.deepEqual([...asistente.matchAll(/^\s+label: '([^']+)',$/gm)].map(match => match[1]).slice(0, 4), [...PASOS_AULA]);
  assert.equal(pasoBorrador(draft('a', { wizardStep: 1 })), 'Borrador · quedaste en el paso 2, «El programa»');
  assert.equal(pasoBorrador(draft('a', { wizardStep: 0 })), 'Borrador · quedaste en el paso 1, «Tu aula»');
  assert.equal(pasoBorrador(draft('a')), 'Borrador · quedaste en el paso 1, «Tu aula»', 'sin paso guardado, el asistente abre en el primero');
  assert.equal(pasoBorrador(draft('a', { wizardStep: 9 })), 'Borrador');
});

test('docente: una sola acción de crear, pestañas con cantidad, búsqueda y tarjetas que entran al aula', () => {
  const { ColeccionAulas } = coleccion();
  const marcado = html(ColeccionAulas, { ...base, accountRole: 'teacher', teach: [room('a', { studentCount: 12, planProgress: { taught: 3, total: 8 } }), room('b', { archived: true })], study: [],
    drafts: [draft('d'), draft('e', {}, { publishedClassroomId: 'b' })] });
  assert.match(marcado, /<h1[^>]*>Mis aulas<\/h1>/);
  assert.match(marcado, /1 aula activa · 12 estudiantes/);
  assert.equal(contar(marcado, />Crear aula</g), 1, 'la cabecera es el único lugar para crear');
  assert.doesNotMatch(marcado, /Ingresar con un código|Unirme con código/);
  assert.match(marcado, /role="tablist"[^>]*aria-label="Estado de las aulas"/);
  for (const [nombre, cantidad] of [['Activas', 1], ['Borradores', 1], ['Archivadas', 1]])
    assert.match(marcado, new RegExp(`role="tab"[^>]*>${nombre} <span[^>]*>${cantidad}</span>`), nombre);
  assert.match(marcado, /<input[^>]*type="search"/);
  assert.match(marcado, /<label[^>]*><span[^>]*>Buscar aula<\/span>/);
  assert.match(marcado, /<a[^>]*href="\/aulas\/a\/plan"[^>]*aria-label="Entrar al aula Aula a"/);
  assert.doesNotMatch(marcado, /Entrar al aula Aula b/, 'las archivadas no están en Activas');
  assert.match(marcado, /Matemática · 3.° A/);
  assert.match(marcado, /<h3>Aula a<\/h3>/, 'el nombre del aula es un encabezado, para saltar entre aulas');
  assert.match(marcado, /3 de 8 temas dados/);
  assert.match(marcado, /role="progressbar"[^>]*aria-valuenow="38"/);
  assert.match(marcado, /role="status"[^>]*>Mostrando 1 de 2 aulas</);
});

test('docente: los borradores son filas con «Retomar» y eliminar a la vista; las publicadas no aparecen', () => {
  const { ColeccionAulas } = coleccion();
  const marcado = html(ColeccionAulas, { ...base, accountRole: 'teacher', initialState: 'pending', teach: [], study: [],
    drafts: [draft('d', { wizardStep: 2 }), draft('s', { name: '' }), draft('p', {}, { publishedClassroomId: 'x' })] });
  assert.match(marcado, /Borrador d/);
  assert.match(marcado, /Borrador · quedaste en el paso 3, «El recorrido»/);
  assert.match(marcado, /Aula sin nombre/);
  assert.doesNotMatch(marcado, /Borrador p/);
  assert.equal(contar(marcado, />Retomar</g), 2);
  assert.match(marcado, /aria-label="Eliminar borrador Borrador d"/);
  assert.match(marcado, /aria-label="Eliminar borrador sin nombre"/);
  assert.match(marcado, /aria-selected="true"[^>]*>Borradores/);
});

test('estados vacíos: dicen qué falta sin repetir la acción de la cabecera', () => {
  const { ColeccionAulas } = coleccion();
  const docente = html(ColeccionAulas, { ...base, accountRole: 'teacher', teach: [], study: [], drafts: [] });
  assert.match(docente, /Tu primera aula empieza con una idea/);
  assert.equal(contar(docente, />Crear aula</g), 1);
  const borradores = html(ColeccionAulas, { ...base, accountRole: 'teacher', initialState: 'pending', teach: [], study: [], drafts: [] });
  assert.match(borradores, /No tenés aulas a medio crear/);
  assert.equal(contar(borradores, />Crear aula</g), 1);

  const estudiante = html(ColeccionAulas, { ...base, accountRole: 'student', teach: [], study: [], drafts: [] });
  assert.match(estudiante, /Todavía no estás en ningún aula/);
  assert.equal(contar(estudiante, />Ingresar con un código</g), 1, 'una sola acción de unirse');
  assert.match(estudiante, /<a[^>]*href="\/carpetas-de-estudio"[^>]*>Ir a Mi estudio<\/a>/);
  assert.doesNotMatch(estudiante, /Crear aula|role="tablist"/);

  const busqueda = html(ColeccionAulas, { ...base, accountRole: 'teacher', search: 'nada', teach: [room('a')], study: [], drafts: [] });
  assert.match(busqueda, /No encontramos esa aula/);
  assert.match(busqueda, />Limpiar búsqueda</);
});

test('estudiante: ve su docente en la tarjeta y sus archivadas sólo si tiene alguna', () => {
  const { ColeccionAulas } = coleccion();
  const sin = html(ColeccionAulas, { ...base, accountRole: 'student', teach: [], study: [room('a', { role: 'student' })], drafts: [] });
  assert.match(sin, /Estás en 1 aula/);
  assert.match(sin, /Ana Ensayo/);
  assert.match(sin, /aria-label="Entrar al aula Aula a · Docente: Ana Ensayo"/);
  assert.doesNotMatch(sin, /role="tablist"/);
  const con = html(ColeccionAulas, { ...base, accountRole: 'student', teach: [], study: [room('a', { role: 'student' }), room('b', { role: 'student', archived: true })], drafts: [] });
  assert.match(con, /role="tab"[^>]*>Activas <span[^>]*>1<\/span>/);
  assert.match(con, /role="tab"[^>]*>Archivadas <span[^>]*>1<\/span>/);
  assert.doesNotMatch(con, />Borradores/);
});

test('invitaciones: cada una en una tarjeta con vencimiento, «Ahora no» y «Sumarme»', () => {
  const { InvitacionesEnLinea } = invitaciones();
  const marcado = html(InvitacionesEnLinea, { items: [invitacion('a'), invitacion('b')], onAccept: async () => {} });
  assert.match(marcado, /Te invitaron a «Taller a»/);
  assert.match(marcado, /Ana Ensayo · Lengua · 3.° A/);
  assert.match(marcado, /Podés sumarte hasta el 15 de diciembre/);
  assert.equal(contar(marcado, />Ahora no</g), 2);
  assert.equal(contar(marcado, />Sumarme</g), 2);
  assert.match(marcado, /aria-label="Invitaciones pendientes"/);
  assert.equal(html(InvitacionesEnLinea, { items: [], onAccept: async () => {} }), '');
});

test('Mis aulas usa el rediseño, también en el asistente (5h)', () => {
  const { usaRediseno } = loadTsModule('apps/web/src/application/shell/rediseno-routes.ts');
  assert.equal(usaRediseno('/mis-aulas'), true);
  assert.equal(usaRediseno('/aulas/[id]/[[...seccion]]'), true, 'el aula entra al menú nuevo en la 5c.1 (rediseno-aulas-cabecera)');
  const app = fs.readFileSync('apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx', 'utf8');
  assert.match(app, /ColeccionRediseno/);
  assert.doesNotMatch(app, /id="foxmind-product"/, 'el asistente ya no usa el tema anterior (rediseno-aulas-asistente)');
  const pantalla = fs.readFileSync('apps/web/src/screens/classrooms-screen.tsx', 'utf8');
  // 5i: la pantalla sólo se monta en páginas migradas y siempre le pasa la sesión del rediseño.
  assert.match(pantalla, /rediseno=\{\{ user, onCerrarSesion: \(\) => void logout\(\), cerrando: busy \}\}/);
  assert.doesNotMatch(pantalla, /usaRediseno|accountActions/);
  assert.match(app, /rediseno: SesionRediseno;/);
  assert.doesNotMatch(app, /AppNavbar|const anterior|<Notifications /, 'sin el menú ni la colección anteriores (5i)');
  const producto = fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8');
  assert.match(producto, /classrooms\/styles\/rediseno\/coleccion\.css/);
  const estilos = fs.readFileSync('apps/web/src/features/classrooms/styles/rediseno/coleccion.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const regla of estilos.split('}').map(parte => parte.split('{')[0].trim()).filter(selector => selector && !selector.startsWith('@') && !/^(from|to|\d)/.test(selector)))
    for (const selector of regla.split(',')) assert.match(selector.trim(), /^\.fmr /, `regla fuera de la capa: ${selector}`);
});

test('los estilos de la colección anterior salieron de la cascada (5b.2c)', async () => {
  const { appStylesheets } = await import('./helpers/global-style-fixture.mjs');
  const hojas = [...appStylesheets(), 'apps/web/src/application/shell/styles/classrooms-surface.module.css',
    'apps/web/src/features/classrooms/styles/classroom-experience.module.css'];
  assert.equal(hojas.some(hoja => hoja.endsWith('expedition-classrooms.css')), false);
  const retiradas = /\.(parity-catalog|cl-catalog|classrooms-welcome|collection-toolbar|collection-count|collection-code-field|collection-notice|collection-hero|collection-reference-hero|draft-nudge|p5-invitations|p5-drafts|folder-pending|cl-search|cl-filter-bar|fm3-classroom-card|fm3-collection-[\w-]+)(?![\w-])/;
  for (const hoja of hojas) {
    // Dentro de :is(), :where(), :not() o :has() una clase retirada no aplica nada por sí sola; se mira el resto del selector.
    const css = fs.readFileSync(hoja, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/:(is|where|not|has)\((?:[^()]|\([^()]*\))*\)/g, '');
    for (const selector of css.split('}').map(parte => parte.split('{').at(-2) ?? '').filter(Boolean))
      assert.doesNotMatch(selector, retiradas, `${hoja.replaceAll('\\', '/').split('apps/').at(-1)}:${selector.trim().slice(0, 120)}`);
  }
  assert.equal(fs.existsSync('apps/web/public/brand/banners/aulas-2400.webp'), false, 'el banner anterior de Mis aulas no tiene uso');
});
