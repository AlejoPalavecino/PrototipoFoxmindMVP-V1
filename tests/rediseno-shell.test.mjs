import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { appStylesheets } from './helpers/global-style-fixture.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

// Armazón del rediseño (odd/tasks/rediseno-armazon.md). TASK-001: paleta de búsqueda.
const ui = () => loadTsModule('apps/shared-ui/rediseno/index.ts');
const html = element => renderToStaticMarkup(element);
const item = (kind, id, title, classroomId = 'a1') => ({
  id, kind, title, classroomId, classroomName: 'Matemática', division: '3.° A',
  target: kind === 'classroom' ? { kind: 'classroom', classroomId, section: 'plan' }
    : kind === 'topic' ? { kind: 'classroom', classroomId, section: 'plan', topicId: id }
      : kind === 'material' ? { kind: 'material', classroomId, materialId: id } : { kind: 'activity', classroomId, activityId: id },
});
const destinos = [{ href: '/inicio', label: 'Inicio' }, { href: '/agenda', label: 'Agenda' }, { href: '/profile', label: 'Mi perfil' }];
const sel = predicate => tree => descendants(tree, predicate);
const input = sel(node => node.type === 'input');
const opciones = sel(node => node.props?.role === 'option');
const texto = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(texto).join('')
  : node?.props ? (typeof node.type === 'function' ? texto(node.type(node.props)) : texto(node.props.children)) : '';

test('búsqueda: el botón abre la paleta, se nombra y anuncia su atajo', () => {
  const { BotonBuscar } = ui();
  const boton = html(h(BotonBuscar, { destinos, onNavigate() {} }));
  assert.match(boton, /^<button type="button" class="fmr-buscar" aria-label="Buscar en FoxMind" aria-haspopup="dialog" aria-keyshortcuts="Control\+K Meta\+K">/);
  assert.match(boton, /<span class="fmr-buscar-txt">Buscar<\/span><kbd aria-hidden="true">Ctrl K<\/kbd>/);
  assert.doesNotMatch(boton, /<dialog/, 'la paleta sólo se dibuja abierta');
});

test('búsqueda: Ctrl K y ⌘ K abren la paleta; otras teclas no', async () => {
  const { BotonBuscar } = ui();
  const listeners = new Map();
  const previo = globalThis.document;
  globalThis.document = { addEventListener: (tipo, fn) => listeners.set(tipo, fn), removeEventListener: tipo => listeners.delete(tipo) };
  try {
    const view = hookView(BotonBuscar, { destinos, onNavigate() {} });
    await view.flush();
    const tecla = (extra) => { let evitado = false; listeners.get('keydown')({ key: 'k', ctrlKey: false, metaKey: false, altKey: false, ...extra, preventDefault() { evitado = true; } }); return evitado; };
    assert.equal(tecla({}), false);
    await view.flush();
    assert.equal(descendants(view.tree, node => node.type?.name === 'PaletaBusqueda').length, 0);
    assert.equal(tecla({ key: 'K', metaKey: true }), true, 'el atajo no llega al navegador');
    await view.flush();
    assert.equal(descendants(view.tree, node => node.type?.name === 'PaletaBusqueda').length, 1);
    view.close();
    assert.equal(listeners.has('keydown'), false, 'el atajo se suelta al desmontar');
  } finally { globalThis.document = previo; }
});

test('búsqueda: agrupa por tipo en orden fijo, arma destinos admitidos y resalta sin importar tildes', () => {
  const { agruparResultados, resaltar } = ui();
  const grupos = agruparResultados([item('material', 'm1', 'Guía'), item('classroom', 'a1', 'Matemática'), item('topic', 't1', 'Fracciones'), item('activity', 'x1', 'Práctico 1')],
    [{ href: '/agenda', label: 'Agenda' }]);
  assert.deepEqual(grupos.map(grupo => grupo.grupo), ['Aulas', 'Temas', 'Actividades', 'Materiales', 'Ir a']);
  assert.deepEqual(grupos[0].opciones[0], { id: 'classroom:a1', titulo: 'Matemática', sub: 'Matemática · 3.° A', href: '/mis-aulas?aula=a1&destino=classroom&section=plan', icono: 'layers' });
  assert.equal(grupos[3].opciones[0].href, '/mis-aulas?aula=a1&destino=material&materialId=m1');
  assert.deepEqual(grupos[4].opciones[0], { id: 'ir:/agenda', titulo: 'Agenda', sub: '', href: '/agenda', icono: 'arrow-right' });
  assert.deepEqual(agruparResultados([], []), []);
  assert.deepEqual(resaltar('Matemática', 'MATEMATI'), ['', 'Matemáti', 'ca']);
  assert.deepEqual(resaltar('Práctico 1', 'actico'), ['Pr', 'áctico', ' 1']);
  assert.equal(resaltar('Guía', ''), null);
  assert.equal(resaltar('Guía', 'zeta'), null);
});

