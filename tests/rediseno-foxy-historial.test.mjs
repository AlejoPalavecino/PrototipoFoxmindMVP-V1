import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 9, parte 9b.1 (TASK-003): el Historial de Foxy usa el panel del chat común, con renombrar y borrar (FX-10).

const capability = { textGeneration: { enabled: true }, imageGeneration: { enabled: false }, diagramGeneration: { enabled: false } };
const conv = title => ({ id: randomUUID(), title, context: { kind: 'GENERAL' }, revision: '3' });

function controller({ fail } = {}) {
  const a = conv('Luz'), b = conv('Sonido'), removed = [];
  const client = {
    capabilities: async () => capability,
    listConversations: async () => ({ items: [a, b], next: null }),
    listTurns: async () => ({ items: [], nextAfterSequence: null }),
    removeConversation: async (id, input) => {
      removed.push([id, input]);
      if (fail) throw Object.assign(new Error('fail'), { code: fail });
      return { removed: true };
    },
  };
  const api = loadTsModule('apps/web/src/features/foxy/conversations/foxy-chat-controller.ts');
  const c = api.createFoxyChatController({ client, onChange() {}, setTimeout: () => ({}), clearTimeout() {}, uuid: randomUUID });
  return { c, a, b, removed };
}

test('borrar la conversación abierta deja el chat vacío y la saca del Historial, con su revisión y confirmación', async () => {
  const { c, a, b, removed } = controller();
  await c.init();
  await c.select(a.id);
  assert.equal(await c.remove(a), true);
  assert.deepEqual(removed, [[a.id, { revision: '3', confirm: true }]]);
  const state = c.getState();
  assert.equal(state.current, null);
  assert.deepEqual(state.conversations.map(item => item.id), [b.id]);
  assert.equal(state.busy, false);
  c.dispose();
});

test('borrar otra conversación conserva la abierta; un conflicto avisa sin sacarla', async () => {
  const ok = controller();
  await ok.c.init();
  await ok.c.select(ok.a.id);
  assert.equal(await ok.c.remove(ok.b), true);
  assert.equal(ok.c.getState().current.id, ok.a.id);
  assert.deepEqual(ok.c.getState().conversations.map(item => item.id), [ok.a.id]);
  ok.c.dispose();

  const conflict = controller({ fail: 'CONFLICT' });
  await conflict.c.init();
  assert.equal(await conflict.c.remove(conflict.b), false);
  assert.match(conflict.c.getState().error, /cambió en otra sesión/);
  assert.equal(conflict.c.getState().conversations.length, 2);
  conflict.c.dispose();

  const other = controller({ fail: 'UNAVAILABLE' });
  await other.c.init();
  assert.equal(await other.c.remove(other.b), false);
  assert.equal(other.c.getState().error, 'No pudimos borrar la conversación. Volvé a intentar.');
  other.c.dispose();
});

test('el Historial abre la confirmación de borrar, que recuerda lo que sigue en el aula', async () => {
  const { FoxyWorkspace } = componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', {});
  const current = conv('Mi clase'), calls = [];
  const state = { current, conversations: [current], nextConversationCursor: null, turns: [], activeTurn: null, nextAfterSequence: null, pending: null, busy: false, error: null, capabilities: capability };
  const view = hookView(FoxyWorkspace, {
    state, classrooms: [],
    controller: { remove: async item => { calls.push(['remove', item.id]); return true; } },
    onRefreshCatalog: () => calls.push(['refresh']),
  });
  try {
    await view.flush();
    descendants(view.tree, n => n.type?.name === 'BarraChat')[0].props.onHistorial(); await view.flush();
    descendants(view.tree, n => n.type?.name === 'FoxyHistorial')[0].props.onRemove(current); await view.flush();
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyHistorial').length, 0, 'el Historial se cierra detrás del diálogo');
    const dialogo = descendants(view.tree, n => n.type?.name === 'FoxyBorrarConversacion')[0];
    const html = renderToStaticMarkup(React.createElement(dialogo.type, dialogo.props));
    assert.match(html, /¿Borrar «Mi clase»\?/);
    assert.match(html, /no lo saca de la Biblioteca ni de Actividades/);
    assert.match(html, /en preparación para un aula no se termina/);
    assert.equal(await dialogo.props.onConfirm(), true);
    assert.deepEqual(calls, [['remove', current.id], ['refresh']]);
    dialogo.props.onClose(); await view.flush();
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyBorrarConversacion').length, 0);
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyHistorial').length, 1, 'al cerrar vuelve al Historial');
  } finally { view.close(); }
});

