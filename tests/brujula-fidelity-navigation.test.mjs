import { authoringFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHomeTarget } from '../src/core/domain/home/target.ts';
import { homeClassroomTab } from '../apps/web/src/application/workflows/classroom-workspace/classroom-home-target.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

test('los accesos del alumno abren exactamente la sección autorizada del aula', () => {
  for (const section of ['plan', 'library', 'progress', 'wall', 'members']) {
    const target = { kind: 'classroom', classroomId: '11111111-1111-4111-8111-111111111111', section };
    assert.deepEqual(parseHomeTarget(target), target);
    assert.equal(homeClassroomTab(target), section);
  }
  for (const section of ['settings', 'history', 'unknown']) {
    assert.throws(() => parseHomeTarget({ kind: 'classroom', classroomId: '11111111-1111-4111-8111-111111111111', section }));
  }
});

test('autoría manual requiere revisión y confirmación explícita antes de asignar', async () => {
  const { ActivityAuthoring } = loadTsModule('apps/web/src/features/activity-authoring/drafting/ActivityAuthoring.tsx');
  const calls = [];
  const activity = { id: 'a', title: 'Trabajo', type: 'ASSIGNMENT', status: 'DRAFT', questions: [], instructionFiles: [], materials: [], topicIds: ['t'], unitId:'u',objective:'Explicar conceptos',instructions:'Resolver',evaluationRubric:[{name:'Evidencia',description:'Explica',weight:100}], allowLate: false, locked: false, attachmentRequired: false };
  const view = hookView(ActivityAuthoring, authoringFixtureProps('ActivityAuthoring', { api: { call: async (...args) => { calls.push(args); return { revision: '2' }; } }, room: { id: 'r', name: 'Aula', timezone: 'UTC', units: [{id:'u',name:'Unidad',topics:[{id:'t',name:'Tema'}]}], archived: false }, data: { activity, revision: '1' }, materials: [], onSaved: async () => {}, onClose() {} }));
  const text = value => typeof value === 'string' ? value : Array.isArray(value) ? value.map(text).join(' ') : text(value?.props?.children ?? '');
  try {
    await view.flush();
    const steps = descendants(view.tree, node => node.type === 'ol' && node.props['aria-label'] === 'Etapas de edición')[0];
    assert.equal(descendants(steps, node => node.type === 'li').length, 2);
    assert.match(text(steps), /La actividad.*Corrección y entrega/);
    const choose = async label => {
      const button = descendants(view.tree, node => (node.type === 'button' || node.type?.name === 'Boton') && text(node).trim() === label)[0];
      assert.ok(button, label);
      assert.equal(Boolean(button.props.disabled), false, label);
      button.props.onClick();
      await view.flush();
    };
    assert.ok(descendants(view.tree, node => node.type === 'fieldset' && node.props['aria-label'] === 'Consigna').length);
    await choose('Continuar');
    assert.ok(descendants(view.tree, node => node.type === 'fieldset' && node.props['aria-label'] === 'Plazo de entrega').length);
    await choose('Ver cómo la va a ver tu grupo');
    assert.ok(descendants(view.tree, node => node.props?.['aria-label'] === 'Revisión del borrador').length);
    assert.equal(calls.length, 0);
    await choose('Listo');
    await choose('Publicar actividad');
    assert.equal(calls.length, 0);
    await choose('Asignar al aula');
    assert.deepEqual(calls.map(call=>call[2].operation.action),['save','publish']);
    assert.equal(calls.at(-1)[2].operation.id,'a');
  } finally { view.close(); }
});

test('Continuar borrador abre el editor y los contenidos publicados o archivados siguen en consulta', async () => {
  const { Activities } = loadTsModule('apps/web/src/application/workflows/activity-session/Activities.tsx');
  for (const [status, archived] of [['DRAFT', false], ['PUBLISHED', false], ['DRAFT', true]]) {
    const calls = [];
    const data = { activity: { id: 'a', status }, revision: 'r' };
    const view = hookView(Activities, { room: { id: 'r', role: 'teacher', archived, units: [] }, target: { kind: 'activity', classroomId: 'r', activityId: 'a' }, reload: async () => {}, api: { call: async (...args) => {
      calls.push(args); return args[0].endsWith('/preview') ? data : args[0].endsWith('/library') ? [] : { activities: [] };
    } } });
    try {
      await view.flush();
      const editable = status === 'DRAFT' && !archived;
      assert.equal(descendants(view.tree, node => node.type?.name === 'ActivityAuthoring').length, editable ? 1 : 0);
      const history=descendants(view.tree, node => node.type?.name === 'AttemptHistory');
      assert.equal(history.length, editable ? 0 : 1);
      if(!editable)assert.equal(history[0].props.activityPreview,data.activity);
      assert.ok(calls.every(call => call[1] === 'GET'));
    } finally { view.close(); }
  }
});

