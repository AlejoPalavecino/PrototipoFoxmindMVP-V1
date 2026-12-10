import test from 'node:test';
import assert from 'node:assert/strict';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const study = 'apps/web/src/features/study/';
const text = (node) => typeof node === 'string' || typeof node === 'number'
  ? String(node)
  : Array.isArray(node) ? node.map(text).join('') : text(node?.props?.children ?? '');
const button = (tree, label) => descendants(tree, node =>
  node.type === 'button' && (node.props['aria-label'] ?? text(node)) === label)[0];

test('el asistente elige el aula del enlace sólo si el catálogo la autoriza y espera para guardar', async () => {
  const { StudyWizard } = componentWithPorts(study + 'folders/study-folder-wizard.tsx', {
    '../api.ts': { createStudyClient: () => ({
      create: async () => assert.fail('abrir el asistente no crea un borrador'),
    }) },
  });
  const previousWindow = globalThis.window;
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  try {
    for (const [classroomId, authorized] of [['room-id', true], ['foreign-id', false]]) {
      const view = hookView(StudyWizard, {
        catalog: { classrooms: [{ id: 'room-id', name: 'Fotografía', academicYear: 2026 }] },
        initialClassroomId: classroomId,
        onClose() {},
        onCreated() {},
      });
      try {
        await view.flush();
        const fields = descendants(view.tree, node => node.type === 'input');
        fields[0].props.onChange({ target: { value: 'Mi carpeta' } });
        fields[1].props.onChange({ target: { value: 'Fotografía' } });
        await view.flush();
        descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} });
        await view.flush();
        if (authorized) {
          const classroom = descendants(view.tree, node => node.type === 'input' && node.props.name === 'study-classroom')[0];
          assert.equal(classroom?.props.checked, true);
          assert.equal(button(view.tree, 'Revisar mi recorrido')?.props.disabled, false);
        } else {
          assert.equal(descendants(view.tree, node => node.type === 'input' && node.props.name === 'study-classroom').length, 0);
        }
      } finally {
        view.close();
      }
    }
  } finally {
    globalThis.window = previousWindow;
  }
});

test('la carpeta abre sus opciones y conserva la operación de archivar o reactivar', async (t) => {
  const frame = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  t.after(() => { globalThis.requestAnimationFrame = frame; });
  const { StudyWorkspace } = componentWithPorts(study + 'ui/study-workspace.tsx', {
    '../../../shared/use-chat-attachments': { useChatAttachments: () => ({ items: [] }) },
    '../../../../../shared-ui/use-chat-follow': { useChatFollow: () => ({}) },
  });
  for (const [status, action] of [['ACTIVE', 'ARCHIVE'], ['ARCHIVED', 'REACTIVATE']]) {
    const sent = [];
    const view = hookView(StudyWorkspace, {
      detail: {
        folder: { id: 'folder', name: 'Carpeta', status, units: [] },
        conversations: [], creations: [], sources: [], practices: [], exams: [],
      },
      catalog: { classrooms: [] }, run: async (name) => { sent.push(name); return {}; },
    });
    try {
      await view.flush();
      const layout = descendants(view.tree, node => node.type?.name === 'FoxyChatLayout')[0];
      button(layout.props.context, 'Opciones de la carpeta').props.onClick({ currentTarget: {} });
      await view.flush();
      button(view.tree, status === 'ARCHIVED' ? 'Reactivar carpeta' : 'Archivar carpeta').props.onClick();
      await view.flush();
      assert.deepEqual(sent, [action]);
    } finally {
      view.close();
    }
  }
});

