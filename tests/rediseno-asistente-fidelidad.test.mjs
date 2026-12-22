// Corte 9 de la revisión de fidelidad: el editor del recorrido y el análisis del programa como la maqueta. Las unidades
// se pliegan con su número, muestran cuántos temas tienen y se pueden subir o bajar; Enter agrega el tema siguiente; el
// análisis ocupa el lugar del asistente con Foxy y las etapas sobre el sendero. Se conservan las reglas (AU-3) y los
// límites de 100 temas por unidad y 500 en total. Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wizard, advance, button, nodes, text, manualPlan, editStructuredPlan, readStructuredPlan } from './helpers/wizard-reference/component-harness.mjs';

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

test('la subida y el análisis van dentro del paso, con el riel a la vista y las etapas reales (FX-5)', async () => {
  const f = await wizard({ extractionState: { view: { id: 'job', planFileId: 'approved', state: 'QUEUED' } } });
  try {
    await advance(f.view);
    nodes(f.view, n => n.type === 'input' && n.props.name === 'plan-method' && n.props.value === 'ai')[0].props.onChange(); await f.view.flush();
    assert.ok(button(f.view, 'Analizar con Foxy'), 'con Foxy elegida, la acción lo dice');
    await advance(f.view);
    assert.match(text(f.view.tree), /Foxy está leyendo tu programa/);
    const riel = nodes(f.view, n => n.type === 'ol' && n.props['aria-label'] === 'Pasos para crear el aula')[0];
    assert.ok(nodes({ tree: riel }, n => n.type === 'button').every(n => n.props.disabled), 'el riel queda a la vista, bloqueado');
    const etapas = nodes(f.view, n => n.type === 'li' && n.props['aria-current'] === 'step');
    assert.deepEqual(etapas.map(text), ['Esperando el análisis'], 'la etapa es la que informó el servidor');
  } finally { f.close(); }
  assert.doesNotMatch(css, /fmr-asist-proc/, 'la ventana aparte se retiró');
  assert.doesNotMatch(css, /outline: (?:0|none)/);
});

test('la revisión muestra cada decisión en su fila, con la acción para volver a cambiarla', async () => {
  const f = await wizard();
  try {
    await manualPlan(f);
    await editStructuredPlan(f.view, [{ name: 'Números', topics: [{ name: 'Fracciones' }, { name: 'Decimales' }] }]);
    await advance(f.view);
    const filas = nodes(f.view, n => n.type === 'dt').map(text);
    assert.deepEqual(filas, ['Aula', 'Punto de partida', 'Recorrido', 'Al crearla']);
    assert.match(text(f.view.tree), /1 unidad · 2 temas/);
    assert.match(text(f.view.tree), /Te damos un código para invitar a tu grupo/);
    button(f.view, 'Cambiar el programa').props.onClick(); await f.view.flush();
    assert.match(text(f.view.tree), /Todo empieza con tu programa/);
  } finally { f.close(); }
});
