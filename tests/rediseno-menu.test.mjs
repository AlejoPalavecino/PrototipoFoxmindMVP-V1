import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

// Armazón del rediseño (odd/tasks/rediseno-armazon.md). TASK-003: menú único estrenado en Notificaciones.
const ui = () => loadTsModule('apps/shared-ui/rediseno/index.ts');
const datos = () => loadTsModule('apps/web/src/application/navigation/menu-rediseno-datos.ts');
const html = element => renderToStaticMarkup(element);
const aula = (id, archived = false) => ({ id, name: `Aula ${id}`, division: '3.° A', coverKey: 'math', archived });
const persona = { nombre: 'Ana Pérez', rol: 'Docente' };
const menu = (extra = {}) => {
  const { itemsMenu } = datos();
  return { items: itemsMenu('teacher', 3), actual: '/notificaciones', inicio: '/inicio', persona, aulas: datos().aulasMenu([aula('a1'), aula('a2')]), ...extra };
};

test('menú: ítems por rol, sin Ayuda, con Notificaciones y su contador', () => {
  const { itemsMenu } = datos();
  assert.deepEqual(itemsMenu('teacher', 0).map(item => item.label), ['Inicio', 'Mis aulas', 'Agenda', 'Foxy AI', 'Notificaciones']);
  assert.deepEqual(itemsMenu('student', 0).map(item => item.href), ['/inicio', '/mis-aulas', '/carpetas-de-estudio', '/agenda', '/notificaciones']);
  assert.equal(itemsMenu('student', 4).at(-1).cuenta, 4);
  assert.equal(itemsMenu('student', 0).at(-1).cuenta, undefined, 'sin avisos no hay contador');
  const { MenuPrincipal } = ui();
  const salida = html(h(MenuPrincipal, menu()));
  assert.match(salida, /<nav class="fmr-nav-principal" aria-label="Navegación principal">/);
  assert.doesNotMatch(salida, /Ayuda/);
  assert.match(salida, /<a class="fmr-nav-item" href="\/notificaciones" aria-current="page" title="Notificaciones">[\s\S]*?<span class="fmr-nav-txt">Notificaciones<\/span><span class="fmr-nav-cuenta"><span aria-hidden="true">3<\/span><span class="fmr-solo-lector">, 3 sin leer<\/span><\/span><\/a>/);
  assert.equal((salida.match(/aria-current="page"/g) ?? []).length, 1);
});

test('menú: todas las aulas activas con su grupo, sólo con el menú expandido', () => {
  const { aulasMenu } = datos();
  const aulas = aulasMenu([aula('a1'), aula('a2', true), aula('a3'), aula('a4'), aula('a5')]);
  assert.deepEqual(aulas.map(item => item.href), ['/aulas/a1/plan', '/aulas/a3/plan', '/aulas/a4/plan', '/aulas/a5/plan'], 'sin archivadas y sin tope de tres');
  const { MenuPrincipal } = ui();
  const abierto = html(h(MenuPrincipal, menu({ aulas })));
  assert.match(abierto, /<nav class="fmr-nav-aulas" aria-labelledby="[^"]+"><h2 id="[^"]+">Tus aulas<\/h2><ul>/);
  assert.equal((abierto.match(/class="fmr-nav-aula"/g) ?? []).length, 4);
  assert.match(abierto, /<span>Aula a1<small>3\.° A<\/small><\/span>/);
  assert.doesNotMatch(html(h(MenuPrincipal, menu({ aulas, plegado: true }))), /Tus aulas/);
  assert.doesNotMatch(html(h(MenuPrincipal, menu({ aulas: [] }))), /Tus aulas/, 'sin aulas no hay título vacío');
});

test('menú: plegar se anuncia, el pie lleva búsqueda, saldo, perfil y cerrar sesión', () => {
  const { MenuPrincipal } = ui();
  let plegado = 0, salio = 0;
  const vista = MenuPrincipal(menu({ onPlegar: () => plegado++, onCerrarSesion: () => salio++, buscar: h('i', { id: 'buscar' }), saldo: h('i', { id: 'saldo' }) }));
  const salida = html(vista);
  assert.match(salida, /<button type="button" class="fmr-nav-plegar" aria-label="Plegar menú" aria-expanded="true">/);
  assert.match(html(h(MenuPrincipal, menu({ plegado: true, onPlegar() {} }))), /aria-label="Expandir menú" aria-expanded="false"/);
  assert.match(salida, /<i id="buscar"><\/i>[\s\S]*<i id="saldo"><\/i>/);
  assert.match(salida, /<a class="fmr-nav-yo" href="\/profile" aria-label="Mi perfil de Ana Pérez" title="Mi perfil">[\s\S]*Ana Pérez<small>Docente<\/small>/);
  descendants(vista, node => node.props?.className === 'fmr-nav-plegar')[0].props.onClick();
  descendants(vista, node => node.props?.['aria-label'] === 'Cerrar sesión')[0].props.onClick();
  assert.deepEqual([plegado, salio], [1, 1]);
  assert.doesNotMatch(html(h(MenuPrincipal, menu())), /fmr-nav-plegar/, 'sin onPlegar (celular) no se ofrece plegar');
});

