// Corte 7 · parte 7b: lista de actividades y vista de una actividad (consigna y entregas) con el diseño nuevo; la
// dirección sigue a la actividad abierta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const { Activities } = loadTsModule('apps/web/src/application/workflows/activity-session/Activities.tsx');
const { AttemptHistory } = loadTsModule('apps/web/src/application/workflows/activity-session/AttemptHistory.tsx');
const { ActivityPreview } = loadTsModule('apps/web/src/application/workflows/activity-session/ActivityPreview.tsx');
const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join('') : text(node?.props?.children ?? '');
const room = { id: 'room', name: 'Ciencias', role: 'teacher', archived: false, revision: '1', timezone: 'UTC', units: [] };
const base = { type: 'ASSIGNMENT', topicIds: [], zone: 'UTC', deadlineAt: null };
const activities = [
  { ...base, id: 'a1', title: 'Ambientes', status: 'PUBLISHED', pendingReviewCount: 2 },
  { ...base, id: 'a2', title: 'Ecosistemas', status: 'PUBLISHED', pendingReviewCount: 0 },
  { ...base, id: 'a3', title: null, status: 'DRAFT' },
];
const apiFor = calls => ({ call: async (path, method = 'GET') => {
  calls.push({ path, method });
  if (path.endsWith('/progress')) return { scope: 'classroom', students: [] };
  if (path.endsWith('/library')) return [];
  if (path.endsWith('/preview')) return { activity: { ...activities[0], instructions: 'Compará', questions: [], instructionFiles: [], materials: [] }, revision: '1' };
  return { activities };
} });

test('la lista docente filtra por estado y marca lo que falta corregir', async () => {
  const calls = [];
  const view = hookView(Activities, { api: apiFor(calls), room, reload: async () => {} });
  try {
    await view.flush();
    const seccion = descendants(view.tree, node => node.type === 'section' && node.props['aria-label'] === 'Actividades del aula')[0];
    assert.equal(seccion.props.className, 'fmr-acts');
    const filtros = descendants(view.tree, node => node.props?.['aria-label'] === 'Filtrar actividades por estado')[0];
    assert.equal(filtros.props.className, 'fmr-acts-filtros');
    const filas = () => descendants(view.tree, node => node.type === 'article');
    assert.deepEqual(filas().map(fila => fila.props['aria-label']), ['Ambientes', 'Ecosistemas']);
    const etiquetas = filas().map(fila => descendants(fila, node => node.type === 'span' && node.props.className === 'fmr-act-etq')[0]);
    assert.deepEqual(etiquetas.map(etq => [etq.props['data-tono'], text(etq)]), [['aviso', '2 sin corregir'], ['ok', 'Compartida']]);
    descendants(filtros, node => node.type === 'button' && text(node).startsWith('Borradores privados'))[0].props.onClick();
    await view.flush();
    assert.deepEqual(filas().map(fila => fila.props['aria-label']), ['Borrador sin título']);
    assert.match(text(filas()[0]), /Sólo vos · Borrador/);
    assert.ok(calls.every(call => call.method === 'GET'));
  } finally { view.close(); }
});

test('abrir una actividad avisa a la dirección y la lista cede su lugar a la vista', async () => {
  const calls = [], rutas = [];
  const props = { api: apiFor(calls), room, reload: async () => {}, activityRoute: null, onActivityRoute: id => rutas.push(id) };
  const view = hookView(Activities, props);
  try {
    await view.flush();
    descendants(view.tree, node => node.type === 'button' && node.props['aria-label'] === 'Abrir Ambientes')[0].props.onClick();
    await view.flush();
    assert.deepEqual(rutas, ['a1']);
    const vista = descendants(view.tree, node => node.type?.name === 'AttemptHistory')[0];
    assert.equal(vista.props.activityId, 'a1');
    assert.equal(typeof vista.props.enLugar, 'function');
    assert.equal(descendants(view.tree, node => node.type === 'article').length, 0, 'la lista cede su lugar a la vista');
    vista.props.onClose(); await view.flush();
    assert.deepEqual(rutas, ['a1', null], 'cerrar la vista también lo avisa');
    assert.equal(descendants(view.tree, node => node.type === 'article').length, 2);
  } finally { view.close(); }
});