test('ejercicios conservan la configuración elegida y los intentos muestran su estado', () => {
  const { StudyToolsPanel } = loadTsModule(study + 'tools/study-tools-panel.tsx');
  const { StudyToolDock } = loadTsModule(study + 'tools/study-tool-dock.tsx');
  const { StudyCreationsPanel } = loadTsModule(study + 'creations/presentation/study-creations-panel.tsx');
  const selected = [];
  const tools = StudyToolsPanel({ onChoose: value => selected.push(value) });
  descendants(tools, node => node.type === 'button' && text(node).includes('Crear ejercicios'))[0].props.onClick();
  assert.equal(selected[0].kind, 'EXERCISE');
  const dock = StudyToolDock({
    kind: 'EXERCISE', topics: [], selected: [], count: 7, difficulty: 'HARD', error: '',
    onCount: value => selected.push(value), onDifficulty: value => selected.push(value), onBrief() {}, onClose() {},
  });
  const choices = descendants(dock, node => node.type?.name === 'Choice').map(node => node.type(node.props));
  const pressed = descendants(choices, node => node.type === 'button' && node.props['aria-pressed'] === true).map(text);
  assert.deepEqual(pressed, ['7', 'Desafiante'], 'conserva una cantidad fuera de los atajos y la dificultad elegida');
  descendants(choices[0], node => node.type === 'button' && text(node) === '15')[0].props.onClick();
  descendants(choices[1], node => node.type === 'button' && text(node) === 'Inicial')[0].props.onClick();
  assert.deepEqual(selected.slice(1), [15, 'EASY']);
  const items = [{ id: 'old', title: 'Luz', kind: 'QUIZ', status: 'FINALIZED' },
    { id: 'new', title: 'Luz', kind: 'QUIZ', status: 'ACTIVE', attemptNumber: 2 }];
  const creations = StudyCreationsPanel({ matchingCreations: [], matchingPractices: items, matchingPlans: [] });
  const rows = descendants(creations, node => node.type === 'button' && node.props.className === 'study-exact-creation-item');
  assert.match(text(rows[0]), /Intento 1.*Finalizada/);
  assert.match(text(rows[1]), /Intento 2.*Sin empezar/);
});

test('editar una sesión permite guardar un aviso de 15 minutos sin cambiar su horario', () => {
  const { renderStudyExamSessionEditor } = loadTsModule(study + 'practice/exam-planning/study-exam-session-editor.tsx');
  const editing = { id: 'session', minutes: 25, title: 'Repasar', startAt: '2026-12-01T18:00:00Z', reminderMinutes: null };
  let updated;
  const dialog = renderStudyExamSessionEditor({ editing, local: value => value.slice(0, 16), setEditing: value => { updated = value; } });
  const reminder = descendants(dialog, node => node.type === 'select')[0];
  reminder.props.onChange({ target: { value: '15' } });
  assert.deepEqual(updated, { ...editing, reminderMinutes: 15 });
});

test('biblioteca ofrece recuperar el plan aprobado y editar materiales propios', async () => {
  const { StudyLibrary } = componentWithPorts(study + 'ui/study-library.tsx', {});
  const material = { id: 'notes', title: 'Notas', fileId: 'notes-file', topicIds: ['topic'] };
  const folder = { id: 'folder', status: 'ACTIVE', planFileId: 'plan-file', units: [], materials: [material] };
  const view = hookView(StudyLibrary, {
    catalog: { classrooms: [] },
    detail: { folder, sources: [
      { ...material, kind: 'MATERIAL', origin: 'OWN', available: true, extension: 'pdf' },
      { id: 'shared', title: 'Apunte del aula', kind: 'MATERIAL', origin: 'CLASSROOM', available: true },
      { id: 'plan', title: 'Plan', fileId: folder.planFileId, kind: 'PLAN', origin: 'OWN', available: true, extension: 'pdf' },
    ] },
  });
  try {
    await view.flush();
    assert.ok(button(view.tree, 'Editar Notas'));
    assert.equal(button(view.tree, 'Editar Apunte del aula'), undefined);
    button(view.tree, 'Plan de estudio').props.onClick();
    await view.flush();
    assert.ok(button(view.tree, 'Abrir plan'));
    const download = descendants(view.tree, node => node.type === 'a' && text(node) === 'Descargar plan')[0];
    assert.equal(download.props.href, '/api/v1/study-folders/folder/uploads/plan-file/file?mode=download');
  } finally {
    view.close();
  }
});

