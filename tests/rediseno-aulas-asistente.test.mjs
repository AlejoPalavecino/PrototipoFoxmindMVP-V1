// Corte 5 del rediseño, parte 5h: el asistente para crear un aula con el diseño nuevo. Conserva sus reglas (AU-3): el
// riel deja ir a un paso ya alcanzado, pero saltar hacia adelante exige que los pasos intermedios sigan siendo válidos.
// Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wizard, advance, button, nodes, text, manualPlan, editStructuredPlan } from './helpers/wizard-reference/component-harness.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

const paso = f => nodes(f.view, n => n.type === 'form')[0].props['data-wizard-step'];
const riel = f => nodes(f.view, n => n.type === 'ol' && n.props['aria-label'] === 'Pasos para crear el aula')[0];
const pasoDelRiel = (f, nombre) => descendants(riel(f), n => n.type === 'button' && text(n).includes(nombre))[0];

test('el riel marca el paso actual, los alcanzados y deja ir hacia adelante a un paso ya alcanzado', async () => {
  const f = await wizard();
  try {
    assert.equal(riel(f).props.children.length, 4);
    assert.equal(pasoDelRiel(f, 'El programa').props.disabled, true, 'un paso no alcanzado no se abre');
    await manualPlan(f);
    assert.equal(paso(f), 2);
    assert.equal(pasoDelRiel(f, 'El recorrido').props['aria-current'], 'step');
    pasoDelRiel(f, 'Tu aula').props.onClick(); await f.view.flush();
    assert.equal(paso(f), 0, 'vuelve a un paso anterior');
    assert.equal(pasoDelRiel(f, 'Todo listo').props.disabled, true, 'Todo listo todavía no se alcanzó');
    const recorrido = pasoDelRiel(f, 'El recorrido');
    assert.equal(recorrido.props.disabled, false, 'vuelve hacia adelante al paso más lejano alcanzado');
    recorrido.props.onClick(); await f.view.flush();
    assert.equal(paso(f), 2);
    assert.match(text(f.view.tree), /Un recorrido que invita a aprender/);
  } finally { f.close(); }
});

test('saltar hacia adelante no esquiva las reglas: un dato o un plan inválido cierran el salto', async () => {
  const f = await wizard();
  try {
    await manualPlan(f);
    await editStructuredPlan(f.view, [{ name: 'Luz', topics: [{ name: 'Exposición' }] }]);
    await advance(f.view);
    assert.equal(paso(f), 3);
    pasoDelRiel(f, 'El recorrido').props.onClick(); await f.view.flush();
    await editStructuredPlan(f.view, [{ name: '', topics: [{ name: 'Exposición' }] }]);
    assert.equal(pasoDelRiel(f, 'Todo listo').props.disabled, true, 'un plan incompleto no salta a la revisión');
    await editStructuredPlan(f.view, [{ name: 'Luz', topics: [{ name: 'Exposición' }] }]);
    assert.equal(pasoDelRiel(f, 'Todo listo').props.disabled, false);
    pasoDelRiel(f, 'Tu aula').props.onClick(); await f.view.flush();
    nodes(f.view, n => n.type === 'input' && n.props.placeholder === 'Por ejemplo: Fotografía y luz')[0].props.onChange({ target: { value: '' } });
    await f.view.flush();
    for (const nombre of ['El programa', 'El recorrido', 'Todo listo']) assert.equal(pasoDelRiel(f, nombre).props.disabled, true, `sin nombre no salta a ${nombre}`);
    assert.deepEqual(f.published, []);
  } finally { f.close(); }
});

test('el asistente usa el diseño nuevo y guarda o sale con los botones de siempre', async () => {
  const f = await wizard();
  try {
    const ventana = nodes(f.view, n => n.props?.title === 'Crear un aula')[0];
    assert.match(ventana.props.className, /\bfmr-asist\b/);
    assert.match(text(f.view.tree), /Paso 1 de 4/);
    assert.ok(button(f.view, 'Guardar y salir'));
    assert.equal(button(f.view, 'Atrás'), undefined, 'el primer paso no vuelve');
    button(f.view, 'Guardar y salir').props.onClick(); await f.view.flush();
    assert.deepEqual(f.exits, [true]);
  } finally { f.close(); }
});

test('Mis aulas abre el asistente en el menú nuevo y la hoja respeta la capa del rediseño', () => {
  const app = fs.readFileSync('apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx', 'utf8');
  assert.match(app, /if \(rediseno && draft\) return <ArmazonRediseno/);
  assert.doesNotMatch(app, /id="foxmind-product" className="fm3d-theme"/, 'el asistente ya no usa el tema anterior');
  assert.match(app, /onEnterClassroom\(id, 'settings'\)/);
  const hoja = fs.readFileSync('apps/web/src/features/classrooms/styles/rediseno/asistente.css', 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '');
  const selectores = [...hoja.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map(m => m[2].trim()).filter(Boolean);
  assert.ok(selectores.length > 40);
  for (const selector of selectores) for (const parte of selector.split(/,(?![^(]*\))/)) assert.match(parte.trim(), /^\.fmr /, parte);
  assert.deepEqual([...new Set([...hoja.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]).filter(v => !v.startsWith('--fmr-')))], []);
  assert.doesNotMatch(hoja, /outline:\s*none/);
  assert.match(fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /@import "\.\.\/\.\.\/\.\.\/features\/classrooms\/styles\/rediseno\/asistente\.css";/);
});
