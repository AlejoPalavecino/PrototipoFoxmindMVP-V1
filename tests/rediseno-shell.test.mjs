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

// TASK-002: saldo de IA en porcentaje usado, sin montos.
const saldo = (consumido, reservado = 0, extra = {}) => ({
  subjectId: 'u1', limitMicrousd: 3_000_000, consumedMicrousd: consumido, reservedMicrousd: reservado,
  remainingMicrousd: Math.max(0, 3_000_000 - consumido - reservado), periodStart: '2026-12-01T03:00:00.000Z', renewsAt: '2027-01-01T03:00:00.000Z',
  tools: [{ capability: 'foxy_chat', consumedMicrousd: consumido, reservedMicrousd: reservado }, { capability: 'study_quiz', consumedMicrousd: 0, reservedMicrousd: 0 }], ...extra,
});
const memoria = () => { const datos = new Map(); return { datos, getItem: k => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) }; };
const nombres = capacidad => ({ foxy_chat: 'Chat de Foxy' })[capacidad] ?? capacidad;

test('saldo: porcentaje usado con lo reservado, nivel y frase; el 100 % es sólo sin saldo', () => {
  const { porcentajeUsado, nivelSaldo, fraseSaldo } = ui();
  assert.equal(porcentajeUsado(saldo(500_000, 100_000)), 20);
  assert.equal(porcentajeUsado(saldo(2_400_000)), 80);
  assert.equal(porcentajeUsado(saldo(2_999_000)), 99, 'con algo de saldo no se muestra 100 %');
  assert.equal(porcentajeUsado(saldo(3_000_000)), 100);
  assert.deepEqual([20, 80, 99, 100].map(nivelSaldo), ['', 'alta', 'alta', 'tope']);
  assert.equal(fraseSaldo(20), 'Te queda el 80 % para este mes.');
  assert.equal(fraseSaldo(85), 'Te queda el 15 %. Conviene guardarlo para lo más importante.');
  assert.equal(fraseSaldo(100), 'No te queda saldo este mes. Las funciones con IA vuelven cuando se renueve.');
});

test('saldo: el uso por herramienta va en porcentaje del mes, de mayor a menor, sin las que no se usaron', () => {
  const { usoPorHerramienta } = ui();
  const s = saldo(600_000, 0, { tools: [{ capability: 'grading', consumedMicrousd: 10_000, reservedMicrousd: 0 }, { capability: 'study_quiz', consumedMicrousd: 0, reservedMicrousd: 0 }, { capability: 'foxy_chat', consumedMicrousd: 450_000, reservedMicrousd: 150_000 }] });
  assert.deepEqual(usoPorHerramienta(s, nombres), [{ id: 'foxy_chat', nombre: 'Chat de Foxy', texto: '20 %', ancho: 98 }, { id: 'grading', nombre: 'grading', texto: 'menos de 1 %', ancho: 2 }]);
});

test('saldo: avisa una vez por mes y por cuenta al 80 % y otra al 100 %; sin memoria no insiste', () => {
  const { tomarAviso } = ui();
  const m = memoria();
  assert.equal(tomarAviso(saldo(2_300_000), m), null);
  assert.equal(tomarAviso(saldo(2_400_000), m), 80);
  assert.equal(tomarAviso(saldo(2_700_000), m), null, 'el 80 % ya se avisó este mes');
  assert.equal(tomarAviso(saldo(3_000_000), m), 100);
  assert.equal(tomarAviso(saldo(3_000_000), m), null);
  assert.equal(tomarAviso(saldo(2_500_000, 0, { periodStart: '2027-01-01T03:00:00.000Z' }), m), 80, 'el mes nuevo vuelve a avisar');
  assert.equal(tomarAviso(saldo(2_500_000, 0, { subjectId: 'u2' }), m), 80, 'otra cuenta en el mismo navegador tiene su aviso');
  assert.equal(tomarAviso(saldo(2_500_000), { getItem() { throw new Error('bloqueado'); }, setItem() {} }), null);
});

test('saldo: el botón dice el porcentaje usado y su estado con texto', () => {
  const { SaldoIA } = ui();
  const boton = estado => html(h(SaldoIA, { estado, nombreHerramienta: nombres, avisar() {}, memoria: memoria() }));
  assert.match(boton({ snapshot: saldo(2_400_000), connected: true }), /^<button type="button" class="fmr-saldo fmr-saldo-alta" aria-haspopup="dialog" aria-label="Saldo de IA: 80 % usado"><span class="fmr-saldo-fila"><span>Saldo de IA<\/span><span class="fmr-saldo-num">80 % usado<\/span><\/span><span class="fmr-saldo-barra" aria-hidden="true"><i style="width:80%"><\/i><\/span><\/button>$/);
  assert.match(boton({ snapshot: saldo(600_000), connected: false }), /class="fmr-saldo" aria-haspopup="dialog" aria-label="Saldo de IA: 20 % usado\. Actualizando saldo"/);
  assert.match(boton({ snapshot: null, connected: false }), /aria-label="Saldo de IA: actualizando"[\s\S]*<span class="fmr-saldo-num">…<\/span>/);
  assert.match(boton({ snapshot: null, connected: false, unavailable: true }), /aria-label="Saldo de IA: no disponible"[\s\S]*<span class="fmr-saldo-num">No disponible<\/span>/);
  assert.doesNotMatch(boton({ snapshot: saldo(2_400_000), connected: true }), /USD|\$/);
});

