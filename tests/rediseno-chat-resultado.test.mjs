import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Chat común del rediseño, parte 8c (TASK-003 de odd/tasks/rediseno-chat.md): tarjeta de resultado, fuentes, acciones e Historial.
const ui = () => loadTsModule('apps/shared-ui/rediseno/index.ts');
const html = element => renderToStaticMarkup(element);
const nada = () => {};
const conversaciones = [
  { id: 'c1', titulo: 'Ecuaciones con paréntesis', contexto: 'Matemática · 3.° A', contextoId: 'a1', fecha: '9 dic', actual: true },
  { id: 'c2', titulo: 'Ideas para la feria', contexto: 'General', contextoId: 'general', fecha: '2 dic' },
];
const creaciones = [
  { id: 'r1', titulo: 'Plan de clase · Despeje', tipo: 'Plan de clase', tipoId: 'plan', contexto: 'Matemática · 3.° A', contextoId: 'a1', estado: 'Guardado', estadoId: 'saved', aulas: [{ id: 'a1', nombre: '3.° A' }], fecha: '1 dic' },
  { id: 'r2', titulo: 'Quiz de fracciones', tipo: 'Quiz', tipoId: 'quiz', contexto: 'General', contextoId: 'general', estado: 'Privado', estadoId: 'private', aulas: [{ id: 'a2', nombre: '3.° B' }], fecha: '28 nov' },
  { id: 'r3', titulo: 'Apunte de ecuaciones', tipo: 'Apunte', tipoId: 'note', contexto: 'General', contextoId: 'general', estado: 'Privado', estadoId: 'private', aulas: [], fecha: '20 nov' },
];

test('historial: busca sin tildes en el título y, en creaciones, también en el tipo', () => {
  const { filtrarHistorial, sinFiltros } = ui();
  const ids = vista => [vista.conversaciones.map(item => item.id), vista.creaciones.map(item => item.id)];
  assert.deepEqual(ids(filtrarHistorial(conversaciones, creaciones, sinFiltros)), [['c1', 'c2'], ['r1', 'r2', 'r3']]);
  assert.deepEqual(ids(filtrarHistorial(conversaciones, creaciones, { ...sinFiltros, texto: 'ECUACIONES' })), [['c1'], ['r3']]);
  assert.deepEqual(ids(filtrarHistorial(conversaciones, creaciones, { ...sinFiltros, texto: 'parentesis' })), [['c1'], []]);
  assert.deepEqual(ids(filtrarHistorial(conversaciones, creaciones, { ...sinFiltros, texto: 'quiz' })), [[], ['r2']]);
});

test('historial: el filtro por aula incluye lo compartido ahí desde otra conversación; tipo y estado sólo filtran creaciones', () => {
  const { filtrarHistorial, sinFiltros } = ui();
  const ids = vista => [vista.conversaciones.map(item => item.id), vista.creaciones.map(item => item.id)];
  assert.deepEqual(ids(filtrarHistorial(conversaciones, creaciones, { ...sinFiltros, contexto: 'a1' })), [['c1'], ['r1']]);
  assert.deepEqual(ids(filtrarHistorial(conversaciones, creaciones, { ...sinFiltros, contexto: 'a2' })), [[], ['r2']], 'el quiz se compartió en 3.° B desde el contexto general');
  assert.deepEqual(ids(filtrarHistorial(conversaciones, creaciones, { ...sinFiltros, tipo: 'quiz' })), [['c1', 'c2'], ['r2']]);
  assert.deepEqual(ids(filtrarHistorial(conversaciones, creaciones, { ...sinFiltros, estado: 'private', texto: 'apunte' })), [[], ['r3']]);
});