test('la colección busca por nombre o materia entre todas las secciones y permite abrir una carpeta archivada (ES-7)', async () => {
  const { StudyCollectionView } = componentWithPorts(study + 'folders/study-folder-collection.tsx', {});
  const entered = [];
  const view = hookView(StudyCollectionView, {
    catalog: {
      classrooms: [{ id: 'aula', name: 'Aula de arte' }],
      items: [
        { id: 'art', name: 'Cuaderno', subject: 'Arte', status: 'ACTIVE', academicYear: 2026, linkedClassroomId: 'aula' },
        { id: 'math', name: 'Matemática', status: 'ACTIVE', academicYear: 2025 },
        { id: 'archived', name: 'Archivo de Arte', status: 'ARCHIVED', academicYear: 2026, linkedClassroomId: 'aula' },
      ],
    },
    onEnter: id => entered.push(id),
  });
  // Cada tarjeta se dibuja aparte: se evalúa para leer su botón.
  const cards = () => descendants(view.tree, node => node.type?.name === 'TarjetaCarpeta').map(node => node.type(node.props));
  try {
    await view.flush();
    assert.deepEqual(cards().map(card => card.props['aria-label']), ['Abrir Cuaderno', 'Abrir Matemática', 'Abrir Archivo de Arte (archivada)']);
    const archive = descendants(view.tree, node => node.type === 'details')[0];
    assert.equal(archive.props.open, undefined, 'las archivadas quedan plegadas al final');
    const query = descendants(view.tree, node => node.type === 'input' && node.props.type === 'search')[0];
    query.props.onChange({ target: { value: 'arte' } });
    await view.flush();
    assert.deepEqual(cards().map(card => card.props['aria-label']), ['Abrir Cuaderno', 'Abrir Archivo de Arte (archivada)']);
    assert.equal(descendants(view.tree, node => node.type === 'details')[0].props.open, true, 'con una búsqueda se despliegan');
    cards()[1].props.onClick();
    assert.deepEqual(entered, ['archived']);
  } finally {
    view.close();
  }
});

test('una explicación conserva su versión guardada y ofrece una ilustración de la carpeta para el PDF', async () => {
  const { StudyDocumentEditor } = componentWithPorts(study + 'creations/study-creation-editor.tsx', {});
  const markdown = '# Mitosis\n\n## Ponete a prueba\n¿Qué ocurre en anafase?\n\n## Respuesta\nSe separan las cromátidas hermanas.';
  const availableIllustrations = [{ url: '/api/v1/study-folders/folder/images/image', caption: 'Mitosis' }];
  const view = hookView(StudyDocumentEditor, {
    creation: { id: 'explanation', title: 'Mitosis', markdown, kind: 'EXPLANATION' },
    availableIllustrations,
  });
  try {
    await view.flush();
    const [downloads] = descendants(view.tree, node => node.type?.name === 'DocumentDownloads');
    assert.deepEqual(downloads.props, { title: 'Mitosis', markdown, kind: 'Explicación', illustrations: undefined, availableIllustrations });
    const [reader] = descendants(view.tree, node => node.type?.name === 'DocumentReader');
    assert.equal(reader.props.explanation, true);
    assert.equal(reader.props.markdown, markdown);
  } finally {
    view.close();
  }
});

test('sin enlace, el asistente deja elegida la única aula disponible y no una archivada', async () => {
  const { StudyWizard } = componentWithPorts(study + 'folders/study-folder-wizard.tsx', {
    '../api.ts': { createStudyClient: () => ({ create: async () => assert.fail('abrir el asistente no crea un borrador') }) },
  });
  const previousWindow = globalThis.window;
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  try {
    for (const [classrooms, expected] of [
      [[{ id: 'room-id', name: 'Fotografía', academicYear: 2026 }], true],
      [[{ id: 'room-id', name: 'Fotografía', academicYear: 2026 }, { id: 'old', name: 'Historia', academicYear: 2025, archived: true }], true],
      [[{ id: 'a', name: 'A', academicYear: 2026 }, { id: 'b', name: 'B', academicYear: 2026 }], false],
    ]) {
      const view = hookView(StudyWizard, { catalog: { classrooms }, onClose() {}, onCreated() {} });
      try {
        await view.flush();
        const fields = descendants(view.tree, node => node.type === 'input');
        fields[0].props.onChange({ target: { value: 'Mi carpeta' } });
        fields[1].props.onChange({ target: { value: 'Fotografía' } });
        await view.flush();
        descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} });
        await view.flush();
        const origin = descendants(view.tree, node => node.type === 'input' && node.props.name === 'study-origin' && node.props.checked);
        assert.equal(origin[0]?.props.value === 'classroom', expected, `${classrooms.length} aulas`);
        if (expected) assert.equal(descendants(view.tree, node => node.type === 'input' && node.props.name === 'study-classroom' && node.props.checked)[0].props['aria-label'], 'Fotografía');
      } finally {
        view.close();
      }
    }
  } finally {
    globalThis.window = previousWindow;
  }
});

