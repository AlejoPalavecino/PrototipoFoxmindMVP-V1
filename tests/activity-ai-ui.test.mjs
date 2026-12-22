import { authoringFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';
const room = { id: '11111111-1111-4111-8111-111111111111', revision: '2', role: 'teacher', archived: false, name: 'Luz',
  subject: 'Arte', division: 'A', academicYear: 2026, teacher: 'Synthetic Teacher', timezone: 'UTC', coverKey: 'explore', plans: [],
  units: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Luz', topics: [
    { id: '33333333-3333-4333-8333-333333333333', name: 'Exposición' }, { id: '44444444-4444-4444-8444-444444444444', name: 'Contraste' }] }] };
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));

test('A5 only a teacher in an active classroom can choose manual or Foxy authoring', async () => {
  const { Activities } = loadTsModule('apps/web/src/application/workflows/activity-session/Activities.tsx');
  const calls = [], props = { api: { call: async (path, method) => {
    calls.push([path, method]);
    if (path.endsWith('/library')) return [];
    if (path.endsWith('/progress')) return { scope: 'classroom', students: [] };
    return { activities: [] };
  } }, room, reload: async () => {} };
  const html = render(Activities, props);
  assert.match(html, /Crear actividad/); assert.doesNotMatch(html, /Manualmente|Con ayuda de Foxy/);
  const view = hookView(Activities, props);
  try {
    await view.flush();
    button(view, 'Crear actividad').props.onClick();
    await view.flush();
    // 7a.3b: «Crear actividad» abre «Nueva actividad», que ofrece los dos caminos antes de cualquier editor.
    assert.equal(descendants(view.tree, node => node.type?.name === 'NuevaActividad').length, 0, 'el diálogo se expande como presentación');
    assert.equal(descendants(view.tree, node => node.type?.name === 'ActivityAuthoring' || node.type?.name === 'ActivityGeneration').length, 0);
    button(view, 'Crear con Foxy').props.onClick();
    await view.flush();
    const generation = descendants(view.tree, node => node.type?.name === 'ActivityGeneration')[0];
    assert.ok(generation, 'Crear con Foxy abre la propuesta de Foxy');
    const wizard = hookView(generation.type, generation.props);
    try {
      await wizard.flush();
      assert.ok(calls.some(([path, method]) => path.endsWith('/activity-generations/sources') && method === 'GET'));
      assert.ok(calls.every(([, method]) => method === 'GET'), 'Opening and choosing Foxy never starts generation');
    } finally { wizard.close(); }
    generation.props.onClose();
    await view.flush();
    button(view, 'Crear actividad').props.onClick();
    await view.flush();
    button(view, 'Crear a mano').props.onClick();
    await view.flush();
    assert.ok(descendants(view.tree, node => node.type?.name === 'ActivityAuthoring')[0], 'Crear a mano opens the shared editor');
  } finally { view.close(); }
  for (const scope of [{ ...room, role: 'student' }, { ...room, archived: true }]) {
    const denied = hookView(Activities, { ...props, room: scope, openAuthoring: true });
    try {
      await denied.flush();
      assert.equal(descendants(denied.tree, n => n.type?.name === 'ActivityAuthoring' || n.type?.name === 'ActivityGeneration').length, 0);
      assert.equal(descendants(denied.tree, n => n.type === 'button' && textOf(n).includes('Crear actividad')).length, 0);
    } finally { denied.close(); }
  }
});

test('A5 generation form opens with explicit pedagogical controls and performs no consumption on render', async () => {
  const { ActivityGeneration } = loadTsModule('apps/web/src/features/activity-authoring/generation/ActivityGeneration.tsx');
  const calls = [], props = { room, api: { call: async (...args) => {
    calls.push(args); return args[0].endsWith('/sources') ? { revision: room.revision, sources: [] } : { jobs: [] };
  } }, onApplied: async () => {}, onClose() {} };
  const html = render(ActivityGeneration, props);
  for (const label of [/Instrucciones para Foxy/i, /Objetivo/i, /Nivel/i, /Dificultad/i, /Duración/i, /Qué trabajaron en clase/i, /Generar con Foxy/i]) assert.match(html, label);
  assert.equal(calls.length, 0);
  const view = hookView(ActivityGeneration, authoringFixtureProps('ActivityGeneration', props));
  try {
    await view.flush();
    const base = `/${room.id}/activity-generations`;
    assert.deepEqual(calls.map(([path, method]) => [path, method]), [[`${base}/sources`, 'GET'], [base, 'GET']],
      'Opening only reads available sources and recent jobs');
  } finally { view.close(); }
});

