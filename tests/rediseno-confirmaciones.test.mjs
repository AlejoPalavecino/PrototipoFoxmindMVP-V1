// Hallazgo H9 de la auditoría del frontend: las confirmaciones usan `Dialogo`, no `window.confirm`, y quien cancela
// conserva todo lo que tenía. Las reglas de cada pantalla siguen en sus propias pruebas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { day, privateEvent, zone } from './agenda-event-form-helpers.test.mjs';

const { EditorEvento } = loadTsModule('apps/web/src/features/agenda/event-editor/EditorEvento.tsx');
const { studyPracticeNextSteps } = loadTsModule('apps/web/src/features/study/practice/study-practice-next-steps.ts');

const git = (...args) => { const out = spawnSync('git', args, { encoding: 'utf8' }); assert.ok(out.status === 0 || out.status === 1, out.stderr); return out.stdout.trim(); };
const text = node => Array.isArray(node) ? node.map(text).join('') : typeof node === 'string' || typeof node === 'number' ? String(node)
  : node?.props ? text(node.props.children) : '';
const boton = (view, label) => {
  const encontrado = descendants(view.tree, node => (node.type === 'button' || node.type?.name === 'Boton') && text(node.props.children) === label)[0];
  assert.ok(encontrado, `Falta el botón «${label}»`);
  return encontrado;
};

test('ninguna pantalla usa window.confirm', () => {
  assert.equal(git('grep', '-n', 'window.confirm', '--', 'apps'), '');
});

test('el Dialog anterior se retiró: ninguna pantalla lo importa ni feedback.tsx lo exporta', () => {
  assert.equal(git('grep', '-nE', 'export function Dialog\\(|import \\{[^}]*\\bDialog\\b[^}]*\\} from .*feedback', '--', 'apps'), '');
  assert.equal(git('grep', '-nE', '<Dialog[ >]', '--', 'apps'), '');
});

async function editarSerie(replace) {
  const view = hookView(EditorEvento, { api: { replace }, event: privateEvent({ repeat: { kind: 'DAILY', untilDate: '2026-10-28' } }), day, zone, onSaved() {}, onClose() {} });
  await view.flush();
  descendants(view.tree, node => node.type?.name === 'CamposEvento')[0].props.onChange({ ...descendants(view.tree, node => node.type?.name === 'CamposEvento')[0].props.draft, title: 'Mis cambios' });
  await view.flush();
  descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} });
  await view.flush();
  return view;
}
const pregunta = view => descendants(view.tree, node => node.type?.name === 'Dialogo' && node.props.titulo === '¿Querés continuar?')[0];

test('guardar sobre una serie pregunta con un diálogo; «Seguir editando» no escribe y conserva los cambios', async () => {
  const escrituras = [];
  const view = await editarSerie(async (...args) => { escrituras.push(args); return privateEvent(); });
  try {
    assert.match(text(pregunta(view).props.children), /afecta toda la serie, incluidas las fechas pasadas\. ¿Continuar\?/);
    boton({ tree: pregunta(view).props.pie }, 'Seguir editando').props.onClick();
    await view.flush();
    assert.equal(pregunta(view), undefined, 'el diálogo se cierra');
    assert.deepEqual(escrituras, [], 'cancelar no escribe');
    assert.equal(descendants(view.tree, node => node.type?.name === 'CamposEvento')[0].props.draft.title, 'Mis cambios');
  } finally { view.close(); }
});

test('guardar sobre una serie y confirmar escribe una sola vez', async () => {
  const escrituras = [];
  const view = await editarSerie(async (...args) => { escrituras.push(args); return privateEvent(); });
  try {
    boton({ tree: pregunta(view).props.pie }, 'Continuar').props.onClick();
    await view.flush();
    assert.equal(escrituras.length, 1);
  } finally { view.close(); }
});

test('los pasos del informe de práctica corren al cerrar de inmediato o recién cuando se confirma el descarte', () => {
  const eventos = [], pendientes = [];
  const base = { known: [{ id: 't1' }], select: ids => eventos.push(['select', ids]), chooseTool: tool => eventos.push(['tool', tool.kind]), choose() {}, plan() {} };
  studyPracticeNextSteps({ ...base, close: despues => { pendientes.push(despues); return false; } }).onReviewTopic('t1');
  assert.deepEqual(eventos, [], 'con confirmación pendiente no se hace nada todavía');
  pendientes[0]();
  assert.deepEqual(eventos, [['select', ['t1']], ['tool', 'EXPLANATION']], 'al confirmar, sigue el paso pedido');
  eventos.length = 0;
  studyPracticeNextSteps({ ...base, close: () => true }).onReviewTopic('t1');
  assert.deepEqual(eventos, [['select', ['t1']], ['tool', 'EXPLANATION']], 'si ya cerró, sigue enseguida');
});
