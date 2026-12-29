import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { randomUUID } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';
import { foxyQuizFormat, foxyQuizQuestionCount } from '../src/core/domain/foxy/foxy-quiz.ts';
import { readTeacherLessonTime } from '../apps/web/src/features/foxy/resources/teacher-planning-model.ts';

const conversation = { id: randomUUID(), title: 'Clase', context: { kind: 'GENERAL' }, revision: '0' };
const base = { capabilities: { textGeneration: { enabled: true }, imageGeneration: { enabled: false }, diagramGeneration: { enabled: false } },
  conversations: [conversation], nextConversationCursor: null, current: conversation, turns: [], activeTurn: null, nextAfterSequence: null,
  pending: null, error: null, busy: false, selection: { topicIds: [], sourceIds: [] }, curriculum: null };
const workspace = (state, props = {}) => {
  const { FoxyWorkspace } = componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', {});
  return hookView(FoxyWorkspace, { controller: { send: async () => 'accepted' }, state, classrooms: [], ...props });
};

test('an open creation fills the side panel while the chat and composer stay mounted', async () => {
  const panel = React.createElement('section', { 'aria-label': 'Plan abierto' }, 'La fotosíntesis');
  const view = workspace(base, { panel });
  try {
    await view.flush();
    const side = descendants(view.tree, node => node.props?.className === 'fmr-foxy-lado')[0];
    assert.equal(side.props['aria-label'], 'Creación abierta');
    assert.equal(side.props.children, panel);
    const chat = descendants(view.tree, node => node.type?.name === 'ChatCascara')[0];
    assert.ok(descendants(chat.props.redactor, node => node.type === 'textarea').length, 'the composer is still in the chat column');
    assert.equal(descendants(chat.props.children, node => node.props?.['aria-label'] === 'Plan abierto').length, 0, 'the creation is not duplicated inside the chat');
    assert.equal(descendants(view.tree, node => node.props?.className === 'fmr-foxy')[0].props['data-lado'], 'abierto');
  } finally { view.close(); }
});

test('the session hands every opened creation to the panel instead of a separate dialog', async () => {
  const subjectId = randomUUID(), rid = randomUUID(), cid = conversation.id;
  const snapshot = { subjectId, closed: false, chat: base, resource: { status: 'editing', resource: { id: rid, markdown: '## Plan' } }, preparation: {}, history: {}, confirmation: {},
    classrooms: [], classroomsError: null };
  const runtime = {}, actions = { chat: {}, resource: { open() {}, close: () => true }, preparation: {}, history: {}, confirmation: {} };
  const { FoxyWorkspaceSession } = componentWithPorts('apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx', {
    './foxy-workspace': { useFoxyWorkspace: () => ({ state: snapshot, runtime, initializing: false }) },
    '../../../features/foxy/index.ts': { ...componentWithPorts('apps/web/src/features/foxy/index.ts', {}),
      useFoxyWorkspaceActions: () => ({ actions, ui: { leave: null, openingResource: false } }), FoxyWorkspace: () => null,
      createFoxyChatController: () => ({ init: async () => {}, getState: () => base, dispose: () => {} }) },
    './FoxyResourceWorkspace': { FoxyResourceWorkspace: function MarkerResourcePanel() { return null; } },
    '../../../features/foxy/api.ts': { createWebFoxyClient: () => ({}) },
  });
  const view = hookView(FoxyWorkspaceSession, { subjectId, onIdentityRequired: () => {} });
  try {
    await view.flush();
    const chat = descendants(view.tree, node => 'panel' in (node.props ?? {}) && 'onClosePanel' in node.props)[0];
    assert.ok(chat, 'the workspace receives panel and onClosePanel');
    assert.equal(chat.props.panel.type.name, 'MarkerResourcePanel');
    assert.equal(chat.props.panel.props.panel, true, 'the resource renders in panel mode, not as a modal dialog');
    assert.equal(descendants(view.tree, node => node.type?.name === 'MarkerResourcePanel').length, 0, 'no second copy is mounted outside the panel');
    assert.equal(chat.props.onClosePanel(), true);
    assert.ok(cid);
  } finally { view.close(); }
});

