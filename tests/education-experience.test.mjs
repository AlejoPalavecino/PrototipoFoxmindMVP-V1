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
    const pedido = hookView(fields.type, fields.props);
    await pedido.flush();
    assert.equal(descendants(pedido.tree, n => n.props?.hidden).length, 0, 'todo el pedido está a la vista');
    assert.deepEqual(descendants(pedido.tree, n => ['ActivityTypeChoice', 'ActivityAssignment', 'FuentesElegibles'].includes(n.type?.name)).map(n => n.type.name),
      ['ActivityTypeChoice', 'ActivityAssignment', 'FuentesElegibles']);
    assert.match(text(pedido.tree), /Materiales de la biblioteca.*Instrucciones para Foxy.*Cuántas consignas.*Sobre tu grupo/);
    pedido.close();
    const generate = descendants(form, n => n.type?.name === 'Boton' && /Generar con Foxy/.test(text(n)))[0];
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
      const generate = descendants(view.tree, n => n.type?.name === 'Boton' && /Generar con Foxy/.test(text(n)))[0];
      assert.equal(generate.props.disabled, props.disabled);
      if (error) {
        const alert = descendants(view.tree, n => n.type?.name === 'Nota' && n.props.tono === 'error')[0];
        assert.match(text(alert), error);
      }
    } finally { view.close(); }
  }
});

test('El pedido a Foxy ofrece ideas, dificultad y duración sin perder una duración propia', async () => {
  const { ActivityGenerationForm } = loadTsModule('apps/web/src/features/activity-authoring/generation/ActivityGenerationForm.tsx');
  const changes = [], view = hookView(ActivityGenerationForm, { room, value: { ...value, durationMinutes: 55, sourceIds: ['s'] }, disabled: false, update: next => changes.push(next),
    sources: [{ sourceId: 's', title: 'Guía', extension: 'docx', available: true, unitId: 'unit' }, { sourceId: 'x', title: 'Foto', extension: 'png', available: false, reason: 'UNSUPPORTED_FORMAT' }] });
  try {
    await view.flush();
    assert.equal(view.tree.props.disabled, false);
    const [dificultad, duracion] = descendants(view.tree, n => n.type?.name === 'Pildoras');
    assert.equal(dificultad.props.valor, 'INTERMEDIATE');
    assert.equal(duracion.props.valor, 'otra', 'una duración que no está en la lista se conserva como «Otra duración»');
    duracion.props.onElegir('20');
    assert.equal(changes.at(-1).durationMinutes, 20);
    descendants(view.tree, n => n.type?.name === 'Boton' && text(n) === 'Explicar con sus palabras')[0].props.onClick();
    assert.equal(changes.at(-1).teacherBrief, `${value.teacherBrief} Explicar con sus palabras.`, 'la idea se suma, no reemplaza');
    const fuentes = descendants(view.tree, n => n.type?.name === 'FuentesElegibles')[0].props;
    assert.equal(fuentes.maximo, 6);
    assert.equal(fuentes.fuentes[1].motivo, 'Foxy no lo puede leer');
    descendants(view.tree, n => n.type?.name === 'Marca')[0].props.onChange({ target: { checked: true } });
    assert.deepEqual(changes.at(-1).acknowledgedWarnings, ['DOCX_IMAGES_OMITTED'], 'un Word pide aceptar que no se leen sus imágenes');
  } finally { view.close(); }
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
    const reviewButton = () => descendants(view.tree, n => n.type === 'button' && n.props['aria-label'] === 'Corregir · Intento 1')[0];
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
 try{await view.flush();descendants(view.tree,n=>n.type==='button'&&n.props['aria-label']==='Abrir Práctica')[0].props.onClick();await view.flush();const detail=descendants(view.tree,n=>n.type?.name==='AttemptHistory')[0];assert.equal(descendants(detail.props.actions,n=>n.type==='button'&&n.props['aria-label']==='Editar actividad').length,1);const menu=descendants(detail.props.actions,n=>n.type?.name==='Menu')[0];assert.equal(menu.props.label,'Más opciones de la actividad');assert.ok(JSON.stringify(menu.props.items??menu.props.children,(k,v)=>k==='_owner'?undefined:v).includes('Retirar actividad'));assert.equal(detail.props.activityPreview,activity);}finally{view.close();}
});
