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
    assert.deepEqual(etiquetas.map(etq => [etq.props['data-tono'], text(etq)]), [['aviso', '2 sin corregir'], ['ok', 'Al día']]);
    descendants(filtros, node => node.type === 'button' && text(node).startsWith('Borradores'))[0].props.onClick();
    await view.flush();
    assert.deepEqual(filas().map(fila => fila.props['aria-label']), ['Borrador sin título']);
    assert.match(text(filas()[0]), /sin publicar.*Borrador/);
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
  assert.match(html('GRADE'), /<strong>Objetivo\.<\/strong> Comparar\./);
  assert.match(html('GRADE'), /<dt>Cierra<\/dt>/);
  assert.match(html('GRADE'), /<dt>Después del cierre<\/dt><dd>No se aceptan entregas/);
});

test('la lista y la vista se dibujan en su lugar, sin portal, con su hoja del rediseño', () => {
  const activities = readFileSync('apps/web/src/application/workflows/activity-session/Activities.tsx', 'utf8');
  assert.match(activities, /<section className="fmr-acts" aria-label="Actividades del aula" hidden=\{!active\}>/);
  assert.doesNotMatch(activities, /inHost|enLugar|createPortal/);
  assert.match(readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /activity-authoring\/styles\/rediseno\/actividades\.css/);
  const css = readFileSync('apps/web/src/features/activity-authoring/styles/rediseno/actividades.css', 'utf8');
  for (const clase of ['.fmr-acts-lista', '.fmr-act-pest', '.fmr-act-hoja', '.fmr-act-semaforo', '.fmr-act-tabla'])
    assert.ok(css.includes(clase), clase);
  assert.match(readFileSync('apps/shared-ui/rediseno/resolver.css', 'utf8'), /\.fmr-acts-filtros/);
  const pantalla = readFileSync('apps/web/src/screens/classrooms-screen.tsx', 'utf8');
  assert.match(pantalla, /aulaHref\(ruta\.id, 'activities', origen, actividad \?\? undefined\)/);
});

// AT-23: los estados que la maqueta no dibuja (plazo cerrado, reentrega, sólo consulta, aula archivada y sin entrega)
// se escriben con la misma pieza del rediseño, «EstadoVista», y no con párrafos sueltos ni clases de la pantalla anterior.
test('AT-23 · EstadoVista dibuja cada estado con icono, texto y rol de estado', () => {
  const { EstadoVista } = loadTsModule('apps/shared-ui/rediseno/controles.tsx');
  for (const estado of ['cerrado', 'reentrega', 'consulta', 'archivada', 'sin-entrega']) {
    const salida = renderToStaticMarkup(React.createElement(EstadoVista, { estado }, `Texto ${estado}`));
    assert.match(salida, new RegExp(`^<p class="fmr-situacion" data-estado="${estado}" role="status"><svg[^>]*aria-hidden="true"`), estado);
    assert.match(salida, new RegExp(`Texto ${estado}</p>$`), estado);
  }
  assert.match(renderToStaticMarkup(React.createElement(EstadoVista, { estado: 'cerrado', como: 'span' }, 'Plazo cerrado')), /^<span class="fmr-situacion"/);
});

test('AT-23 · la reentrega pendiente se dice con EstadoVista en el historial', async () => {
  const alumna = { ...room, role: 'student' };
  const view = hookView(AttemptHistory, { room: alumna, activityId: 'a1', initialView: 'history', onClose() {}, onChanged: async () => {}, onResume() {},
    activityPreview: { ...activities[0], instructions: 'Compará', questions: [], instructionFiles: [], materials: [] },
    api: { call: async () => ({ activity: { ...activities[0] }, attempts: [], pendingResubmission: true, delivered: false }) } });
  try {
    await view.flush();
    const estado = descendants(view.tree, node => node.type?.name === 'EstadoVista' && node.props.estado === 'reentrega')[0];
    assert.ok(estado, 'la reentrega pendiente usa EstadoVista');
    assert.match(text(estado), /Reentrega pendiente: todavía no es una nueva entrega recibida/);
  } finally { view.close(); }
});

test('AT-23 · sin entrega y sólo consulta del progreso, y el comprobante, sin clases de la pantalla anterior', () => {
  const { EstadoEntrega } = loadTsModule('apps/web/src/features/grading/progress/Progress.tsx');
  const dibujo = actividad => renderToStaticMarkup(React.createElement(EstadoEntrega, { activity: actividad }));
  assert.match(dibujo({ expected: true, firstSubmission: null, review: null }), /data-estado="sin-entrega"[^>]*>(?:<svg.*?<\/svg>)?Sin entrega confirmada</);
  assert.match(dibujo({ expected: false, firstSubmission: null, review: null }), /data-estado="consulta"[^>]*>(?:<svg.*?<\/svg>)?Solo consulta: no se cuenta como pendiente</);
  assert.doesNotMatch(dibujo({ expected: true, firstSubmission: { late: true }, review: null }), /data-estado/, 'una entrega recibida no es un estado especial');
  const { AttemptReceipt } = loadTsModule('apps/web/src/features/participation/receipts/AttemptReceipt.tsx');
  const comprobante = renderToStaticMarkup(React.createElement(AttemptReceipt, { delivery: { submittedAt: '2026-03-02T12:00:00Z', submittedLate: false, appliedDeadlineAt: null },
    title: 'TP', zone: 'UTC', number: 1, content: 'Un archivo' }));
  assert.doesNotMatch(comprobante, /parity-/);
  assert.match(comprobante, /<dd>A tiempo<\/dd>/);
});