test('menú: los enlaces navegan con onNavigate, salvo que se abran aparte', () => {
  const { MenuPrincipal } = ui();
  const destinos = [];
  const vista = MenuPrincipal(menu({ onNavigate: href => destinos.push(href) }));
  const enlace = descendants(vista, node => node.type === 'a' && node.props.href === '/agenda')[0];
  let evitado = false;
  enlace.props.onClick({ button: 0, preventDefault() { evitado = true; } });
  assert.deepEqual([destinos, evitado], [['/agenda'], true]);
  enlace.props.onClick({ button: 0, ctrlKey: true, preventDefault() { assert.fail('Ctrl+clic abre otra pestaña'); } });
  assert.equal(destinos.length, 1);
});

test('plegado: se guarda en la misma clave que el menú anterior y avisa a quien escucha', () => {
  const { leerPlegado, guardarPlegado } = ui();
  const datosMem = new Map(), eventos = [];
  const previo = globalThis.window;
  globalThis.window = { localStorage: { getItem: k => datosMem.get(k) ?? null, setItem: (k, v) => datosMem.set(k, v) }, dispatchEvent: e => eventos.push(e.type) };
  try {
    assert.equal(leerPlegado(), false);
    guardarPlegado(true);
    assert.equal(datosMem.get('foxmind.navigation.collapsed'), 'true');
    assert.equal(leerPlegado(), true);
    assert.deepEqual(eventos, ['foxmind:navigation-collapsed']);
    globalThis.window.localStorage.getItem = () => { throw new Error('bloqueado'); };
    assert.equal(leerPlegado(), true, 'sin almacenamiento vale lo último elegido en la pestaña');
  } finally { globalThis.window = previo; }
});

test('armazón: en escritorio el menú va al costado; en el celular, una barra abre un diálogo que se cierra al navegar', async () => {
  const { Armazon } = ui();
  const props = { menu: menu({ onNavigate() {} }), principalId: 'principal', avisosSaldo: h('i', { id: 'avisos' }), children: h('p', null, 'contenido') };
  const escritorio = html(h(Armazon, props)).replace(/^(<link [^>]*>)+/, ''); // React adelanta la carga de las imágenes
  assert.match(escritorio, /^<div class="fmr-app"( data-plegado="false")?><a class="fmr-saltar" href="#principal">Saltar al contenido<\/a><aside class="fmr-nav fmr-oscuro">/);
  assert.match(escritorio, /<div class="fmr-app-principal"><p>contenido<\/p><\/div><\/div>$/);
  assert.doesNotMatch(escritorio, /id="avisos"/, 'en escritorio avisa el saldo del menú');
  const previo = globalThis.window;
  const oyentes = new Set();
  globalThis.window = { matchMedia: () => ({ matches: false, addEventListener: (_, fn) => oyentes.add(fn), removeEventListener: (_, fn) => oyentes.delete(fn) }), localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, removeEventListener() {} };
  try {
    const navegado = [];
    const view = hookView(Armazon, { ...props, menu: menu({ onNavigate: href => navegado.push(href) }) });
    await view.flush();
    const tapa = html(h('div', null, view.tree));
    assert.match(tapa, /<header class="fmr-tapa fmr-oscuro"><button type="button" class="fmr-tapa-menu" aria-label="Abrir menú" aria-haspopup="dialog" aria-expanded="false">/);
    assert.match(tapa, /id="avisos"/, 'con el menú cerrado los avisos del saldo siguen llegando');
    assert.doesNotMatch(tapa, /<aside/);
    descendants(view.tree, node => node.props?.className === 'fmr-tapa-menu')[0].props.onClick(); await view.flush();
    const movil = descendants(view.tree, node => node.type?.name === 'MenuMovil');
    assert.equal(movil.length, 1);
    movil[0].props.menu.onNavigate('/agenda'); await view.flush();
    assert.deepEqual(navegado, ['/agenda']);
    assert.equal(descendants(view.tree, node => node.type?.name === 'MenuMovil').length, 0, 'navegar cierra el menú');
    view.close();
    assert.equal(oyentes.size, 0, 'deja de escuchar el ancho al desmontar');
  } finally { globalThis.window = previo; }
});

test('notificaciones: estrena el armazón; las demás pantallas siguen con el menú anterior', () => {
  const { usaRediseno } = loadTsModule('apps/web/src/application/shell/rediseno-routes.ts');
  assert.equal(usaRediseno('/notificaciones'), true);
  assert.equal(usaRediseno('/profile'), true, 'Mi perfil se sumó en la 13b');
  assert.equal(usaRediseno('/foxy-ai'), false, 'Foxy sigue con el menú anterior hasta su corte');
  const pantalla = readFileSync('apps/web/src/screens/notifications-screen.tsx', 'utf8');
  assert.match(pantalla, /<ArmazonRediseno /);
  assert.doesNotMatch(pantalla, /AccountNavbar/);
  // Desde la 13a también el contenido es del rediseño: ya no lo envuelve el tema anterior.
  assert.doesNotMatch(pantalla, /foxmind-product|fm3d-theme/);
  assert.match(pantalla, /<main id="notifications-main" className="fmr-nt-pantalla"/);
  const css = readFileSync('apps/shared-ui/rediseno/armazon.css', 'utf8');
  assert.match(css, /@media \(max-width: 1000px\)/, 'el quiebre sigue en 1000 px');
  assert.match(css, /\.fmr \.fmr-nav-aulas ul \{[^}]*overflow-y: auto/, 'las aulas se desplazan');
});