test('historial: el panel tiene búsqueda, filtros con opciones y las dos secciones', () => {
  const { PanelHistorial } = ui();
  const vista = html(h(PanelHistorial, {
    sub: 'Tus conversaciones y lo que creaste con Foxy.', conversaciones, creaciones,
    contextos: [{ value: 'general', label: 'General' }, { value: 'a1', label: '3.° A' }], tipos: [{ value: 'quiz', label: 'Quiz' }], estados: [],
    onAbrirConversacion: nada, onAbrirCreacion: nada, onClose: nada,
  }));
  assert.match(vista, /<dialog class="fmr-panel"/);
  assert.match(vista, /<h2[^>]*>Historial<\/h2>/);
  assert.match(vista, /<label for="[^"]+">Buscar<\/label><input[^>]*type="search"/);
  assert.match(vista, /<span class="fmr-hist-rotulo" aria-hidden="true">Contexto<\/span><div class="fmr-sel"><button[^>]*role="combobox"[^>]*aria-label="Contexto"/);
  assert.match(vista, /role="combobox"[^>]*aria-label="Tipo"/);
  assert.doesNotMatch(vista, /Estado/, 'un filtro sin opciones no se muestra');
  assert.match(vista, /Conversaciones <span class="fmr-hist-n">2<\/span>/);
  assert.match(vista, /Creaciones <span class="fmr-hist-n">3<\/span>/);
  assert.match(vista, /aria-current="true"[^>]*>.*?Ecuaciones con paréntesis/, 'la conversación abierta se marca');
  assert.match(vista, /<small>Plan de clase, Guardado, Matemática · 3.° A, 1 dic<\/small><small>En 3.° A<\/small>/);
  assert.match(vista, /role="status">2 conversaciones y 3 creaciones</);
});

test('historial: vacío, cargando y con error', () => {
  const { PanelHistorial } = ui();
  const base = { sub: 's', onAbrirConversacion: nada, onAbrirCreacion: nada, onClose: nada };
  const vacio = html(h(PanelHistorial, { ...base, conversaciones: [], creaciones: [] }));
  assert.match(vacio, /Todavía no hay conversaciones\./);
  assert.match(vacio, /Lo que prepares con las herramientas aparece acá\./);
  assert.match(html(h(PanelHistorial, { ...base, conversaciones: [], creaciones: [], cargando: true })), /Cargando el historial/);
  const error = html(h(PanelHistorial, { ...base, conversaciones: [], creaciones: [], error: 'Probá de nuevo.', onReintentar: nada }));
  assert.match(error, /No pudimos cargar el historial/);
  assert.doesNotMatch(error, /Conversaciones <span/);
});

test('resultado: la tarjeta tiene tipo, título, datos, «Ver en grande» y el pie', () => {
  const { TarjetaResultado, Boton } = ui();
  const vista = html(h(TarjetaResultado, { icono: 'file-text', tipo: 'Apunte', titulo: 'Ecuaciones', meta: ['5 secciones', '3 fuentes'], pie: h(Boton, { tamano: 'ch' }, 'Guardar en el aula') }, h('p', null, 'Cuerpo')));
  assert.match(vista, /^<article class="fmr-res" aria-labelledby="([^"]+)">/);
  assert.match(vista, /<span class="fmr-res-t">Apunte<\/span><h3 id="[^"]+" data-leer="">Ecuaciones<\/h3>/);
  assert.match(vista, /<p class="fmr-res-m"><span>5 secciones<\/span><span>3 fuentes<\/span><\/p>/);
  assert.match(vista, /aria-label="Ver en grande: Ecuaciones" aria-haspopup="dialog"/);
  assert.match(vista, /<div class="fmr-res-c" data-leer=""><p>Cuerpo<\/p><\/div><footer>.*Guardar en el aula/);
  assert.doesNotMatch(vista, /<dialog/, 'la vista grande se abre a pedido');
});

