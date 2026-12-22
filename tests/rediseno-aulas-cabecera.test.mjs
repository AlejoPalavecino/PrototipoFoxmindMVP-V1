// Corte 5 del rediseño, parte 5c.1: el aula en el menú nuevo, con su cabecera y sus pestañas.
// Sin red ni proveedores: funciones puras, el marcado del servidor y el código fuente.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const datos = () => loadTsModule('apps/web/src/features/classrooms/workspace/cabecera-aula.ts');
const vista = () => loadTsModule('apps/web/src/features/classrooms/workspace/CabeceraAula.tsx');
const html = (Component, props) => renderToStaticMarkup(createElement(Component, props));
const topic = (status, id) => ({ id, name: `Tema ${id}`, status });
const room = (extra = {}) => ({ id: 'aula-1', role: 'teacher', name: 'Matemática 3.° A', subject: 'Matemática', division: '3.° A', academicYear: 2026,
  timezone: 'UTC', coverKey: 'math', teacher: 'Ana Ensayo', revision: '1', archived: false, studentCount: 24,
  units: [{ id: 'u1', name: 'Unidad 1', topics: [topic('TAUGHT', 't1'), topic('NEXT', 't2'), topic('PENDING', 't3')] }], ...extra });
const nada = () => {};

test('el color sale de la portada, incluidas las claves viejas, y su texto se lee', () => {
  const { colorAula, COLORES_PORTADA, contraste, colorOscurecido } = datos();
  assert.equal(colorAula('math').fondo, '#FF782D', 'Matemática usa el naranja de la maqueta');
  assert.equal(colorAula('creative').fondo, '#5A9FE0');
  assert.equal(colorAula('literature').fondo, '#1D6B57');
  // Las claves viejas pasan por la misma equivalencia que la ilustración (learningCover).
  assert.equal(colorAula('create').fondo, COLORES_PORTADA.creative);
  assert.equal(colorAula('discover').fondo, COLORES_PORTADA.science);
  assert.equal(colorAula('explore').fondo, COLORES_PORTADA.general);
  assert.equal(colorAula('desconocida').fondo, COLORES_PORTADA.general);
  assert.equal(colorAula(undefined).fondo, COLORES_PORTADA.general);
  for (const clave of [...Object.keys(COLORES_PORTADA), 'create', 'discover', 'explore']) {
    const { fondo, texto } = colorAula(clave);
    // El texto chico va sobre el color pleno (4,5:1); el título, grande, puede llegar al extremo oscurecido (3:1).
    assert.ok(contraste(fondo, texto) >= 4.5, `${clave}: ${contraste(fondo, texto).toFixed(2)} sobre ${fondo}`);
    assert.ok(contraste(colorOscurecido(fondo), texto) >= 3, `${clave}: extremo oscuro`);
  }
  assert.equal(colorAula('literature').oscuro, true, 'el verde pino lleva texto blanco');
  assert.equal(colorAula('math').oscuro, false, 'el naranja lleva texto oscuro');
});

test('la textura es siempre la misma para un aula y cambia entre aulas', () => {
  const { texturaAula } = datos();
  const una = texturaAula('aula-1', false);
  assert.equal(una.length, 54);
  assert.deepEqual(texturaAula('aula-1', false), una);
  assert.notDeepEqual(texturaAula('aula-2', false), una);
  for (const forma of una) {
    assert.ok(forma.x >= 0 && forma.x <= 1000 && forma.y >= 0 && forma.y <= 240);
    assert.ok(forma.opacidad > 0 && forma.opacidad <= 0.21, 'sobre un color claro, la textura es suave');
  }
  assert.ok(texturaAula('aula-1', true).every(forma => forma.opacidad <= 0.4));
});

