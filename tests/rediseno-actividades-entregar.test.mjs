// Terminación del rediseño, parte E: la página de la actividad, «Tu entrega», «Antes de empezar», la tabla de entregas,
// el archivo a la vista al corregir y la nota publicada.
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join('') : text(node?.props?.children ?? '');
const base = 'apps/web/src/application/workflows/activity-session/';
const { AttemptHistory } = loadTsModule(base + 'AttemptHistory.tsx');
const { ActivityPreview } = loadTsModule(base + 'ActivityPreview.tsx');
const { tuEntrega, inicioCuestionario } = loadTsModule(base + 'tu-entrega.tsx');
const { trabajoEntregado } = loadTsModule('apps/web/src/features/grading/editing/trabajo-entregado.tsx');
const room = { id: 'room', role: 'teacher', timezone: 'UTC', status: 'ACTIVE', archived: false, units: [] };
const activity = { id: 'a', title: 'Ecuaciones', type: 'ASSIGNMENT', status: 'PUBLISHED', zone: 'UTC', deadlineAt: null, allowLate: false, attachmentRequired: true,
  instructions: 'Resolvé.', objective: 'Plantear ecuaciones.', questions: [], instructionFiles: [], materials: [], topicIds: [] };
const boton = (tree, nombre) => descendants(tree, node => node.type === 'button' && (node.props['aria-label'] === nombre || text(node) === nombre))[0];

test('«Corregir N entregas» cuenta lo que falta corregir y abre la primera; la tabla suma a quien no entregó', async () => {
  const attempts = ['uno', 'dos', 'tres'].map((id, i) => ({ id, studentId: id, number: 1, status: 'SUBMITTED', submittedAt: '2026-11-01T10:00:00Z', currentMember: true,
    firstName: id, lastName: 'Sintético', reviewState: i === 2 ? 'published' : 'pending', gradePublished: i === 2 }));
  const view = hookView(AttemptHistory, { room, activityId: 'a', activityPreview: activity, onClose() {}, onChanged: async () => {}, onResume() {},
    api: { fileUrl: () => '', call: async () => ({ activity, attempts, expectedStudentCount: 4, waitingStudents: [{ studentId: 'cuatro', firstName: 'Cuatro', lastName: 'Sintético' }] }) } });
  try {
    await view.flush();
    const corregir = boton(view.tree, 'Corregir 2 entregas');
    assert.ok(corregir, 'el botón principal dice cuántas faltan');
    corregir.props.onClick(); await view.flush();
    const editor = descendants(view.tree, node => node.type?.name === 'GradingEditor')[0];
    assert.equal(editor.props.attemptId, 'uno');
    editor.props.onClose(); await view.flush();
    const tabla = descendants(view.tree, node => node.type === 'table')[0];
    assert.deepEqual(descendants(tabla, node => node.type === 'tr' && node.key).map(node => node.key), ['uno', 'dos', 'tres', 'cuatro']);
    assert.ok(boton(tabla, 'Ver devolución · Intento 1'));
  } finally { view.close(); }
});

test('el docente ve «Cómo se evalúa» y «Entrega» al costado; el cuestionario del estudiante va en una columna', () => {
  const dibujo = props => renderToStaticMarkup(React.createElement(ActivityPreview, { api: { fileUrl: () => '' }, room, activity, ...props }));
  const docente = dibujo({ teacher: true });
  assert.match(docente, /<aside class="fmr-act-lado">.*Cómo se evalúa.*<dt>Forma<\/dt><dd>Con un archivo<\/dd>/s);
  const trabajo = dibujo({ teacher: false, entrega: 'ENTREGA' });
  assert.match(trabajo, /data-lado="ancho"/);
  assert.match(trabajo, /<aside class="fmr-act-lado">ENTREGA<\/aside>/);
  const cuestionario = dibujo({ teacher: false, entrega: 'ENTREGA', activity: { ...activity, type: 'QUESTIONNAIRE' } });
  assert.doesNotMatch(cuestionario, /<aside|fmr-act-dos/);
  assert.ok(cuestionario.indexOf('ENTREGA') < cuestionario.indexOf('Qué vas a lograr'), '«Antes de empezar» va primero');
});

test('«Antes de empezar» dice cuántas preguntas trae y no muestra un resultado hasta que se publica (AT-18)', () => {
  const datos = { activity: { ...activity, type: 'QUESTIONNAIRE', questions: [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }] }, cierra: null, archivada: false, ocupado: false, onVer() {} };
  const dibujo = extra => renderToStaticMarkup(inicioCuestionario({ ...datos, ...extra }));
  assert.match(dibujo({ situacion: 'nueva' }), /Antes de empezar.*3 preguntas/s);
  assert.match(dibujo({ situacion: 'borrador', sinResponder: 2 }), /Lo dejaste por la mitad.*Respondiste 1 de 3/s);
  const entregado = dibujo({ situacion: 'entregada', entregadaEl: '2026-11-01T10:00:00Z' });
  assert.match(entregado, /Vas a ver el resultado cuando tu docente lo publique/);
  assert.doesNotMatch(entregado, /Ver devolución/);
  assert.match(renderToStaticMarkup(tuEntrega({ ...datos, activity, situacion: 'publicada' })), /foxy-exito\.webp.*Ya tenés tu devolución.*Ver devolución/s);
});

test('Corregir muestra el PDF entregado con la vista previa privada y ofrece descargar lo que no se puede ver', () => {
  const data = attachments => ({ activity, attempt: { firstName: 'Ana', attachments, practicalResponse: 'Me costó el punto 2.' } });
  const fileUrl = (id, preview) => `/files/${id}${preview ? '/preview' : ''}`;
  const dibujo = attachments => renderToStaticMarkup(trabajoEntregado({ data: data(attachments), fileUrl, elegido: null, onElegir() {} }));
  const pdf = dibujo([{ id: 'f1', name: 'tp.pdf', ready: true }]);
  assert.match(pdf, /\/files\/f1\/preview/);
  assert.match(pdf, /aria-label="Descargar tp\.pdf"/);
  assert.match(pdf, /Comentario de Ana:/);
  const zip = dibujo([{ id: 'f2', name: 'tp.zip', ready: true }]);
  assert.match(zip, /no se puede ver acá/);
  assert.doesNotMatch(zip, /\/preview/);
  assert.doesNotMatch(dibujo([{ id: 'f3', name: 'tp.pdf', ready: false }]), /href="\/files\/f3/, 'un archivo sin revisar no se abre');
});

test('la banda de lectura sólo corre mientras Foxy corrige y se apaga con movimiento reducido', () => {
  const css = readFileSync('apps/web/src/features/grading/styles/rediseno/corregir.css', 'utf8');
  assert.match(css, /:has\(\.fmr-cor-foxy\[data-estado='corriendo'\]\) \.fmr-cor-doc::after \{/);
  assert.match(css, /prefers-reduced-motion: reduce\)[^\n]*fmr-cor-doc::after \{ animation: none; \}/);
});

test('el estudiante lee si se aceptan entregas después del cierre, y sin fecha límite no hay aviso', () => {
  const { despuesDelCierre } = loadTsModule('apps/web/src/application/workflows/activity-session/fechas-actividad.ts');
  assert.equal(despuesDelCierre('2026-12-11T19:15:00Z', true), 'Después del cierre se acepta como tardía.');
  assert.equal(despuesDelCierre('2026-12-11T19:15:00Z', false), 'Después del cierre no se aceptan entregas.');
  assert.equal(despuesDelCierre(null, false), '');
});