test('el panel del Historial ofrece «Más acciones» por conversación y «Volver a preparar» por creación', () => {
  const { PanelHistorial } = componentWithPorts('apps/shared-ui/rediseno/chat-resultado.tsx', {});
  const html = renderToStaticMarkup(React.createElement(PanelHistorial, {
    sub: 'x', onAbrirConversacion() {}, onAbrirCreacion() {}, onClose() {}, onRepetir() {},
    conversaciones: [{ id: 'c', titulo: 'Luz', contexto: 'General', contextoId: 'GENERAL', fecha: '' }],
    creaciones: [{ id: 'k', titulo: 'Apunte', tipo: 'Apunte', tipoId: 'NOTE', contexto: 'General', contextoId: 'GENERAL', estado: 'Privada', estadoId: 'PRIVATE', aulas: [], fecha: '' }],
    accionesConversacion: () => [{ id: 'r', label: 'Renombrar', onSelect() {} }],
    mas: { conversaciones: { onMas() {}, cargando: false } },
    pie: React.createElement('p', null, 'Privado'),
  }));
  assert.match(html, /aria-label="Más acciones de «Luz»"/);
  assert.match(html, /aria-label="Volver a preparar «Apunte»"/);
  assert.match(html, /Más conversaciones/);
  assert.doesNotMatch(html, /Más creaciones/);
  assert.match(html, /Privado/);
  assert.match(html, /maxLength="120"|maxlength="120"/);
  const css = readFileSync('apps/shared-ui/rediseno/chat.css', 'utf8');
  assert.match(css, /\.fmr \.fmr-hist-fila \{[^}]*display: ?flex/);
});

test('los paneles anteriores del Historial se retiraron', () => {
  const panel = readFileSync('apps/web/src/features/foxy/collections/foxy-collection-panel.tsx', 'utf8');
  assert.doesNotMatch(panel, /FoxyConversationPanel|FoxyCollectionPanel/);
  const workspace = readFileSync('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', 'utf8');
  assert.match(workspace, /<FoxyHistorial/);
  assert.doesNotMatch(workspace, /<Panel\b/);
});

// Parte 9b.2: el panel «Fuentes de Foxy».

test('«Fuentes de Foxy» sube un archivo con un id nuevo, avisa un rechazo y muestra la falla de la subida', async () => {
  const { FoxyFuentes } = componentWithPorts('apps/web/src/features/foxy/context/foxy-fuentes.tsx', {});
  const subidas = [];
  let falla = null;
  const view = hookView(FoxyFuentes, {
    attachments: [], onContext() {}, onFull() {}, onTopic() {}, onSource() {}, onLoad() {}, onRemove() {}, onClose() {},
    onUpload: async (id, file) => { subidas.push([id, file.name]); if (falla) throw new Error(falla); },
  });
  try {
    await view.flush();
    const zona = () => descendants(view.tree, n => n.type?.name === 'ZonaSubida')[0];
    assert.equal(zona().props.accept, '.pdf,.doc,.docx,.ppt,.pptx');
    assert.equal(zona().props.maxBytes, 20_000_000);
    zona().props.onArchivos([{ name: 'Guía.pdf' }]); await view.flush();
    assert.equal(subidas.length, 1);
    assert.match(subidas[0][0], /^[0-9a-f-]{36}$/);
    zona().props.onRechazo([{ motivo: 'tipo' }]); await view.flush();
    assert.match(renderToStaticMarkup(view.tree), /Elegí un PDF, Word o PowerPoint de hasta 20 MB/);
    falla = 'El archivo no pasó la revisión.';
    zona().props.onArchivos([{ name: 'Otro.pdf' }]); await view.flush();
    assert.notEqual(subidas[1][0], subidas[0][0]);
    assert.match(renderToStaticMarkup(view.tree), /El archivo no pasó la revisión/);
  } finally { view.close(); }
});