function panelFixture(over = {}) {
  const closed = [];
  const saved = { id: 'resource', title: 'La fotosíntesis', markdown: over.markdown ?? '## Inicio · 8 minutos\nPregunta.\n\n## Desarrollo · 24 minutos\nTrabajo.\n\n## Cierre · 8 minutos\nTicket.', revision: '1' };
  const props = { panel: true, creationLabel: over.creationLabel ?? 'Planificar una clase', resource: { status: 'editing', resource: saved, draft: { title: saved.title, markdown: saved.markdown }, dirty: false, busy: false, pending: null, conflict: null, errorCode: null },
    preparation: { destination: null, metadata: { title: '', unitId: null, topicId: null }, canPrepare: false, busy: false, pending: null },
    history: { items: [], inspection: null, loading: false }, confirmation: { review: null, reviewed: false, busy: false, pending: null, canReview: false, canConfirm: false },
    onLlevar() {}, classrooms: [], ui: { leave: null, openingResource: false }, handoffRuntime: { activityHandoff: { reset() {} } }, handoffState: {},
    actions: { resource: { updateDraft() {}, close: () => { closed.push(true); return true; } }, preparation: {}, history: {}, confirmation: {} }, publicationFileUrl: () => '' };
  const { FoxyResourceWorkspace } = componentWithPorts('apps/web/src/application/workflows/foxy-workspace/FoxyResourceWorkspace.tsx', {});
  return { closed, view: hookView(FoxyResourceWorkspace, props) };
}

test('the creation panel names its type, saved state and close control and keeps Leer, Editar and the actions', async () => {
  const f = panelFixture();
  try {
    await f.view.flush();
    const html = renderToStaticMarkup(f.view.tree);
    assert.match(html, /fmr-foxy-rec-etiqueta[^>]*>Plan de clase</u);
    assert.match(html, /Privado · guardado/u);
    for (const label of ['Leer', 'Editar', 'Ver el PDF', 'Descargar Word', 'Biblioteca y versiones', 'Llevar al aula'])
      assert.match(html, new RegExp(`>${label}<`, 'u'), label);
    assert.doesNotMatch(html, /<dialog/u, 'a creation is no longer a modal dialog');
    assert.match(html, /<button[^>]*aria-label="Cerrar panel"/u);
    descendants(f.view.tree, node => node.type?.name === 'FoxyCreationPanelFrame')[0].props.onClose();
    assert.deepEqual(f.closed, [true]);
  } finally { f.view.close(); }
});