test('D1 manual editor exposes every selected topic and saves the ordered list instead of dropping secondary topics', async () => {
  const { ActivityAuthoring } = loadTsModule('apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx');
  const calls = [], topicIds = room.units[0].topics.map(x => x.id), activity = { id: '55555555-5555-4555-8555-555555555555', type: 'ASSIGNMENT',
    title: 'Integrative', status: 'DRAFT', unitId: room.units[0].id, topicId: topicIds[0], topicIds, instructions: 'Compare.',
    attachmentRequired: false, questions: [], instructionFiles: [], materials: [], deadlineAt: null, allowLate: false, locked: false };
  const view = hookView(ActivityAuthoring, authoringFixtureProps('ActivityAuthoring', { api: { call: async (...args) => { calls.push(args); return { revision: '3' }; } },
    room, data: { revision: '2', activity }, materials: [], onSaved: async () => {}, onClose() {} }));
  try {
    await view.flush();
    const tree = view.tree, multi = descendants(tree, n => n.type === 'select' && n.props.multiple);
    const assignment = descendants(tree, n => n.type?.name === 'ActivityAssignment')[0];
    const assignmentView = assignment ? hookView(assignment.type, assignment.props) : null;
    await assignmentView?.flush();
    // Corte 7 de fidelidad: el bloque muestra los temas como fichas y el control múltiple vive en «Elegí los temas».
    const elegir = assignmentView && descendants(assignmentView.tree, n => (n.type === 'button' || n.type?.name === 'Boton') && /^(Elegir|Cambiar) temas$/.test(textOf(n).trim()))[0];
    elegir?.props.onClick(); await assignmentView?.flush();
    const panel = assignmentView && descendants(assignmentView.tree, n => n.type?.name === 'ElegirTemas')[0];
    const panelView = panel ? hookView(panel.type, panel.props) : null;
    await panelView?.flush();
    const topicChecks = descendants(panelView?.tree ?? assignmentView?.tree ?? tree, n => n.type?.name === 'Marca' && n.props.checked === true);
    panelView?.close();
    assignmentView?.close();
    assert.ok(multi.length > 0 || topicChecks.length >= 2, 'Both topics are represented by a real multi-select control');
    const form = descendants(tree, n => n.type === 'form')[0]; assert.ok(form);
    form.props.onSubmit({ preventDefault() {} }); await view.flush();
    assert.equal(calls.length, 1); assert.deepEqual(calls[0][2].operation.payload.topicIds, topicIds);
    assert.equal(calls[0][0], `/${room.id}/activities`);
  } finally { view.close(); }
});

const readyProposal = title => ({ schemaVersion: 'activity-proposal-v1', type: 'QUESTIONNAIRE', title, objective: 'Comparar', instructions: 'Elegir.',
  assignmentPrompts: [], questions: [{ type: 'SINGLE_CHOICE', prompt: '¿Cuál corresponde?', points: '2.50', scoringRule: 'EXACT',
    options: [{ text: 'Exposición', correct: true }, { text: 'Contraste', correct: false }] }],
  evidence: [{ item: 'question', index: 0, references: [{ sourceId: 'teacher-context', page: null }] }], warnings: [] });
const readyJob = (id, title) => ({ id, classroomId: room.id, baseRevision: room.revision, state: 'READY', type: 'QUESTIONNAIRE',
  unitId: room.units[0].id, topicIds: [room.units[0].topics[0].id], proposal: readyProposal(title), error: null, retryable: false,
  missingInformation: [], sourceReport: [], appliedActivityId: null, createdAt: '2026-10-25T12:00:00Z' });
