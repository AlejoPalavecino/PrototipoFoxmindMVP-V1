// Corte 9 de la revisión de fidelidad: el editor del recorrido y el análisis del programa como la maqueta. Las unidades
// se pliegan con su número, muestran cuántos temas tienen y se pueden subir o bajar; Enter agrega el tema siguiente; el
// análisis ocupa el lugar del asistente con Foxy y las etapas sobre el sendero. Se conservan las reglas (AU-3) y los
// límites de 100 temas por unidad y 500 en total. Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wizard, button, nodes, text, manualPlan, editStructuredPlan, readStructuredPlan } from './helpers/wizard-reference/component-harness.mjs';

const css = fs.readFileSync('apps/shared-ui/rediseno/asistente.css', 'utf8');
const editor = f => nodes(f.view, n => n.props?.['data-curriculum-editor'] !== undefined)[0];

test('la barra cuenta unidades y temas, y cada unidad se pliega con su número y su cantidad de temas', async () => {
  const f = await wizard();
  try {
    await manualPlan(f);
    await editStructuredPlan(f.view, [
      { name: 'Números', topics: [{ name: 'Fracciones' }, { name: 'Decimales' }] },
      { name: 'Geometría', topics: [{ name: 'Triángulos' }] },
    ]);
    assert.match(text(editor(f)), /2 unidades · 3 temas/);
    const plegar = nodes(f.view, n => n.type === 'input' && n.props.type === 'checkbox' && /^Contraer unidad \d$/.test(n.props['aria-label'] ?? ''));
    assert.equal(plegar.length, 2, 'una casilla nativa por unidad, sin estado propio');
    assert.ok(plegar.every(n => n.props.className === 'fmr-asist-plegar'));
    const unidades = nodes(f.view, n => n.props['data-edit-unit'] !== undefined);
    assert.match(text(unidades[0]), /2 temas/);
    assert.match(text(unidades[1]), /1 tema(?!s)/);
    assert.match(text(unidades[0]), /1\.2/, 'cada tema lleva su número de unidad y de tema');
    assert.match(css, /\.fmr-asist-unidad:has\(\.fmr-asist-plegar:checked\) \.fmr-asist-temas \{ display: none; \}/);
  } finally { f.close(); }
});

test('subir y bajar cambian el orden de las unidades; la primera no sube y la última no baja', async () => {
  const f = await wizard();
  try {
    await manualPlan(f);
    await editStructuredPlan(f.view, [
      { name: 'Primera', topics: [{ name: 'A' }] },
      { name: 'Segunda', topics: [{ name: 'B' }] },
    ]);
    assert.equal(button(f.view, 'Subir unidad 1'), undefined);
    assert.equal(button(f.view, 'Bajar unidad 2'), undefined);
    button(f.view, 'Bajar unidad 1').props.onClick(); await f.view.flush();
    assert.deepEqual(readStructuredPlan(f.view).map(u => u.name), ['Segunda', 'Primera']);
    button(f.view, 'Subir unidad 2').props.onClick(); await f.view.flush();
    assert.deepEqual(readStructuredPlan(f.view).map(u => u.name), ['Primera', 'Segunda']);
  } finally { f.close(); }
});

test('Enter en un tema agrega el siguiente debajo; Mayús + Enter no', async () => {
  const f = await wizard();
  try {
    await manualPlan(f);
    await editStructuredPlan(f.view, [{ name: 'Números', topics: [{ name: 'Fracciones' }, { name: 'Decimales' }] }]);
    let prevenido = 0;
    const tema = () => nodes(f.view, n => n.props['data-edit-field'] === 'topic-0-0')[0];
    tema().props.onKeyDown({ key: 'Enter', shiftKey: true, preventDefault() { prevenido++; } }); await f.view.flush();
    assert.equal(readStructuredPlan(f.view)[0].topics.length, 2);
    tema().props.onKeyDown({ key: 'Enter', shiftKey: false, preventDefault() { prevenido++; } }); await f.view.flush();
    assert.deepEqual(readStructuredPlan(f.view)[0].topics.map(t => t.name), ['Fracciones', '', 'Decimales']);
    assert.equal(prevenido, 1);
  } finally { f.close(); }
});

test('el análisis ocupa el lugar del asistente, con Foxy en el riel y las etapas sobre el sendero', () => {
  assert.match(css, /dialog\.fmr-asist-proceso > \.fmr-capa-caja \{ display: grid; grid-template-columns: 300px minmax\(0, 1fr\);/);
  assert.match(css, /\.fmr-asist-proc ol::before \{[^}]*border-left: 3px dotted var\(--fmr-sendero\)/);
  assert.doesNotMatch(css, /outline: (?:0|none)/);
  const asistente = fs.readFileSync('apps/web/src/application/workflows/classroom-creation/ClassroomWizard.tsx', 'utf8');
  assert.match(asistente, /className="fmr-asist-foxy"[\s\S]*?claseBoton\(\{ variante: 'primario' \}\)[\s\S]*?Preparar con Foxy/);
  assert.match(asistente, /claseBoton\(\{ variante: 'plano' \}\)\} fmr-asist-manual/);
});