test('a lesson plan shows its phase minutes as a time bar and skips it when they are not parseable', async () => {
  const timed = panelFixture();
  const untimed = panelFixture({ markdown: '## Idea general\nSin minutos.' });
  try {
    await timed.view.flush(); await untimed.view.flush();
    const html = renderToStaticMarkup(timed.view.tree);
    assert.match(html, /Tiempo de la clase · 40 min/u);
    assert.match(html, /Inicio 8&#x27;|Inicio 8'/u);
    assert.match(html, /Desarrollo 24/u);
    assert.doesNotMatch(renderToStaticMarkup(untimed.view.tree), /Tiempo de la clase/u);
  } finally { timed.view.close(); untimed.view.close(); }
  assert.deepEqual(readTeacherLessonTime('## Inicio · 8 min\nA\n\n## Cierre (12 minutos)\nB')?.segments, [{ label: 'Inicio', minutes: 8 }, { label: 'Cierre', minutes: 12 }]);
  assert.equal(readTeacherLessonTime('## Inicio · 8 min\nSolo una fase'), undefined);
});

test('the same panel tags a rubric by what it contains', async () => {
  const rubric = panelFixture({ creationLabel: 'Pensar una rúbrica', markdown: '## Criterio\n- A: bien\n- B: mal' });
  try {
    await rubric.view.flush();
    assert.match(renderToStaticMarkup(rubric.view.tree), /fmr-foxy-rec-etiqueta[^>]*>Rúbrica</u);
  } finally { rubric.view.close(); }
});

const welcomeTools = view => descendants(view.tree, node => node.type?.name === 'FoxyBienvenida')[0];
const menuPick = (view, id) => descendants(view.tree, node => node.type?.name === 'FoxyMenu')[0].props.onHerramienta(id);
const abierta = view => descendants(view.tree, node => node.type?.name === 'FoxyHerramienta')[0];

test('the welcome groups the tools by intent and opens each one in its window, with the composer in place', async () => {
  const view = workspace({ ...base, capabilities: { ...base.capabilities, diagramGeneration: { enabled: true } } }, { onOpenVisual() {} });
  try {
    await view.flush();
    const welcome = welcomeTools(view);
    assert.deepEqual(welcome.props.grupos.map(group => [group.label, group.items.map(item => item.value)]),
      [['Preparar la clase', ['PLAN', 'MATERIALS', 'NOTE', 'ADAPT']], ['Practicar, evaluar y mostrar', ['ACTIVITY', 'QUIZ', 'RUBRIC', 'DIAGRAM']]]);
    assert.deepEqual(descendants(view.tree, node => node.type?.name === 'FoxyMenu')[0].props.grupos, welcome.props.grupos, 'the menu and the welcome offer the same tools in the same order');
    welcome.props.onHerramienta('PLAN'); await view.flush();
    assert.equal(abierta(view).props.id, 'PLAN');
    assert.equal(descendants(view.tree, node => node.type?.name === 'RedactorChat').length, 1, 'the window is a dialog: the composer stays');
    abierta(view).props.onClose(); await view.flush();
    assert.equal(abierta(view), undefined);
    welcomeTools(view).props.onHerramienta('QUIZ'); await view.flush();
    assert.equal(abierta(view).props.id, 'QUIZ');
  } finally { view.close(); }
});

test('the Herramientas menu opens the same window, with Quiz as its own tool', async () => {
  const view = workspace(base);
  try {
    await view.flush();
    for (const id of ['NOTE', 'QUIZ', 'ACTIVITY', 'MATERIALS', 'ADAPT']) {
      menuPick(view, id); await view.flush();
      assert.equal(abierta(view).props.id, id);
      abierta(view).props.onClose(); await view.flush();
    }
  } finally { view.close(); }
});

test('Esquema appears only with visuals and «Retomá» opens the latest creations', async () => {
  const opened = [];
  const creations = [1, 2, 3, 4].map(index => ({ id: `c${index}`, kind: 'NOTE', title: `Apunte ${index}`, createdAt: '2026-11-20T10:00:00Z' }));
  const view = workspace(base, { catalog: { creations: { items: creations, next: null, loading: false, error: null }, conversations: { items: [], next: null, loading: false, error: null } }, onOpenCreation: item => opened.push(item.id) });
  try {
    await view.flush();
    const welcome = welcomeTools(view);
    assert.deepEqual(welcome.props.grupos[1].items.map(item => item.value), ['ACTIVITY', 'QUIZ', 'RUBRIC', 'CHAT']);
    const recent = welcome.props.destacado;
    assert.deepEqual(recent.props.items.map(item => item.id), ['c1', 'c2', 'c3']);
    recent.props.onOpen(creations[1]);
    assert.deepEqual(opened, ['c2']);
    assert.match(renderToStaticMarkup(recent), /Retomá[\s\S]*Apunte 1/u);
  } finally { view.close(); }
});

test('the quiz window drives the quiz request with its format and question count', async () => {
  const { FoxyVentana } = componentWithPorts('apps/web/src/features/foxy/tools/foxy-ventana.tsx', {});
  const sent = [], closed = [], prior = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = () => 0;
  const view = hookView(FoxyVentana, { id: 'QUIZ', contexto: 'General', temas: [], onPreparar: async (...args) => { sent.push(args); return true; }, onClose() { closed.push(1); } });
  const press = async label => { descendants(view.tree, node => node.type?.name === 'Boton' && node.props.children === label)[0].props.onClick(); await view.flush(); };
  try {
    await view.flush();
    descendants(view.tree, node => node.type === 'input')[0].props.onChange({ target: { value: 'Fotosíntesis' } }); await view.flush();
    await press('Seguir'); await press('Seguir');
    const field = k => descendants(view.tree, node => node.type?.name === 'CampoFoxyControl' && node.props.campo.k === k)[0];
    assert.equal(field('preguntas').props.campo.ops.length, 5);
    field('preguntas').props.onCambio({ preguntas: 'TRUE_FALSE', cantidad: 4 }); await view.flush();
    await press('Crear el quiz');
    assert.equal(foxyQuizQuestionCount(sent[0][0]), 4);
    assert.equal(foxyQuizFormat(sent[0][0]), 'TRUE_FALSE');
    assert.match(sent[0][0], /^Temas: Fotosíntesis\.$/mu);
    assert.deepEqual(closed, [1]);
  } finally { globalThis.requestAnimationFrame = prior; view.close(); }
});

test('a generated creation waits through real stages only and never shows a percentage', () => {
  const { FoxyEspera } = componentWithPorts('apps/web/src/features/foxy/conversations/foxy-transcript.tsx', {});
  const stages = html => [...html.matchAll(/<li data-estado="(\w+)"[^>]*>.*?([^<>]+)<\/(?:span|li)>/gu)].map(match => [match[2], match[1]]);
  const queued = renderToStaticMarkup(React.createElement(FoxyEspera, { titulo: 'Tu solicitud está en cola', generando: true, enCola: true, onDetener() {} }));
  assert.deepEqual(stages(queued), [['Pedido recibido', 'hecha'], ['En cola', 'ahora']], 'la etapa que falta no se anticipa');
  const running = renderToStaticMarkup(React.createElement(FoxyEspera, { titulo: 'Dándole forma a la propuesta', generando: true, onDetener() {} }));
  assert.deepEqual(stages(running), [['Pedido recibido', 'hecha'], ['En cola', 'hecha'], ['Preparando la propuesta', 'ahora']]);
  assert.match(running, />Detener</u);
  assert.doesNotMatch(queued + running, /%|role="progressbar"/u);
});

test('a finished creation is a card in the thread whose «Editar y guardar» opens the panel (9f.1)', () => {
  const { renderFoxyTranscript } = componentWithPorts('apps/web/src/features/foxy/conversations/foxy-transcript.tsx', {});
  const turnId = randomUUID(), opened = [];
  const turn = { id: turnId, sequence: 1, state: 'READY', purpose: 'LESSON_PLAN', message: 'Planificá', createdAt: '2026-01-01T00:00:00.000Z',
    answer: { title: 'La fotosíntesis', markdown: '## Inicio', warnings: [], missingInformation: [] } };
  const tree = renderFoxyTranscript({ state: { ...base, turns: [turn] }, chatFollow: {}, controller: {}, enabled: true, onOpenResource: (...args) => opened.push(args) });
  const card = descendants(tree, node => node.type?.name === 'ResultadoFoxy')[0];
  assert.ok(card);
  assert.equal(card.props.titulo, 'La fotosíntesis');
  assert.match(renderToStaticMarkup(card), /Plan de clase[\s\S]*La fotosíntesis[\s\S]*Editar y guardar/u);
  assert.deepEqual(opened, []);
  card.props.onAbrir();
  assert.deepEqual(opened, [[conversation.id, turnId]]);
});