const textOf = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(textOf).join(' ') : node?.props ? textOf(node.props.children) : '';
const button = (view, label) => {
  const found = descendants(view.tree, n => (n.type === 'button' || n.type?.name === 'Boton') && textOf(n).includes(label))[0]; assert.ok(found, label); return found;
};
async function recoveredGeneration() {
  const { ActivityGeneration } = loadTsModule('apps/web/src/features/activity-authoring/generation/ActivityGeneration.tsx');
  const jobs = [readyJob('55555555-5555-4555-8555-555555555555', 'Original'), readyJob('66666666-6666-4666-8666-666666666666', 'Nueva propuesta')], calls = [], applied = [];
  const api = { call: async (...args) => { calls.push(args); const [path, method] = args;
    if (path.endsWith('/sources')) return { revision: room.revision, sources: [] };
    if (path.endsWith('/apply')) return { generationId: jobs[0].id, activityId: 'created-draft', revision: '3' };
    if (method === 'GET' && path.endsWith('/activity-generations')) return { jobs };
    return jobs.find(job => path.endsWith(job.id));
  } };
  const view = hookView(ActivityGeneration, authoringFixtureProps('ActivityGeneration', { room, api, onApplied: async id => applied.push(id), onClose() {} })); await view.flush();
  return { view, jobs, calls, applied };
}

async function recover(view, index = 0) {
  button(view, 'Generaciones recientes').props.onClick(); await view.flush();
  const options = descendants(view.tree, n => n.type?.name === 'Boton' && textOf(n).includes('Recuperar generación'));
  assert.ok(options[index]);
  options[index].props.onClick(); await view.flush();
}

test('A5 recovery and reviewed local edits apply explicitly, preserve private keys and never call publish', async () => {
  const f = await recoveredGeneration();
  try {
    await recover(f.view);
    const editor = descendants(f.view.tree, n => n.type?.name === 'ActivityGenerationProposal')[0]; assert.ok(editor);
    editor.props.update({ ...editor.props.proposal, title: 'Título docente editado', questions: [{ ...editor.props.proposal.questions[0], points: '4.25' }] }); await f.view.flush();
    assert.equal(f.calls.filter(([, method]) => method === 'POST').length, 0);
    button(f.view, 'Usar como borrador').props.onClick(); await f.view.flush();
    const apply = f.calls.find(([path]) => path.endsWith('/apply')); assert.ok(apply);
    assert.equal(apply[2].proposal.title, 'Título docente editado'); assert.equal(apply[2].proposal.questions[0].points, '4.25');
    assert.equal(apply[2].proposal.questions[0].options[0].correct, true); assert.deepEqual(f.applied, ['created-draft']);
    assert.equal(f.calls.some(([path]) => path.includes('/publish')), false);
  } finally { f.view.close(); }
});

test('A5 loading another result preserves dirty local edits until explicit replacement consent', async () => {
  const f = await recoveredGeneration();
  try {
    await recover(f.view);
    let editor = descendants(f.view.tree, n => n.type?.name === 'ActivityGenerationProposal')[0];
    editor.props.update({ ...editor.props.proposal, title: 'Mi edición' }); await f.view.flush();
    await recover(f.view, 1);
    editor = descendants(f.view.tree, n => n.type?.name === 'ActivityGenerationProposal')[0]; assert.equal(editor.props.proposal.title, 'Mi edición');
    button(f.view, 'Revisar esta propuesta').props.onClick(); await f.view.flush();
    editor = descendants(f.view.tree, n => n.type?.name === 'ActivityGenerationProposal')[0]; assert.equal(editor.props.proposal.title, 'Mi edición');
    button(f.view, 'Reemplazar mis cambios').props.onClick(); await f.view.flush();
    editor = descendants(f.view.tree, n => n.type?.name === 'ActivityGenerationProposal')[0]; assert.equal(editor.props.proposal.title, 'Nueva propuesta');
    assert.equal(f.calls.some(([, method]) => method === 'POST'), false);
  } finally { f.view.close(); }
});

test('A5 student preview renders prompts/options/points without any answer-key controls or rule', async () => {
  const { ActivityGenerationProposal } = loadTsModule('apps/web/src/features/activity-authoring/generation/ActivityGenerationProposal.tsx');
  const view = hookView(ActivityGenerationProposal, { proposal: readyProposal('Vista privada'), update() {}, disabled: false });
  try {
    await view.flush(); button(view, 'Ver cómo la va a ver tu grupo').props.onClick(); await view.flush();
    const preview = descendants(view.tree, n => n.props['aria-label'] === 'Revisión del borrador')[0]; assert.ok(preview);
    const html = renderToStaticMarkup(preview);
    assert.match(html, /Exposición/); assert.match(html, /Contraste/); assert.match(html, /2,50 puntos/);
    assert.doesNotMatch(html, /Correcta|EXACT|PARTIAL|checked|checkbox|scoringRule|correct/i);
  } finally { view.close(); }
});
