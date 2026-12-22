import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { participationFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { gradingView } from './helpers/audit-grade-dto.mjs';

// Corte 7 de fidelidad: Actividades por dentro como la maqueta, con las mismas reglas (AT-*) y los mismos datos.

const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join('') : text(node?.props?.children ?? '');

test('las tarjetas de tipo y de «Cómo se corrige» son tarjetas de opción con su tilde; la opción bloqueada sigue bloqueada', () => {
  const { ActivityTypeChoice } = loadTsModule('apps/web/src/features/activity-authoring/drafting/activity-Assignment.tsx');
  const { GradingModeChoice } = loadTsModule('apps/web/src/features/activity-authoring/drafting/GradingModeChoice.tsx');
  const tipo = renderToStaticMarkup(createElement(ActivityTypeChoice, { value: 'QUESTIONNAIRE', update() {} }));
  assert.equal((tipo.match(/class="fmr-opcion"/g) ?? []).length, 3);
  assert.equal((tipo.match(/class="fmr-opcion-ok"/g) ?? []).length, 3);
  assert.match(tipo, /checked="" value="QUESTIONNAIRE"/);
  const modo = renderToStaticMarkup(createElement(GradingModeChoice, { value: 'GRADE', type: 'ASSIGNMENT', update() {}, rubricLocked: true }));
  assert.equal((modo.match(/class="fmr-opcion"/g) ?? []).length, 3);
  assert.match(modo, /disabled="" name="grading-mode" value="RUBRIC"/, 'con el contenido bloqueado no se pasa a rúbrica');
  assert.match(modo, /Se puede cambiar hasta que llegue la primera entrega/);
});

test('TarjetasOpcion suma el tilde de la opción elegida sin cambiar el control nativo', () => {
  const { TarjetasOpcion } = loadTsModule('apps/shared-ui/rediseno/formulario.tsx');
  const html = renderToStaticMarkup(createElement(TarjetasOpcion, { name: 'x', label: 'Elegí', value: 'a', onChange() {},
    options: [{ value: 'a', titulo: 'A' }, { value: 'b', titulo: 'B' }] }));
  assert.equal((html.match(/<input type="radio"/g) ?? []).length, 2);
  assert.equal((html.match(/<span class="fmr-opcion-ok" aria-hidden="true">/g) ?? []).length, 2);
});

test('el editor de preguntas conserva sus rótulos y marca la opción correcta en su renglón', () => {
  const { QuestionEditor } = loadTsModule('apps/web/src/features/activity-authoring/drafting/QuestionEditor.tsx');
  const question = { id: 'q', type: 'MULTIPLE_CHOICE', prompt: '¿Cuáles?', points: '2', scoringRule: 'EXACT',
    options: [{ text: 'Uno', correct: true }, { text: 'Dos', correct: false }] };
  const html = renderToStaticMarkup(createElement(QuestionEditor, { question, index: 0, update() {}, remove() {} }));
  for (const rotulo of ['aria-label="Tipo de pregunta"', 'aria-label="Regla de puntuación"', 'aria-label="Opción 1"', 'aria-label="Opción 2"',
    'aria-label="Opción 1 correcta"', 'aria-label="Quitar opción 2"', 'aria-label="Quitar pregunta 1"']) assert.ok(html.includes(rotulo), rotulo);
  assert.match(html, /<legend class="fmr-solo-lector">Pregunta 1<\/legend>/);
  assert.match(html, /<li data-correcta="true">/);
  assert.match(html, />Puntos disponibles<\/span><input class="fmr-entrada" aria-label="Puntos disponibles" inputMode="decimal" value="2"/);
  assert.match(html, /Agregar opción/);
});

test('el trabajo se puede arrastrar a la zona: elige el archivo sin subirlo y rechaza un tipo que no se entrega', async () => {
  const { PracticalAttempt } = loadTsModule('apps/web/src/features/participation/practical/PracticalAttempt.tsx');
  const view = hookView(PracticalAttempt, participationFixtureProps('PracticalAttempt', { classroomId: 'room', editor: { epoch: '1', token: 'memoria' },
    refresh: async () => {}, api: { attempt: async () => ({ revision: '2', text: '' }) },
    data: { canTransfer: true, activity: { title: 'Campo', attachmentRequired: false, zone: 'UTC' },
      attempt: { id: 'attempt', number: 1, status: 'DRAFT', revision: '1', epoch: '1', attachments: [], practicalResponse: '' } } }));
  try {
    await view.flush();
    const zona = () => descendants(view.tree, node => node.type === 'label' && String(node.props.className).includes('fmr-res-subir'))[0];
    assert.match(text(zona()), /Arrastrá tu trabajo acá/);
    const dataset = {}, evento = files => ({ preventDefault() {}, currentTarget: { dataset }, dataTransfer: { files } });
    zona().props.onDragOver(evento([]));
    assert.equal(dataset.sobre, '', 'la zona se marca mientras se arrastra');
    zona().props.onDrop(evento([{ name: 'virus.exe', size: 10, type: 'application/octet-stream' }]));
    await view.flush();
    assert.equal(dataset.sobre, undefined);
    assert.match(text(view.tree), /Ese tipo de archivo no se puede entregar/);
    zona().props.onDrop(evento([{ name: 'informe.pdf', size: 10, type: 'application/pdf' }]));
    await view.flush();
    const fila = descendants(view.tree, node => String(node.props?.className).includes('fmr-res-elegido'))[0];
    assert.equal(fila.props['data-fase'], 'selected');
    assert.match(text(fila), /informe\.pdf.*todavía no cargado/);
    assert.ok(descendants(fila, node => node.type === 'button' && text(node) === 'Subir archivo privado').length, 'la subida sigue siendo un paso explícito');
  } finally { view.close(); }
});

test('Corregir muestra «Entrega i de N» con Anterior y Siguiente arriba, y la nota en grande sobre la rúbrica', async t => {
  const { GradingEditor } = loadTsModule('apps/web/src/features/grading/editing/GradingEditor.tsx');
  const api = loadTsModule('apps/web/src/features/grading/api.ts');
  const data = structuredClone(gradingView);
  Object.assign(data.grade, { finalGrade: '6.00', overallFeedback: 'Guardada' });
  const transport = { call: async () => structuredClone(data), fileUrl: () => '' };
  const pasos = [];
  const view = hookView(GradingEditor, {
    operations: api.createGradingEditingApi(transport, 'room', 'attempt'),
    publication: api.createGradingPublicationApi(transport, 'room', 'attempt'),
    aiReview: api.createGradingAiReviewApi(transport, 'room', 'attempt'),
    corrections: api.createGradeCorrectionsApi(transport, 'room', 'attempt'),
    roomId: 'room', attemptId: 'attempt', onClose() {}, onChanged: async () => {},
    onPrevious: () => pasos.push('anterior'), onNext: () => pasos.push('siguiente'), posicion: { actual: 2, total: 7 },
  });
  t.after(() => view.close()); await view.flush();
  const nav = descendants(view.tree, node => node.type === 'nav' && node.props['aria-label'] === 'Navegar entre entregas')[0];
  assert.match(text(nav), /^Entrega 2 de 7AnteriorSiguiente$/);
  descendants(nav, node => node.type === 'button')[1].props.onClick();
  assert.deepEqual(pasos, ['siguiente']);
  const nota = descendants(view.tree, node => node.props?.['aria-label'] === 'Valoración final')[0];
  assert.ok(nota, 'la nota está en su bloque');
  assert.equal(text(descendants(nota, node => node.props?.className === 'fmr-cor-nota-grande')[0]), '6,00 / 10');
  assert.ok(descendants(view.tree, node => node.props?.['aria-label'] === 'Acciones de la corrección').length);
});