test('F1: el panel de práctica elige tipos y modo de corrección, y el pedido los lleva sólo en prácticas', () => {
  const { StudyToolDock } = loadTsModule(study + 'tools/study-tool-dock.tsx');
  const { studyGenerationData } = loadTsModule(study + 'model/study-transitions.ts');
  const { toggleStudyQuestionType, studyEffectiveCorrectionMode } = loadTsModule(study + 'model/study-practice-options.ts');
  const events = [];
  const props = { topics: [], selected: [], count: 20, difficulty: 'ADAPTIVE', error: '', onCount() {}, onDifficulty() {}, onBrief() {}, onClose() {},
    questionTypes: ['TRUE_FALSE'], onQuestionTypes: value => events.push(['types', value]), onCorrectionMode: value => events.push(['mode', value]) };
  const dock = StudyToolDock({ ...props, kind: 'EXERCISE' });
  const fields = [...descendants(dock, node => node.type?.name === 'Choice').map(node => node.type(node.props)),
    ...descendants(dock, node => node.type?.name === 'QuestionTypes').map(node => node.type(node.props))];
  const pressed = descendants(fields, node => node.type === 'button' && node.props['aria-pressed'] === true).map(text);
  assert.deepEqual(pressed, ['20', 'Adaptativa', 'Al final', 'Verdadero o falso']);
  descendants(fields, node => node.type === 'button' && text(node) === 'Desarrollo extenso')[0].props.onClick();
  descendants(fields, node => node.type === 'button' && text(node) === 'Verdadero o falso')[0].props.onClick();
  descendants(fields, node => node.type === 'button' && text(node) === 'Al momento')[0].props.onClick();
  assert.deepEqual(events, [['types', ['TRUE_FALSE', 'DEVELOPMENT_LONG']], ['types', undefined], ['mode', 'IMMEDIATE']]);
  // El simulacro se corrige siempre al final: no ofrece el selector.
  const exam = StudyToolDock({ ...props, kind: 'MOCK_EXAM' });
  assert.equal(descendants(exam, node => node.type?.name === 'Choice' && node.props.label === 'Corrección').length, 0);
  assert.equal(studyEffectiveCorrectionMode('MOCK_EXAM', 'IMMEDIATE'), 'END');
  assert.equal(studyEffectiveCorrectionMode('QUIZ'), 'IMMEDIATE');
  assert.deepEqual(toggleStudyQuestionType(undefined, 'MULTIPLE'), ['MULTIPLE']);
  const choice = { questionTypes: ['TRUE_FALSE'], correctionMode: 'IMMEDIATE' };
  assert.deepEqual(studyGenerationData('EXERCISE', 'Practicar', ['t1'], 10, 'ADAPTIVE', choice),
    { kind: 'EXERCISE', topicIds: ['t1'], questionCount: 10, difficulty: 'ADAPTIVE', questionTypes: ['TRUE_FALSE'], correctionMode: 'IMMEDIATE', message: 'Practicar' });
  assert.deepEqual(studyGenerationData('MOCK_EXAM', '', ['t1'], 10, 'HARD', choice),
    { kind: 'MOCK_EXAM', topicIds: ['t1'], questionCount: 10, difficulty: 'HARD', questionTypes: ['TRUE_FALSE'] });
  assert.deepEqual(studyGenerationData('NOTE', '', ['t1'], 10, 'ADAPTIVE', choice), { kind: 'NOTE', topicIds: ['t1'], questionCount: 10, difficulty: 'MEDIUM' });
});