test('búsqueda: la paleta es un diálogo con un combobox que controla la lista', () => {
  const { PaletaBusqueda } = ui();
  const paleta = html(h(PaletaBusqueda, { search: async () => ({ items: [], nextCursor: null }), destinos, onNavigate() {}, onClose() {} }));
  assert.match(paleta, /^<dialog class="fmr-paleta" aria-label="Buscar en FoxMind">/);
  const campo = paleta.match(/<input[^>]*>/)[0];
  for (const atributo of ['type="text"', 'role="combobox"', 'aria-label="Buscar en FoxMind"', 'aria-autocomplete="list"', 'aria-expanded="true"', 'maxLength="120"', 'autoComplete="off"'])
    assert.ok(campo.includes(atributo), atributo);
  const lista = campo.match(/aria-controls="([^"]+)"/)[1];
  assert.match(paleta, new RegExp(`<div role="listbox" id="${lista}" aria-label="Resultados" aria-busy="true">`));
  assert.match(paleta, /<p class="fmr-paleta-estado" role="status">Buscando en tu espacio…<\/p>/, 'mientras carga lo dice');
  assert.match(paleta, /aria-label="Cerrar búsqueda"/);
});

test('búsqueda: espera antes de consultar, cancela la anterior, recorre con flechas y abre con Enter', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { PaletaBusqueda } = ui();
    const pedidos = [], navegado = [];
    let cerrada = 0;
    const search = async (q, cursor, signal) => { pedidos.push({ q, cursor, signal }); return { items: q ? [item('classroom', 'a1', 'Matemática'), item('topic', 't1', 'Matrices')] : [item('classroom', 'a1', 'Matemática')], nextCursor: null }; };
    const view = hookView(PaletaBusqueda, { search, destinos, onNavigate: href => navegado.push(href), onClose: () => cerrada++ });
    await view.flush(); mock.timers.tick(0); await view.flush();
    assert.deepEqual(pedidos.map(p => p.q), [''], 'sin texto consulta enseguida');
    assert.deepEqual(opciones(view.tree).map(o => texto(o.props.children)), ['MatemáticaMatemática · 3.° A'], 'sin texto no muestra destinos de navegación');
    input(view.tree)[0].props.onChange({ target: { value: 'mat' } });
    await view.flush();
    mock.timers.tick(179); await view.flush();
    assert.equal(pedidos.length, 1, 'todavía no consulta');
    input(view.tree)[0].props.onChange({ target: { value: 'matr' } });
    await view.flush(); mock.timers.tick(180); await view.flush();
    assert.deepEqual(pedidos.map(p => p.q), ['', 'matr'], 'el texto intermedio no se consulta');
    const lista = opciones(view.tree);
    assert.equal(lista.length, 2);
    assert.equal(lista[0].props['aria-selected'], true);
    assert.equal(input(view.tree)[0].props['aria-activedescendant'], lista[0].props.id);
    const teclear = key => { let evitado = false; input(view.tree)[0].props.onKeyDown({ key, preventDefault() { evitado = true; } }); return evitado; };
    assert.equal(teclear('ArrowDown'), true); await view.flush();
    assert.equal(input(view.tree)[0].props['aria-activedescendant'], opciones(view.tree)[1].props.id);
    teclear('ArrowDown'); await view.flush();
    assert.equal(input(view.tree)[0].props['aria-activedescendant'], opciones(view.tree)[1].props.id, 'la flecha no da la vuelta');
    teclear('ArrowUp'); teclear('ArrowDown'); await view.flush();
    assert.equal(teclear('Enter'), true);
    assert.deepEqual(navegado, ['/mis-aulas?aula=a1&destino=classroom&section=plan&topicId=t1']);
    assert.equal(cerrada, 1);
    view.close();
    assert.equal(pedidos.at(-1).signal.aborted, true, 'al cerrar se cancela lo pendiente');
  } finally { mock.timers.reset(); }
});