test('saldo: al 80 % avisa con «Ver detalle»; el panel explica el saldo sin montos', async () => {
  const { SaldoIA } = ui();
  const avisos = [];
  const view = hookView(SaldoIA, { estado: { snapshot: saldo(1_960_000, 500_000), connected: true }, nombreHerramienta: nombres, avisar: aviso => avisos.push(aviso), memoria: memoria() });
  await view.flush();
  assert.equal(avisos.length, 1);
  assert.deepEqual({ ...avisos[0], accion: avisos[0].accion.label }, { tipo: 'info', titulo: 'Ya usaste el 82 % de tu saldo de IA', texto: 'Se renueva el 1 de enero.', accion: 'Ver detalle' });
  avisos[0].accion.fn(); await view.flush();
  const panel = descendants(view.tree, node => node.type?.name === 'Panel');
  assert.equal(panel.length, 1);
  assert.equal(panel[0].props.titulo, 'Tu saldo de IA');
  assert.equal(panel[0].props.sub, 'Se renueva el 1 de enero, a medianoche de Buenos Aires.');
  const cuerpo = html(h('div', null, panel[0].props.children));
  assert.match(cuerpo, /<b>82 %<\/b><span>usado este mes<\/span>/);
  assert.match(cuerpo, /role="progressbar" aria-label="Saldo de IA usado" aria-valuemin="0" aria-valuemax="100" aria-valuenow="82"/);
  assert.match(cuerpo, /Te queda el 18 %\. Conviene guardarlo para lo más importante\./);
  assert.match(cuerpo, /Incluye 16 % reservado para pedidos en curso\./);
  assert.match(cuerpo, /<h3>En qué lo usaste<\/h3>[\s\S]*<strong>Chat de Foxy<\/strong>[\s\S]*<b>82 %<\/b>/);
  assert.match(cuerpo, /<h3>Qué pasa si llegás al 100 %<\/h3>/);
  assert.doesNotMatch(cuerpo, /USD|\$|No hay tope por día/);
  panel[0].props.onClose(); await view.flush();
  assert.equal(descendants(view.tree, node => node.type?.name === 'Panel').length, 0);
  view.close();
});

test('saldo: al 100 % abre una ventana que lleva al detalle; sin uso lo dice', async () => {
  const { SaldoIA } = ui();
  const avisos = [];
  const view = hookView(SaldoIA, { estado: { snapshot: saldo(3_000_000), connected: true }, nombreHerramienta: nombres, avisar: aviso => avisos.push(aviso), memoria: memoria() });
  await view.flush();
  assert.equal(avisos.length, 0, 'al 100 % no se suma el aviso del 80 %');
  const ventana = descendants(view.tree, node => node.type?.name === 'Dialogo');
  assert.equal(ventana[0].props.titulo, 'Usaste todo tu saldo de IA de este mes');
  assert.match(html(h('div', null, ventana[0].props.children)), /Las funciones con IA vuelven el 1 de enero\. Mientras tanto podés seguir con tus aulas, materiales y actividades\./);
  descendants(ventana[0].props.pie, node => texto(node.props?.children) === 'Ver en qué lo usé')[0].props.onClick(); await view.flush();
  assert.equal(descendants(view.tree, node => node.type?.name === 'Dialogo').length, 0);
  assert.equal(descendants(view.tree, node => node.type?.name === 'Panel').length, 1);
  view.close();
  const vacio = hookView(SaldoIA, { estado: { snapshot: saldo(0), connected: true }, nombreHerramienta: nombres, avisar() {}, memoria: memoria() });
  await vacio.flush();
  descendants(vacio.tree, node => node.type === 'button')[0].props.onClick(); await vacio.flush();
  assert.match(html(h('div', null, descendants(vacio.tree, node => node.type?.name === 'Panel')[0].props.children)), /Todavía no usaste IA este mes\./);
  vacio.close();
});

test('saldo: la hoja define el botón del menú y sus niveles', () => {
  const css = readFileSync('apps/shared-ui/rediseno/armazon.css', 'utf8');
  for (const regla of ['.fmr .fmr-saldo {', '.fmr .fmr-saldo-alta .fmr-saldo-barra i', '.fmr .fmr-saldo-tope .fmr-saldo-barra i', '.fmr .fmr-saldo-uso']) assert.ok(css.includes(regla), regla);
});