test('la vista docente tiene pestañas de consigna y entregas y un semáforo de entregas', async () => {
  const attempts = ['pending', 'saved', 'published'].map((reviewState, index) => ({ id: reviewState, studentId: reviewState, number: 1,
    status: 'SUBMITTED', currentMember: true, firstName: 'Sintético', lastName: String(index), reviewState, gradePublished: reviewState === 'published' }));
  const view = hookView(AttemptHistory, { room, activityId: 'a1', initialView: 'history', onClose() {}, onChanged: async () => {}, onResume() {},
    activityPreview: { ...activities[0], instructions: 'Compará', questions: [], instructionFiles: [], materials: [] },
    api: { call: async () => ({ activity: { ...activities[0] }, attempts, expectedStudentCount: 5 }) } });
  try {
    await view.flush();
    const vista = descendants(view.tree, node => node.type === 'section' && node.props.className === 'fmr-act')[0];
    assert.ok(vista);
    const pestanas = descendants(view.tree, node => node.props?.['aria-label'] === 'Vista de la actividad')[0];
    assert.deepEqual(descendants(pestanas, node => node.type === 'button').map(boton => text(boton).replace(/\d+$/, '')), ['Consigna', 'Entregas']);
    const semaforo = descendants(view.tree, node => node.type?.name === 'Semaforo')[0];
    assert.deepEqual(semaforo.props, { publicadas: 1, entregadas: 3, esperadas: 5 });
    descendants(pestanas, node => node.type === 'button' && text(node) === 'Consigna')[0].props.onClick();
    await view.flush();
    assert.equal(descendants(view.tree, node => node.type?.name === 'Semaforo').length, 0);
  } finally { view.close(); }
});

test('la consigna dice cómo se corrige según el modo elegido', () => {
  const activity = { ...activities[0], instructions: 'Compará dos ambientes.', objective: 'Comparar.', questions: [], instructionFiles: [], materials: [] };
  const html = modo => renderToStaticMarkup(React.createElement(ActivityPreview, { api: { fileUrl: () => '' }, teacher: true, room,
    activity: { ...activity, gradingMode: modo } }));
  assert.match(html('UNGRADED'), /Sin nota: la entrega recibe una devolución escrita/);
  assert.match(html('GRADE'), /Con una nota y una devolución escrita/);
  assert.match(html('GRADE'), /Para qué lo hacemos/);
  assert.match(html('GRADE'), /Fecha límite/);
  assert.match(html('GRADE'), /Plazo estricto/);
});

test('la lista y la vista se dibujan fuera de la isla con su hoja del rediseño', () => {
  const activities = readFileSync('apps/web/src/application/workflows/activity-session/Activities.tsx', 'utf8');
  assert.match(activities, /\{inHost\(\s*<section className="fmr-acts" aria-label="Actividades del aula"/);
  assert.match(activities, /enLugar=\{inHost\}/);
  assert.match(readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /activity-authoring\/styles\/rediseno\/actividades\.css/);
  const css = readFileSync('apps/web/src/features/activity-authoring/styles/rediseno/actividades.css', 'utf8');
  for (const clase of ['.fmr-acts-fila', '.fmr-acts-filtros', '.fmr-act-pest', '.fmr-act-consigna', '.fmr-act-semaforo', '.fmr-act-lista'])
    assert.ok(css.includes(clase), clase);
  const pantalla = readFileSync('apps/web/src/screens/classrooms-screen.tsx', 'utf8');
  assert.match(pantalla, /aulaHref\(ruta\.id, 'activities', '', actividad \?\? undefined\)/);
});
