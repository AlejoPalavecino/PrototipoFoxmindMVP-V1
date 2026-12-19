import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join(' ') : text(node?.props?.children ?? '');
const room = { role: 'teacher', archived: false, units: [{ id: 'unit', name: 'Números', topics: [{ id: 'topic', name: 'Fracciones' }] }] };
const value = { type: 'ASSIGNMENT', unitIds: [], topicIds: ['topic'], teacherBrief: 'Que comparen dos representaciones de una fracción.', sourceIds: [], objective: 'Comparar fracciones', groupLevel: '', context: 'Contenido docente', difficulty: 'INTERMEDIATE', durationMinutes: 40, counts: { assignment: 3, development: 0, singleChoice: 0, multipleChoice: 0 }, acknowledgedWarnings: [] };

test('AI setup displays scope and settings and sends the unchanged request only on explicit generation', async () => {
  const { GenerationSetup } = loadTsModule("apps/web/src/features/activity-authoring/generation/GenerationSetup.tsx");
  const calls = [], view = hookView(GenerationSetup, { room, value, update() {}, sources: [], disabled: false, generate: body => calls.push(body) });
  try {
    await view.flush();
    const form = descendants(view.tree, n => n.type === 'form')[0];
    const fields = descendants(form, n => n.type?.name === 'ActivityGenerationForm')[0];
    const fieldView = fields.type(fields.props);
    const groups = descendants(fieldView, n => n.props['data-generation-step'] !== undefined);
    assert.equal(groups.length, 3);
    assert.ok(groups.every(group => !group.props.hidden && !group.props.disabled));
    assert.match(text(fieldView), /Tu idea para Foxy.*Material y nivel.*Extensión/);
    const generate = descendants(form, n => n.type === 'button' && text(n) === 'Generar propuesta')[0];
    assert.ok(generate && !generate.props.disabled);
    assert.equal(calls.length, 0);
    form.props.onSubmit({ preventDefault() {} }); await view.flush();
    assert.deepEqual(calls, [value]);
  } finally { view.close(); }
});

test('AI setup requires a topic and teacher idea, and never generates while disabled', async () => {
  const { GenerationSetup } = loadTsModule("apps/web/src/features/activity-authoring/generation/GenerationSetup.tsx");
  for (const { error, ...props } of [
    { value: { ...value, topicIds: [] }, disabled: false, error: /Elegí al menos un tema/ },
    { value: { ...value, teacherBrief: '   ' }, disabled: false, error: /Escribí una idea/ },
    { value, disabled: true },
  ]) {
    const calls = [], view = hookView(GenerationSetup, { room, update() {}, sources: [], generate: body => calls.push(body), ...props });
    try { await view.flush(); descendants(view.tree, n => n.type === 'form')[0].props.onSubmit({ preventDefault() {} }); await view.flush();
      assert.equal(calls.length, 0);
      const generate = descendants(view.tree, n => n.type === 'button' && text(n) === 'Generar propuesta')[0];
      assert.equal(generate.props.disabled, props.disabled);
      if (error) {
        const alert = descendants(view.tree, n => n.type?.name === 'Nota' && n.props.tono === 'error')[0];
        assert.match(text(alert), error);
      }
    } finally { view.close(); }
  }
});

test('Inactive AI steps are hidden and disabled so native validation targets only the current step', () => {
  const { ActivityGenerationForm } = loadTsModule("apps/web/src/features/activity-authoring/generation/ActivityGenerationForm.tsx");
  for (const step of [0, 1, 2]) {
    const tree = ActivityGenerationForm({ room, value, update() {}, sources: [], disabled: false, step });
    const groups = descendants(tree, node => node.props?.['data-generation-step'] !== undefined);
    assert.deepEqual(groups.map(group => group.props['data-generation-step']), [0, 1, 2]);
    for (const group of groups) {
      const inactive = group.props['data-generation-step'] !== step;
      assert.equal(group.props.hidden, inactive);
      if (group.type === 'fieldset') {
        assert.equal(group.props.disabled, inactive);
      } else {
        const controls = descendants(group, node => ['ActivityAssignment', 'ActivityTypeChoice'].includes(node.type?.name) ||
          ['input', 'textarea', 'select', 'button'].includes(node.type));
        assert.ok(controls.length > 0);
        assert.ok(controls.every(control => control.props.disabled === inactive));
      }
    }
  }
});