test('«Fuentes» del redactor abre el panel nuevo y se retiran la biblioteca y el diálogo de alcance anteriores', () => {
  const workspace = readFileSync('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', 'utf8');
  assert.match(workspace, /<FoxyFuentes/);
  assert.doesNotMatch(workspace, /FoxyLibraryPanel|FoxyScopeDialog|Biblioteca de contexto/);
  assert.throws(() => readFileSync('apps/web/src/features/foxy/context/foxy-library-panel.tsx'));
  assert.throws(() => readFileSync('apps/web/src/features/foxy/context/foxy-scope-dialog.tsx'));
  const css = readFileSync('apps/web/src/features/foxy/styles/rediseno/foxy.css', 'utf8');
  assert.match(css, /\.fmr \.fmr-foxy-f-fuente \{[^}]*min-height: 44px/);
  assert.throws(() => readFileSync('apps/shared-ui/rediseno/heredado-foxy.css'), 'la hoja heredada se retiró');
});

test('el Historial pone un encabezado por día y no repite la fecha en cada fila', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { loadTsModule } = await import('./helpers/load-ts-module.mjs');
  const { PanelHistorial } = loadTsModule('apps/shared-ui/rediseno/index.ts');
  const charla = (id, dia) => ({ id, titulo: `Charla ${id}`, contexto: 'Física', contextoId: 'f', fecha: '12 dic', ...(dia ? { dia } : {}) });
  const vista = renderToStaticMarkup(createElement(PanelHistorial, { conversaciones: [charla('a', 'Hoy'), charla('b', 'Hoy'), charla('c', 'Ayer'), charla('d')], creaciones: [], onClose() {}, onAbrirConversacion() {}, onAbrirCreacion() {} }));
  assert.deepEqual([...vista.matchAll(/fmr-hist-dia">([^<]+)/g)].map(match => match[1]), ['Hoy', 'Ayer']);
  assert.equal(vista.match(/12 dic/g).length, 1, 'sólo la que no tiene día muestra su fecha');
});

test('una conversación sin nombre se reconoce por lo que se creó en ella', () => {
  const { conversacionHistorial } = loadTsModule('apps/web/src/features/foxy/collections/foxy-historial.tsx');
  assert.equal(conversacionHistorial(conv('Nueva conversación'), [], undefined, 'Plan de luz').titulo, 'Plan de luz');
  assert.equal(conversacionHistorial(conv('Mi chat'), [], undefined, 'Plan de luz').titulo, 'Mi chat');
});

test('una herramienta le pone nombre a la conversación vacía antes de enviar; si no puede, no envía', async () => {
  const { FoxyWorkspace } = componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', {});
  const current = conv('Nueva conversación'), pasos = [];
  let puede = false;
  const state = { capabilities: capability, conversations: [current], current, turns: [], activeTurn: null, nextAfterSequence: null, pending: null, error: null, busy: false };
  const view = hookView(FoxyWorkspace, { state, classrooms: [], controller: {
    rename: async titulo => { pasos.push(['nombre', titulo]); return puede; }, send: async proposito => { pasos.push(['envío', proposito]); return 'accepted'; } } });
  try {
    await view.flush();
    descendants(view.tree, n => n.type?.name === 'FoxyMenu')[0].props.onHerramienta('PLAN'); await view.flush();
    const preparar = () => descendants(view.tree, n => n.type?.name === 'FoxyHerramienta')[0].props.onPreparar('Plan de clase: 40 minutos.\nTemas: Luz.', []);
    assert.equal(await preparar(), false);
    assert.deepEqual(pasos, [['nombre', 'Luz']]);
    puede = true;
    assert.equal(await preparar(), true);
    assert.deepEqual(pasos.slice(1), [['nombre', 'Luz'], ['envío', 'LESSON_PLAN']]);
  } finally { view.close(); }
});