test('búsqueda: con texto suma los destinos de navegación que coinciden', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { PaletaBusqueda } = ui();
    const view = hookView(PaletaBusqueda, { search: async () => ({ items: [], nextCursor: null }), destinos, onNavigate() {}, onClose() {} });
    await view.flush(); mock.timers.tick(0); await view.flush();
    input(view.tree)[0].props.onChange({ target: { value: 'perfil' } });
    await view.flush(); mock.timers.tick(180); await view.flush();
    assert.deepEqual(opciones(view.tree).map(o => texto(o.props.children)), ['Mi perfil']);
    view.close();
  } finally { mock.timers.reset(); }
});

test('búsqueda: «Ver más resultados» trae la página siguiente sin repetir; un error ofrece reintentar; sin nada lo explica', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { PaletaBusqueda } = ui();
    let falla = true;
    const search = async (q, cursor) => {
      if (q === 'x' && falla) throw new Error('caída');
      if (q === 'nada') return { items: [], nextCursor: null };
      return cursor ? { items: [item('classroom', 'a1', 'Matemática'), item('material', 'm2', 'Apunte')], nextCursor: null } : { items: [item('classroom', 'a1', 'Matemática')], nextCursor: 'abc.def' };
    };
    const view = hookView(PaletaBusqueda, { search, destinos, onNavigate() {}, onClose() {} });
    await view.flush(); mock.timers.tick(0); await view.flush();
    const mas = descendants(view.tree, node => texto(node.props?.children) === 'Ver más resultados' && node.props?.onClick);
    assert.equal(mas.length, 1);
    await mas[0].props.onClick(); await view.flush();
    assert.deepEqual(opciones(view.tree).map(o => o.key), ['classroom:a1', 'material:m2']);
    assert.equal(descendants(view.tree, node => texto(node.props?.children) === 'Ver más resultados').length, 0, 'sin más páginas no ofrece más');

    input(view.tree)[0].props.onChange({ target: { value: 'x' } });
    await view.flush(); mock.timers.tick(180); await view.flush();
    const error = html(h('div', null, view.tree));
    assert.match(error, /role="alert"[\s\S]*No pudimos completar la búsqueda/);
    falla = false;
    descendants(view.tree, node => node.type?.name === 'EstadoError')[0].props.onReintentar();
    await view.flush(); mock.timers.tick(180); await view.flush();
    assert.equal(opciones(view.tree).length, 1, 'reintentar vuelve a consultar');

    input(view.tree)[0].props.onChange({ target: { value: 'nada' } });
    await view.flush(); mock.timers.tick(180); await view.flush();
    assert.match(html(h('div', null, view.tree)), /<h3>No encontramos «nada»<\/h3><p>Probá con otra palabra o con menos letras\. Buscamos en tus aulas, temas, actividades y materiales\.<\/p>/);
    view.close();
  } finally { mock.timers.reset(); }
});

test('búsqueda: la hoja del armazón está en la cascada y la paleta entra en pantallas angostas', () => {
  const sheet = appStylesheets().map(file => file.replaceAll('\\', '/')).find(file => file.endsWith('/shared-ui/rediseno/armazon.css'));
  assert.ok(sheet, 'armazon.css se importa desde product.css');
  const css = readFileSync(sheet, 'utf8');
  assert.match(css, /\.fmr \.fmr-paleta \{[^}]*width: min\(640px, calc\(100vw - 24px\)\)/);
  assert.match(css, /\.fmr \.fmr-paleta-op\[aria-selected="true"\]/, 'la opción activa se ve');
  assert.match(css, /\.fmr \.fmr-paleta-op small \{[^}]*text-overflow: ellipsis/, 'el lugar del resultado no desborda');
});