test('AI waiting describes the actual server state without a fabricated percentage or completion', async () => {
  const { AiProgress } = loadTsModule('apps/shared-ui/AiProgress.tsx');
  const { FoxyTrabajando } = loadTsModule('apps/shared-ui/rediseno/foxy-trabajando.tsx');
  for (const state of ['QUEUED', 'RUNNING', 'SENDING']) {
    const element = AiProgress({ state, task: 'activity' });
    assert.equal(element.type.name, 'FoxyTrabajando', 'la espera de IA usa el cargador único');
    const view = hookView(FoxyTrabajando, element.props);
    await view.flush();
    const tree = view.tree;
    view.close();
    assert.equal(tree.props.role, 'status'); assert.equal(tree.props['aria-live'], 'polite');
    assert.doesNotMatch(text(tree), /\d+%|completado|publicado/);
    assert.match(text(tree), /Cerrar no cancela/);
    assert.match(text(tree), state === 'QUEUED' ? /En espera/ : state === 'RUNNING' ? /Preparando tu propuesta/ : /Enviando tu solicitud/);
  }
});

test('Opening grading focuses the work area by hiding the history list and restoring it on return', async () => {
  const { AttemptHistory } = loadTsModule("apps/web/src/application/workflows/activity-session/AttemptHistory.tsx");
  const calls = [], api = { call: async (...args) => {
    calls.push(args);
    return { activity: { title: 'Actividad', zone: 'UTC', deadlineAt: null },
      attempts: [{ id: 'attempt', studentId: 'student', firstName: 'Ana', lastName: 'Prueba', currentMember: true,
        number: 1, status: 'SUBMITTED', reviewState: 'pending', gradePublished: false }] };
  } };
  const view = hookView(AttemptHistory, { api, room: { ...room, id: 'room' }, activityId: 'activity', onClose() {}, onChanged() {}, onResume() {} });
  try {
    await view.flush();
    const reviewButton = () => descendants(view.tree, n => n.type === 'button' && n.props['aria-label'] === 'Revisar entrega · Intento 1')[0];
    const history = () => descendants(view.tree, n => n.props?.className === 'fmr-act')[0];
    const editor = () => descendants(view.tree, n => n.type?.name === 'GradingEditor')[0];
    assert.equal(history().props.hidden, false);
    assert.ok(reviewButton());
    reviewButton().props.onClick(); await view.flush();
    assert.equal(history().props.hidden, true);
    assert.equal(editor()?.props.attemptId, 'attempt');
    editor().props.onClose(); await view.flush();
    assert.equal(history().props.hidden, false);
    assert.ok(reviewButton());
    assert.equal(editor(), undefined);
    assert.deepEqual(calls.map(([path, method]) => [path, method]), [['/room/activities/activity/history-submissions', 'GET']]);
  } finally { view.close(); }
});

test('Activity detail keeps permitted teacher options behind the single activity entry', async () => {
 const {Activities}=loadTsModule("apps/web/src/application/workflows/activity-session/Activities.tsx");
 const activity={id:'activity',type:'ASSIGNMENT',status:'PUBLISHED',title:'Práctica',zone:'UTC',locked:false};
 const view=hookView(Activities,{api:{call:async path=>path.endsWith('/preview')?{activity}:{activities:[activity]}},room:{...room,id:'room'},reload:async()=>{}});
 try{await view.flush();descendants(view.tree,n=>n.type==='button'&&n.props['aria-label']==='Abrir Práctica')[0].props.onClick();await view.flush();const detail=descendants(view.tree,n=>n.type?.name==='AttemptHistory')[0];assert.match(text(detail.props.actions),/Editar actividad/);assert.match(text(detail.props.actions),/Retirar actividad/);assert.equal(detail.props.activityPreview,activity);}finally{view.close();}
});
