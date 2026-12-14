import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

// Parte 11e (odd/tasks/rediseno-estudio.md, TASK-005): el asistente de carpetas con el diseño del asistente de aulas,
// y la entrada desde «Crear mi carpeta con este plan», que abre en el resumen con el plan del aula ya copiado.
const read = path => readFileSync(path, 'utf8');
const previousWindow = globalThis.window;
test.before(() => { globalThis.window = { addEventListener() {}, removeEventListener() {} }; });
test.after(() => { globalThis.window = previousWindow; });

const room = { id: 'aula', name: 'Física 4°A', subject: 'Física', bannerKey: 'math', academicYear: 2026, topicCount: 2 };
const units = [{ id: 'u', title: 'Luz', topics: [{ id: 't1', title: 'Refracción' }, { id: 't2', title: 'Reflexión' }] }];

function mount({ classroom = room, fromPreview = true } = {}) {
  const calls = [];
  let state;
  const client = {
    create: async data => { calls.push(['CREATE', data]); state = { id: 'nueva', revision: 'r1', status: 'DRAFT', units: [], ...data }; return { folder: state }; },
    command: async (id, revision, type, body) => {
      calls.push([type, id, revision, body]);
      state = { ...state, revision: 'r2', units, planOrigin: { classroomId: body.classroomId, classroomRevision: 'a1' } };
      return { folder: state };
    },
    get: async () => ({ folder: state }),
  };
  const { StudyWizard } = componentWithPorts('apps/web/src/features/study/folders/study-folder-wizard.tsx', { '../api.ts': { createStudyClient: () => client } });
  const view = hookView(StudyWizard, { catalog: { classrooms: [classroom] }, initialClassroomId: classroom.id, fromPreview, onClose() {}, onCreated() {} });
  const form = () => descendants(view.tree, node => node.type === 'form')[0];
  return { view, calls, form };
}

test('desde la vista previa, el asistente crea el borrador con los datos del aula, copia su plan y abre en el resumen', async () => {
  const { view, calls, form } = mount();
  try {
    await view.flush();
    await view.flush();
    assert.deepEqual(calls.map(call => call[0]), ['CREATE', 'IMPORT_CLASSROOM_PLAN']);
    assert.equal(calls[0][1].name, 'Física 4°A');
    assert.equal(calls[0][1].subject, 'Física');
    assert.equal(calls[0][1].bannerKey, 'math');
    assert.equal(calls[0][1].academicYear, 2026);
    assert.equal(calls[0][1].linkedClassroomId, 'aula');
    assert.equal(calls[0][1].status, 'DRAFT', 'la carpeta se activa sólo al confirmar');
    assert.deepEqual(calls[1].slice(1), ['nueva', 'r1', { classroomId: 'aula' }]);
    assert.equal(form().props['data-wizard-step'], 3);
    const markup = renderToStaticMarkup(view.tree);
    assert.match(markup, /Resumen de la carpeta/);
    assert.match(markup, /Refracción · Reflexión/);
  } finally { view.close(); }
});

test('sin materia en el aula, el asistente no se saltea las reglas: abre en el primer paso y no crea nada', async () => {
  const { view, calls, form } = mount({ classroom: { ...room, subject: undefined } });
  try {
    await view.flush();
    assert.deepEqual(calls, []);
    assert.equal(form().props['data-wizard-step'], 0);
  } finally { view.close(); }
  const plain = mount({ fromPreview: false });
  try {
    await plain.view.flush();
    assert.deepEqual(plain.calls, [], 'la entrada desde el aula (crear=1) sigue empezando por el primer paso');
    assert.equal(plain.form().props['data-wizard-step'], 0);
  } finally { plain.view.close(); }
});

test('el asistente usa el riel compartido del rediseño con los textos de la carpeta', async () => {
  const { view } = mount({ fromPreview: false });
  try {
    await view.flush();
    const dialog = descendants(view.tree, node => node.type?.name === 'Dialogo')[0];
    assert.match(dialog.props.clase, /^fmr-asist /);
    const riel = descendants(view.tree, node => node.type?.name === 'RielAsistente')[0];
    assert.equal(riel.props.textos.titulo, 'Crear una carpeta');
    const markup = renderToStaticMarkup(riel.type(riel.props));
    assert.match(markup, /Así se va a ver tu carpeta/);
    assert.match(markup, /Tu próxima carpeta/);
  } finally { view.close(); }
  assert.match(read('apps/web/src/application/workflows/classroom-creation/ClassroomWizard.tsx'), /import \{ claseBoton, Dialogo, RielAsistente, Nota \} from '..\/..\/..\/..\/..\/shared-ui\/rediseno\/index\.ts';/u);
});

test('la pantalla dibuja el asistente con el rediseño sobre la colección y al retomar un borrador', () => {
  const screen = read('apps/web/src/screens/study-screen.tsx');
  assert.match(screen, /const asistente = wizard && session\?\.authenticated && collection \? \(\s*<div className="fmr">\s*<StudyWizard/u);
  assert.equal(screen.match(/\{asistente\}/gu)?.length, 2);
  assert.match(screen, /fromPreview=\{!id && entryPreview\}/u);
  assert.match(read('apps/web/src/application/shell/styles/product.css'), /@import "..\/..\/..\/features\/study\/styles\/rediseno\/asistente-estudio\.css";/u);
  const css = read('apps/web/src/features/study/styles/rediseno/asistente-estudio.css');
  for (const rule of css.match(/^[^@/\s*}][^{]*\{/gmu) ?? []) assert.match(rule, /^\.fmr /u, `la regla «${rule}» empieza por .fmr`);
  assert.doesNotMatch(css, /var\(--(?!fmr-)/u, 'sólo variables --fmr-*');
});

test('el riel deja volver y también avanzar a los pasos ya alcanzados, siempre que sigan siendo válidos', async () => {
  const { view } = mount({ fromPreview: false });
  try {
    await view.flush();
    const riel = () => descendants(view.tree, node => node.type?.name === 'RielAsistente')[0].props;
    assert.equal(riel().alcanzado, 0, 'un asistente recién abierto no alcanzó ningún paso más');
    assert.equal(riel().puedeIr(2), false, 'sin recorrido ni materia no se salta al paso 3');
  } finally { view.close(); }
  const { view: resumen } = mount();
  try {
    await resumen.flush();
    await resumen.flush();
    const riel = () => descendants(resumen.tree, node => node.type?.name === 'RielAsistente')[0].props;
    assert.equal(riel().paso, 3);
    riel().onIr(0);
    await resumen.flush();
    assert.equal(riel().paso, 0);
    assert.equal(riel().alcanzado, 3, 'volver no olvida hasta dónde se llegó');
    assert.equal(riel().puedeIr(3), true, 'con el plan del aula copiado y los datos válidos se puede volver al resumen');
    assert.equal(riel().puedeIr(1), true);
    riel().onIr(3);
    await resumen.flush();
    assert.equal(riel().paso, 3);
  } finally { resumen.close(); }
});