test('resultado: las fuentes se numeran sin la extensión y las acciones son Copiar y Otra versión', () => {
  const { FuentesChat, AccionesMensaje, nombreFuente } = ui();
  assert.equal(nombreFuente('02 - Fundamentos.pdf'), '02 - Fundamentos');
  assert.equal(nombreFuente('Esquema v1.2'), 'Esquema v1.2', 'un número no es una extensión');
  const fuentes = html(h(FuentesChat, { fuentes: [{ id: 'm1', nombre: 'Fundamentos.pdf', donde: 'Página 3', extracto: '«Una ecuación…»' }, { id: 'm2', nombre: 'Guía.docx', extracto: '«…»' }] }));
  assert.match(fuentes, /role="group" aria-label="Fuentes de la respuesta"/);
  assert.match(fuentes, /aria-label="Fuente 1: Fundamentos"/);
  assert.match(fuentes, /<b aria-hidden="true">2<\/b><span aria-hidden="true">Guía<\/span>/);
  assert.equal(html(h(FuentesChat, { fuentes: [] })), '', 'sin fuentes no se dibuja nada');
  const acciones = html(h(AccionesMensaje, { onCopiar: nada, onOtra: nada, otraDeshabilitada: true }));
  assert.match(acciones, /<\/svg>Copiar<\/button>/);
  assert.match(acciones, /disabled=""[^>]*>.*Otra versión<\/button>/);
  assert.match(acciones, /Usa saldo de IA/, '«Otra versión» avisa antes de gastar');
  assert.doesNotMatch(html(h(AccionesMensaje, { onCopiar: nada })), /Otra versión|Usa saldo/);
});

test('resultado: la hoja define la tarjeta, las fuentes y el Historial dentro de .fmr', () => {
  const css = readFileSync('apps/shared-ui/rediseno/chat.css', 'utf8');
  for (const regla of ['.fmr .fmr-res {', '.fmr .fmr-cita {', '.fmr .fmr-extracto {', '.fmr .fmr-hist-filtros {', '.fmr .fmr-renglon {']) assert.ok(css.includes(regla), regla);
  assert.match(css, /\.fmr \.fmr-res > header \.fmr-btn:focus-visible \{[^}]*--fmr-foco-color-oscuro/, 'el foco se ve sobre el encabezado oscuro');
});

test('historial a la vista: sin listas desplegables, separa conversaciones y creaciones y suma los tipos al elegir creaciones', async () => {
  const { hookView, descendants } = await import('./agenda-ui-helpers.test.mjs');
  const pedidos = [], view = hookView(ui().PanelHistorial, { aLaVista: true, sub: 's', conversaciones, creaciones, estados: [{ value: 'x', label: 'Privada' }],
    contextos: [{ value: 'general', label: 'General' }, { value: 'a1', label: '3.° A' }], tipos: [{ value: 'quiz', label: 'Quiz' }],
    filtros: { texto: '', contexto: '', tipo: 'quiz', estado: '' }, onFiltros: filtros => pedidos.push(filtros), onAbrirConversacion: nada, onAbrirCreacion: nada, onClose: nada });
  const secciones = () => descendants(view.tree, n => n.type === 'section').length;
  const elegir = async nombre => { descendants(view.tree, n => n.type === 'button' && n.props.children === nombre)[0].props.onClick(); await view.flush(); };
  const visibles = () => descendants(view.tree, n => n.type?.name === 'FiltroVisible').map(n => n.props.label);
  try {
    await view.flush();
    assert.equal(descendants(view.tree, n => ['Desplegable', 'Filtro'].includes(n.type?.name)).length, 0);
    assert.deepEqual([secciones(), visibles()], [1, ['De qué aula', 'Qué creaste']], 'un tipo elegido de antes se abre a la vista');
    await elegir('Todo');
    assert.deepEqual([secciones(), visibles()], [2, ['De qué aula']]);
    assert.deepEqual(pedidos, [{ texto: '', contexto: '', tipo: '', estado: '' }], 'el tipo no queda filtrando a escondidas');
  } finally { view.close(); }
});