test('las cifras del docente y del estudiante', () => {
  const { cifrasAula } = datos();
  assert.deepEqual(cifrasAula(room(), 3), [
    { valor: '24', texto: 'estudiantes' }, { valor: '1 de 3', texto: 'temas dados' }, { valor: '3', texto: 'entregas por corregir' }]);
  assert.deepEqual(cifrasAula(room({ studentCount: 1 }), 1).map(c => c.texto), ['estudiante', 'temas dados', 'entrega por corregir']);
  assert.deepEqual(cifrasAula(room({ studentCount: undefined })).map(c => c.texto), ['temas dados', 'entregas por corregir'],
    'sin la cantidad de estudiantes no se inventa un cero');
  assert.equal(cifrasAula(room()).at(-1).valor, '—', 'mientras se cargan las actividades, una raya');
  assert.deepEqual(cifrasAula(room({ role: 'student' }), 2), [
    { valor: 'Ana Ensayo', texto: 'docente' }, { valor: '1 de 3', texto: 'temas dados' }, { valor: '2', texto: 'actividades abiertas' }]);
  assert.equal(cifrasAula(room({ role: 'student' }), 1).at(-1).texto, 'actividad abierta');
});

test('la cabecera del docente: identidad, cifras, archivada e invitar', () => {
  const { CabeceraAula } = vista();
  const marcado = html(CabeceraAula, { room: room(), pendingCount: 3, onExit: nada, onInvite: nada });
  assert.match(marcado, /<h1>Matemática 3\.° A<\/h1>/);
  assert.match(marcado, /Matemática · 3\.° A · 2026/);
  assert.match(marcado, /Volver a Mis aulas/);
  assert.match(marcado, /background:linear-gradient\(100deg, #FF782D 45%, #d16225\);color:#202C3D/, 'el color de Matemática con su oscurecido y texto oscuro');
  assert.match(marcado, /<b>1 de 3<\/b>temas dados/);
  assert.match(marcado, /aria-label="Invitar estudiantes"/);
  assert.doesNotMatch(marcado, /Archivada/);
  const archivada = html(CabeceraAula, { room: room({ archived: true }), onExit: nada, onInvite: nada });
  assert.match(archivada, /Archivada/);
  assert.match(archivada, /<button[^>]*aria-label="Invitar estudiantes"[^>]*disabled=""/, 'en un aula archivada no se invita');
});

test('la cabecera del estudiante lleva a su carpeta de estudio y «Volver» sale del aula', async () => {
  const { CabeceraAula } = vista();
  const salidas = [];
  const view = hookView(CabeceraAula, { room: room({ role: 'student' }), pendingCount: 1, onExit: () => salidas.push(1), onInvite: nada, carpeta: { href: '/carpetas-de-estudio/c1', existe: true } });
  await view.flush();
  const botones = descendants(view.tree, n => typeof n.props?.onClick === 'function');
  const texto = n => [n.props?.children].flat(Infinity).filter(x => typeof x === 'string').join('');
  botones.find(b => texto(b).includes('Volver a Mis aulas')).props.onClick();
  const enlace = descendants(view.tree, n => n.type === 'a' && texto(n).includes('Mi carpeta de estudio'))[0];
  assert.equal(enlace.props.href, '/carpetas-de-estudio/c1');
  assert.match(html(vista().CabeceraAula, { room: room({ role: 'student' }), carpeta: { href: '/carpetas-de-estudio?crear=1&aula=x', existe: false }, onExit: nada, onInvite: nada }), /Estudiar esta aula/);
  assert.deepEqual(salidas, [1]);
  assert.doesNotMatch(html(vista().CabeceraAula, { room: room({ role: 'student' }), onExit: nada, onInvite: nada }), /Invitar/);
});

test('la carpeta del aula: la vinculada activa, el borrador si no hay otra, o crearla cuando el plan tiene temas', () => {
  const { carpetaDelAula } = loadTsModule('apps/web/src/application/workflows/classroom-workspace/use-carpeta-aula.ts');
  const aula = { id: 'a1', units: [{ topics: [{ id: 't' }] }] }, item = (id, status, linkedClassroomId = 'a1') => ({ id, status, linkedClassroomId });
  assert.deepEqual(carpetaDelAula(aula, [item('b', 'DRAFT'), item('c', 'ACTIVE')]), { href: '/carpetas-de-estudio/c', existe: true });
  assert.deepEqual(carpetaDelAula(aula, [item('b', 'DRAFT')]), { href: '/carpetas-de-estudio/b', existe: true });
  assert.deepEqual(carpetaDelAula(aula, [item('x', 'ACTIVE', 'otra'), item('z', 'ARCHIVED')]), { href: '/carpetas-de-estudio?crear=1&aula=a1', existe: false });
  assert.equal(carpetaDelAula({ id: 'a1', units: [{ topics: [] }] }, []), undefined, 'sin temas no hay plan para estudiar');
});

test('las pestañas son las de hoy (AU-6), como botones con aria-current', () => {
  const { PestanasAula } = vista();
  const etiquetas = marcado => [...marcado.matchAll(/<span>([^<]+)<\/span><\/button>/g)].map(m => m[1]);
  const docente = html(PestanasAula, { teacher: true, selected: 'wall', onSelect: nada, tabsRef: { current: null } });
  assert.deepEqual(etiquetas(docente), ['Plan', 'Muro', 'Biblioteca', 'Actividades', 'Progreso', 'Estudiantes', 'Historial', 'Ajustes']);
  assert.match(docente, /aria-label="Secciones del aula"/);
  assert.equal((docente.match(/aria-current="page"/g) ?? []).length, 1);
  assert.match(docente, /data-section="wall" aria-current="page"/);
  const estudiante = html(PestanasAula, { teacher: false, selected: 'plan', onSelect: nada, tabsRef: { current: null } });
  assert.deepEqual(etiquetas(estudiante), ['Plan', 'Muro', 'Biblioteca', 'Actividades', 'Mi progreso', 'Compañeros']);
});

// Portadas de classroom-workspace-shell y classroom-interior-redesign (5c.3).
for (const teacher of [true, false]) test(`cada pestaña lleva a su sección, en orden (${teacher ? 'docente' : 'estudiante'})`, () => {
  const { PestanasAula } = vista();
  const pedidos = [];
  const botones = descendants(PestanasAula({ teacher, selected: 'plan', onSelect: s => pedidos.push(s), tabsRef: { current: null } }), n => n.type === 'button');
  for (const boton of botones) boton.props.onClick();
  assert.deepEqual(pedidos, teacher ? ['plan', 'wall', 'library', 'activities', 'progress', 'members', 'history', 'settings']
    : ['plan', 'wall', 'library', 'activities', 'progress', 'members']);
});

test('«Invitar» invita y la portada es su ilustración, decorativa', async () => {
  const { CabeceraAula } = vista();
  let invitaciones = 0;
  const view = hookView(CabeceraAula, { room: room({ coverKey: 'biology' }), onExit: nada, onInvite: () => { invitaciones++; } });
  try {
    await view.flush();
    descendants(view.tree, n => n.props?.['aria-label'] === 'Invitar estudiantes')[0].props.onClick();
    assert.equal(invitaciones, 1);
  } finally { view.close(); }
  const { learningCover } = loadTsModule('apps/shared-ui/covers.ts');
  const marcado = html(CabeceraAula, { room: room({ coverKey: 'biology' }), onExit: nada, onInvite: nada });
  assert.ok(marcado.includes(`src="${learningCover('biology')}"`));
  assert.match(marcado, /<img class="fmr-aula-foto"[^>]*alt=""/);
});

test('los avisos del aula: archivada, éxito y error con «Actualizar aula»; sin datos, carga o error sin inventar pestañas', async () => {
  const { EncabezadoAula, AulaSinDatos } = loadTsModule('apps/web/src/application/workflows/classroom-workspace/aula-rediseno.tsx');
  const props = { room: room({ archived: true }), notice: 'Aula guardada.', error: 'No pudimos leer el aula.', tab: 'plan', tabsRef: { current: null },
    onExit: nada, onInvite: nada, onSelect: nada, onReload: nada };
  const marcado = html(EncabezadoAula, props);
  assert.match(marcado, /Aula archivada · Podés consultar el contenido/);
  assert.match(marcado, /role="status"[^>]*>Aula guardada\./);
  assert.match(marcado, /role="alert"[^>]*>No pudimos leer el aula\.[\s\S]*Actualizar aula/);
  assert.doesNotMatch(html(EncabezadoAula, { ...props, room: room(), notice: '', error: '' }), /fmr-nota/);
  let recargas = 0;
  const error = AulaSinDatos({ error: 'Sin conexión', fallo: true, onReload: () => { recargas++; } });
  const aviso = error.type(error.props);
  descendants(aviso, n => typeof n.props?.onClick === 'function')[0].props.onClick();
  assert.equal(recargas, 1);
  assert.match(html(AulaSinDatos, { fallo: false, onReload: nada }), /Estamos abriendo tu aula/);
  assert.equal(html(AulaSinDatos, { fallo: true, onReload: nada }), '', 'un error sin mensaje no muestra nada');
  for (const marcadoSinDatos of [html(AulaSinDatos, { error: 'x', fallo: true, onReload: nada }), html(AulaSinDatos, { fallo: false, onReload: nada })])
    assert.doesNotMatch(marcadoSinDatos, /Secciones del aula/);
});

test('el aula usa el menú nuevo y, desde 7e, ya no conserva la isla del tema anterior', () => {
  const app = fs.readFileSync('apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx', 'utf8');
  assert.match(app, /return <ArmazonRediseno[^>]*aulaActual=\{classroomId \?\? undefined\} principalId="aula-principal"/);
  assert.match(app, /<main id="aula-principal" className="fmr-aula-principal"/);
  const aula = fs.readFileSync('apps/web/src/application/workflows/classroom-workspace/Aula.tsx', 'utf8');
  assert.match(aula, /if \(!room\) return <AulaSinDatos /);
  // Desde la 5c.3 el aula sólo existe con el rediseño: sin la cabecera, las pestañas ni las migas anteriores.
  assert.doesNotMatch(aula, /<ClassroomHeader|<ClassroomNavigation|brujula-breadcrumb|IslaAnterior|rediseno: \{/);
  const piezas = fs.readFileSync('apps/web/src/application/workflows/classroom-workspace/aula-rediseno.tsx', 'utf8');
  // 7e: sin la isla ya no se reproducen #foxmind-product ni #classroom-main dentro del aula.
  assert.doesNotMatch(piezas, /IslaAnterior|foxmind-product|classroom-main|fmr-aula-isla/);
  assert.doesNotMatch(piezas.replace(/\/\*[\s\S]*?\*\//g, ''), /<main/);
  assert.match(piezas, /<CabeceraAula /);
  assert.match(piezas, /<PestanasAula /);
  const estilos = fs.readFileSync('apps/web/src/features/classrooms/styles/rediseno/aula.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const regla of estilos.split('}').map(parte => parte.split('{').at(-2) ?? '').map(s => s.trim()).filter(s => s && !s.startsWith('@')))
    for (const selector of regla.split(',')) assert.match(selector.trim(), /^\.fmr /, `regla fuera de la capa: ${selector}`);
  assert.doesNotMatch(estilos, /var\(--(?!fmr-)/, 'sólo variables del rediseño');
  assert.match(fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /classrooms\/styles\/rediseno\/aula\.css/);
});

test('los estilos de la cabecera, las pestañas y las migas anteriores salieron de la cascada (5c.3c)', async () => {
  const { appStylesheets } = await import('./helpers/global-style-fixture.mjs');
  // activity-session.module.css se retiró en 7e junto con la isla.
  const hojas = appStylesheets();
  const retiradas = /\.(class-mast(?:-art|-text)?|bb-class|parity-room-(?:header|identification|identity|miniature|pending|primary-action|quick-links|breadcrumb|navigation)|brujula-breadcrumb|classroom-back|(?:brujula-)?class-tabs|classroom-section-navigation)(?![\w-])/;
  for (const hoja of hojas) {
    const css = fs.readFileSync(hoja, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const selector of css.split('}').map(parte => parte.split('{').at(-2) ?? '').filter(Boolean))
      assert.doesNotMatch(selector, retiradas, `${hoja.replaceAll('\\', '/').split('apps/').at(-1)}:${selector.trim().slice(0, 120)}`);
  }
  // Lo que sigue en uso dentro del aula no se retira con ellas. La regla de `.classroom-inline-empty` vivía sólo bajo
  // #classroom-main, que desde 7e no envuelve al aula: se retiró con heredado-aula-actividades.css (corte 10 de la fidelidad).
  const todo = hojas.map(hoja => fs.readFileSync(hoja, 'utf8')).join('\n');
  for (const clase of ['fmr-h-section-head']) assert.match(todo, new RegExp(`\\.${clase}(?![\\w-])`), clase);
});
