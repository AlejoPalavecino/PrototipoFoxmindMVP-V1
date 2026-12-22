// Corte 7 · parte 7c: resolver una actividad como estudiante con el diseño nuevo, fuera de la isla del tema anterior.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { participationFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join('') : text(node?.props?.children ?? '');
const clases = node => String(node.props.className ?? '').split(' ');

test('el cuestionario usa la navegación, las opciones y el pie del rediseño', async () => {
  const { QuestionnaireAttempt } = loadTsModule('apps/web/src/features/participation/questionnaire/QuestionnaireAttempt.tsx');
  const view = hookView(QuestionnaireAttempt, participationFixtureProps('QuestionnaireAttempt', { classroomId: 'room', editor: { epoch: '1' },
    refresh: async () => {}, api: {},
    data: { canTransfer: true, activity: { title: 'Repaso', questions: [
      { id: 'q1', type: 'SINGLE_CHOICE', prompt: '¿Verdadero o falso?', options: [{ id: 'v', text: 'Verdadero' }, { id: 'f', text: 'Falso' }] },
      { id: 'q2', type: 'DEVELOPMENT', prompt: 'Explicá', options: [] }] },
    attempt: { id: 'attempt', number: 1, status: 'DRAFT', revision: '1', epoch: '1', answers: [] } } }));
  try {
    await view.flush();
    const nav = descendants(view.tree, node => node.type === 'nav' && node.props['aria-label'] === 'Preguntas')[0];
    assert.deepEqual(clases(nav), ['fmr-res-navegar']);
    const opciones = descendants(view.tree, node => node.type === 'label' && clases(node).includes('fmr-res-opcion'));
    assert.deepEqual(opciones.map(text), ['AVerdadero', 'BFalso']);
    const pie = descendants(view.tree, node => node.type === 'footer')[0];
    assert.ok(clases(pie).includes('fmr-res-pie'));
    const revisar = descendants(pie, node => node.type === 'button' && text(node) === 'Revisar respuestas')[0];
    revisar.props.onClick(); await view.flush();
    const repaso = descendants(view.tree, node => node.type === 'section' && node.props['aria-label'] === 'Confirmar entrega de respuestas')[0];
    assert.match(text(repaso), /Revisá antes de entregar/);
    assert.ok(descendants(repaso, node => node.type?.name === 'Nota' || /Quedan 2 preguntas sin responder/.test(text(node))).length);
    const entregar = descendants(repaso, node => node.type === 'button' && node.props['aria-label'] === 'Confirmar entrega incompleta')[0];
    assert.ok(clases(entregar).includes('fmr-btn-primario'));
    // Cada renglón del repaso vuelve a su pregunta.
    descendants(repaso, node => node.type === 'button' && node.props['aria-label'] === 'Editar la respuesta de la pregunta 2')[0].props.onClick(); await view.flush();
    assert.equal(descendants(view.tree, node => node.type === 'article')[0].props['aria-label'], 'Pregunta 2');
  } finally { view.close(); }
});

test('el trabajo práctico ofrece subir archivos y revisar la entrega con el diálogo del rediseño', async () => {
  const { PracticalAttempt } = loadTsModule('apps/web/src/features/participation/practical/PracticalAttempt.tsx');
  const view = hookView(PracticalAttempt, participationFixtureProps('PracticalAttempt', { classroomId: 'room', editor: { epoch: '1', token: 'memoria' },
    refresh: async () => {}, api: { attempt: async () => ({ revision: '2', text: 'Mi respuesta' }) },
    data: { canTransfer: true, activity: { title: 'Campo', attachmentRequired: false, zone: 'UTC' },
      attempt: { id: 'attempt', number: 1, status: 'DRAFT', revision: '1', epoch: '1', attachments: [], practicalResponse: 'Mi respuesta' } } }));
  try {
    await view.flush();
    const subir = descendants(view.tree, node => node.type === 'label' && clases(node).includes('fmr-res-subir'))[0];
    assert.ok(descendants(subir, node => node.type === 'input' && node.props['aria-label'] === 'Seleccionar archivo del trabajo').length);
    descendants(view.tree, node => node.type === 'button' && text(node) === 'Entregar trabajo')[0].props.onClick();
    await view.flush();
    const dialogo = descendants(view.tree, node => node.type?.name === 'Dialogo')[0];
    assert.equal(dialogo.props.titulo, 'Revisá antes de entregar');
    assert.ok(descendants(dialogo, node => node.type === 'button' && node.props['aria-label'] === 'Confirmar envío del trabajo').length);
  } finally { view.close(); }
});

test('la pantalla de resolver se dibuja en el lugar de Actividades con su hoja del rediseño', () => {
  const activities = readFileSync('apps/web/src/application/workflows/activity-session/Activities.tsx', 'utf8');
  assert.match(activities, /\{session \? \(\s*<div hidden=\{!active\}>\s*<AttemptSession/);
  const sesion = readFileSync('apps/web/src/application/workflows/activity-session/AttemptSession.tsx', 'utf8');
  assert.match(sesion, /className="fmr-h-b-activity-screen fmr-resolver"/);
  assert.doesNotMatch(sesion, /ActivityScreen/);
  assert.match(readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /shared-ui\/rediseno\/resolver\.css/);
  const css = readFileSync('apps/shared-ui/rediseno/resolver.css', 'utf8');
  for (const clase of ['.fmr-resolver', '.fmr-res-pie', '.fmr-res-navegar', '.fmr-res-opcion', '.fmr-res-subir', '.fmr-res-comprobante'])
    assert.ok(css.includes(clase), clase);
  for (const archivo of ['apps/web/src/features/participation/practical/PracticalAttempt.tsx', 'apps/web/src/features/participation/questionnaire/QuestionnaireAttempt.tsx'])
    assert.doesNotMatch(readFileSync(archivo, 'utf8'), /shared-ui\/feedback|Participation\.module\.css|className="primary"/, archivo);
});

// AT-23: plazo cerrado, aula archivada y actividad de sólo consulta, dentro de la pantalla de resolver.
test('AT-23 · resolver dice plazo cerrado, aula archivada y sólo consulta con EstadoVista', async () => {
  const React = (await import('react')).default;
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { AttemptSession } = loadTsModule('apps/web/src/application/workflows/activity-session/AttemptSession.tsx');
  const inicial = cambios => ({ activity: { id: 'a', title: 'TP', type: 'ASSIGNMENT', zone: 'UTC', instructions: 'x', instructionFiles: [], materials: [], questions: [] },
    expected: true, eligibilityReason: 'INITIAL_ENROLLMENT', archived: false, serverTime: '2026-10-18T12:00:00Z',
    reception: { deadlineAt: null, open: true, late: false }, canStart: true, canTransfer: false, attempt: null, ...cambios });
  const salida = cambios => renderToStaticMarkup(React.createElement(AttemptSession, { api: { call: async () => ({}), fileUrl: () => '' },
    room: { id: 'r', units: [] }, initial: inicial(cambios), onClose() {}, onChanged: async () => {} }));
  assert.match(salida({ reception: { deadlineAt: null, open: false, late: false } }), /data-estado="cerrado"[^>]*>(?:<svg.*?<\/svg>)?La recepción ya cerró/);
  assert.match(salida({ archived: true }), /data-estado="archivada"[^>]*>(?:<svg.*?<\/svg>)?Aula archivada: solo consulta/);
  assert.match(salida({ expected: false }), /data-estado="consulta"[^>]*>(?:<svg.*?<\/svg>)?Sólo consulta: esta actividad/);
  assert.doesNotMatch(salida({}), /data-estado/);
});
