// Corte 7 · parte 7a.3b: «Nueva actividad» y «Crear a mano» con el diseño nuevo, en dos pasos y fuera de la isla.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { authoringFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join(' ') : text(node?.props?.children ?? '');
const room = { id: 'room', name: 'Ciencias', division: 'A', role: 'teacher', archived: false, revision: 'r1', timezone: 'UTC',
  units: [{ id: 'u', name: 'Unidad', topics: [{ id: 't', name: 'Tema' }] }] };
const activity = { id: 'a', type: 'ASSIGNMENT', status: 'DRAFT', title: 'Trabajo', objective: 'Explicar', instructions: 'Resolver',
  unitId: 'u', topicIds: ['t'], evaluationRubric: [], gradingMode: 'GRADE', attachmentRequired: false, questions: [],
  instructionFiles: [], materials: [], deadlineAt: null, allowLate: false, locked: false };
const boton = (view, label) => descendants(view.tree, node => node.type?.name === 'Boton' && text(node).trim() === label)[0];

test('«Nueva actividad» ofrece los dos caminos y cada uno llama al suyo', () => {
  const { NuevaActividad } = loadTsModule('apps/web/src/features/activity-authoring/drafting/NuevaActividad.tsx');
  const calls = [];
  const tree = NuevaActividad({ aula: 'Ciencias', onFoxy: () => calls.push('foxy'), onMano: () => calls.push('mano'), onClose() {} });
  assert.equal(tree.type.name, 'Dialogo');
  assert.equal(tree.props.titulo, 'Nueva actividad');
  assert.match(tree.props.sub, /Ciencias/);
  const caminos = descendants(tree, node => node.type === 'button');
  assert.deepEqual(caminos.map(node => text(descendants(node, item => item.type === 'strong')[0])), ['Crear con Foxy', 'Crear a mano']);
  for (const camino of caminos) camino.props.onClick();
  assert.deepEqual(calls, ['foxy', 'mano']);
});

test('el editor tiene dos pasos y sólo publica desde «Corrección y entrega», tras confirmar', async () => {
  const { ActivityAuthoring } = loadTsModule('apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx');
  const calls = [];
  const view = hookView(ActivityAuthoring, authoringFixtureProps('ActivityAuthoring', { room, materials: [], onSaved: async () => {}, onClose() {},
    data: { activity, revision: 'r1' }, api: { call: async (...args) => { calls.push(args); return { revision: 'r2' }; } } }));
  try {
    await view.flush();
    const rail = descendants(view.tree, node => node.type === 'ol' && node.props['aria-label'] === 'Etapas de edición')[0];
    assert.deepEqual(descendants(rail, node => node.type === 'li').map(item => item.props['aria-current']), ['step', undefined]);
    assert.equal(boton(view, 'Publicar actividad'), undefined, 'el paso 1 no publica');
    assert.ok(boton(view, 'Guardar borrador'), 'se guarda a mano en cualquier paso (AT-22)');
    boton(view, 'Continuar').props.onClick();
    await view.flush();
    assert.equal(descendants(view.tree, node => node.type === 'form')[0].props['data-authoring-step'], 1);
    const volver = descendants(view.tree, node => node.type === 'ol' && node.props['aria-label'] === 'Etapas de edición')[0];
    assert.equal(descendants(volver, node => node.type === 'button').length, 2, 'las etapas permiten volver al paso anterior');
    boton(view, 'Publicar actividad').props.onClick();
    await view.flush();
    assert.deepEqual(calls, [], 'publicar abre la confirmación sin escribir');
    assert.ok(descendants(view.tree, node => node.type?.name === 'Dialogo' && node.props.titulo === 'Publicar actividad').length);
    boton(view, 'Volver a revisar').props.onClick();
    await view.flush();
    assert.equal(descendants(view.tree, node => node.type?.name === 'Dialogo').length, 0);
    assert.deepEqual(calls, []);
  } finally { view.close(); }
});

test('la vista previa muestra lo del grupo y, aparte, la clave docente', () => {
  const { VistaPrevia } = loadTsModule('apps/web/src/features/activity-authoring/drafting/AuthoringDialogs.tsx');
  const question = { prompt: '¿Cuál?', points: '1', options: [{ text: 'Verdadero', correct: true }, { text: 'Falso', correct: false }] };
  const tree = VistaPrevia({ title: 'Trabajo', objective: 'Explicar', instructions: 'Resolver', teacherComment: '', type: 'QUESTIONNAIRE',
    questions: [question], rubric: [], gradingMode: 'UNGRADED', onClose() {} });
  const grupo = descendants(tree, node => node.props?.['aria-label'] === 'Revisión del borrador')[0];
  const clave = descendants(tree, node => node.props?.['aria-label'] === 'Preguntas y clave docente')[0];
  assert.doesNotMatch(text(grupo), /Correcta/, 'lo que ve el grupo no trae la clave');
  assert.match(text(grupo), /Sin nota/);
  assert.match(text(clave), /Verdadero.*Correcta/);
});

test('el editor se dibuja en el lugar de Actividades, sin isla ni portal, y con su hoja del rediseño', () => {
  const workspace = readFileSync('apps/web/src/application/workflows/classroom-workspace/Aula.tsx', 'utf8');
  // 7e: sin la isla del tema anterior, Actividades se dibuja directamente en su lugar y ya no necesita un portal.
  assert.ok(workspace.indexOf('className="fmr-actividad-lugar"') > 0 && !workspace.includes('IslaAnterior'));
  assert.doesNotMatch(workspace, /editorHost|data-fuera/);
  const activities = readFileSync('apps/web/src/application/workflows/activity-session/Activities.tsx', 'utf8');
  assert.doesNotMatch(activities, /createPortal|inHost|editorHost/);
  assert.match(activities, /\{editing \? \(\s*<ActivityAuthoring\b/);
  assert.match(readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /activity-authoring\/styles\/rediseno\/crear\.css/);
  const css = readFileSync('apps/web/src/features/activity-authoring/styles/rediseno/crear.css', 'utf8');
  for (const clase of ['.fmr-crear', '.fmr-tramo', '.fmr-na-caminos', '.fmr-crear-pie']) assert.ok(css.includes(clase), clase);
});