test('el asistente conserva el tema del Plan en su unidad para la autoría manual y con Foxy', async () => {
  const { Activities } = loadTsModule('apps/web/src/application/workflows/activity-session/Activities.tsx');
  const context = { unitId: 'u', topicIds: ['t'] };
  const room = { id: 'r', name: 'Aula', role: 'teacher', archived: false, revision: 'v', timezone: 'UTC', units: [
    { id: 'other', name: 'Otra unidad', topics: [{ id: 'other-topic', name: 'Otro tema' }] },
    { id: 'u', name: 'Unidad del Plan', topics: [{ id: 't', name: 'Tema del Plan' }, { id: 'sibling', name: 'Tema vecino' }] },
  ] };
  const text = node => typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join(' ') : text(node?.props?.children ?? '');
  for (const method of ['Manualmente', 'Con ayuda de Foxy']) {
    const isAI = method === 'Con ayuda de Foxy';
    const calls = [];
    const activities = hookView(Activities, { room, creationContext: context, reload: async () => {}, api: { call: async (...args) => {
      calls.push(args);
      return args[0].endsWith('/library') ? [] : { activities: [] };
    } } });
    let editor;
    try {
      await activities.flush();
      // 7a.3b: el contexto abre «Nueva actividad»; los dos caminos conservan el tema del Plan.
      const path = descendants(activities.tree, node => node.type === 'button' &&
        descendants(node, item => item.type === 'strong' && text(item) === (isAI ? 'Crear con Foxy' : 'Crear a mano')).length)[0];
      assert.ok(path, method);
      path.props.onClick();
      await activities.flush();
      if (isAI) {
        const generation = descendants(activities.tree, node => node.type?.name === 'ActivityGeneration')[0];
        assert.ok(generation);
        assert.deepEqual(generation.props.creationContext, context, 'Foxy recibe el tema del Plan sin ampliarlo a la unidad');
        assert.equal(generation.props.initialRequest, undefined, 'elegir Foxy no genera todavía');
        assert.ok(calls.every(call => call[1] === 'GET'));
        continue;
      }
      const authoring = descendants(activities.tree, node => node.type?.name === 'ActivityAuthoring')[0];
      assert.ok(authoring, 'Crear a mano abre el editor con el contexto');
      assert.deepEqual(authoring.props.creationContext, context);
      editor = hookView(authoring.type, authoring.props);
      await editor.flush();
      const assignment = descendants(editor.tree, node => node.type?.name === 'ActivityAssignment')[0];
      assert.ok(assignment);
      const bloque = hookView(assignment.type, assignment.props);
      let scope;
      try {
        await bloque.flush();
        // Corte 7 de fidelidad: los temas se eligen en el panel «Elegí los temas», que se abre desde el bloque.
        const elegir = descendants(bloque.tree, node => (node.type === 'button' || node.type?.name === 'Boton') && /^(Elegir|Cambiar) temas$/.test(text(node).trim()))[0];
        assert.ok(elegir); elegir.props.onClick(); await bloque.flush();
        const panel = descendants(bloque.tree, node => node.type?.name === 'ElegirTemas')[0];
        assert.ok(panel);
        scope = hookView(panel.type, panel.props);
        await scope.flush();
        const unit = descendants(scope.tree, node => node.type === 'fieldset' && node.key === context.unitId)[0];
        assert.ok(unit);
        assert.equal(text(descendants(unit, node => node.type === 'strong')[0]), 'Unidad del Plan');
        assert.deepEqual(descendants(unit, node => node.type === 'label' && String(node.props.className).includes('parity-compose-option')).map(label => [
          text(label).trim(), descendants(label, node => node.type === 'input')[0].props.checked,
        ]), [['Tema del Plan', true], ['Tema vecino', false]]);
        assert.equal(descendants(scope.tree, node => node.type === 'input' && node.props.checked).length, 1);
      } finally { scope?.close(); bloque.close(); }

      const type = descendants(editor.tree, node => node.type?.name === 'ActivityTypeChoice')[0];
      assert.ok(type);
      type.props.update('ASSIGNMENT');
      await editor.flush();
      assert.equal(descendants(activities.tree, node => node.type?.name === 'ActivityGeneration').length, 0);
      const retained = descendants(editor.tree, node => node.type?.name === 'ActivityAssignment')[0];
      assert.deepEqual(retained.props.value.topicIds, context.topicIds);
      assert.deepEqual(retained.props.value.unitIds, []);
      assert.ok(calls.every(call => call[1] === 'GET'), 'la navegación no guarda ni publica la actividad');
    } finally { editor?.close(); activities.close(); }
  }
});
