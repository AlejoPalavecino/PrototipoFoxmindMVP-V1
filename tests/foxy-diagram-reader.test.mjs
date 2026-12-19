import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {componentWithPorts} from './foxmind-3d-flows-loader.test.mjs';
import {hookView} from './agenda-ui-helpers.test.mjs';
import {diagramSamples} from './helpers/diagram-samples.mjs';
import {checkPractice, diagramPractice, practiceSize} from '../src/core/domain/foxy/diagram-practice.ts';

// F4 corte 2: lector por tipo, «Ponete a prueba» y Presentar.
const reader = componentWithPorts('apps/shared-ui/typed-diagram.tsx', {});
const {InteractiveDiagram} = componentWithPorts('apps/shared-ui/interactive-diagram.tsx', {});

/** Expande los componentes sin estado del lector, como lo haría React. */
const stateless = new Set(['DiagramCanvas', 'Hit', 'Lines', 'Practice', 'DiagramDetail', 'NodeDetail']);
function expand(node) {
 if (Array.isArray(node)) return node.flatMap(expand);
 if (!React.isValidElement(node)) return [];
 if (stateless.has(node.type?.name)) return expand(node.type(node.props));
 return [node, ...expand(node.props.children)];
}
const find = (tree, predicate) => expand(tree).filter(predicate);
/** Sin expandir: para leer las props que recibe el dibujo. */
function raw(node, predicate) {
 if (Array.isArray(node)) return node.flatMap(value => raw(value, predicate));
 if (!React.isValidElement(node)) return [];
 return [...(predicate(node) ? [node] : []), ...raw(node.props.children, predicate)];
}
const text = node => renderToStaticMarkup(node);
const byLabel = (tree, label) => find(tree, n => n.props?.['aria-label'] === label)[0];
const button = (tree, label) => find(tree, n => n.type === 'button' && text(n).includes(label))[0];

test('practice hides a deterministic third of the nodes and grades by text', () => {
 const diagram = diagramSamples.TREE;
 const first = diagramPractice(diagram, 0);
 assert.deepEqual(diagramPractice(diagram, 0), first);
 assert.equal(first.slots.length, practiceSize(diagram));
 assert.equal(first.slots.length, 2);
 assert.deepEqual(first.bank, [...first.bank].sort((a, b) => a.localeCompare(b, 'es')));
 assert.deepEqual(new Set(first.bank), new Set(first.slots.map(slot => slot.answer)));
 assert.ok(first.slots.every((slot, index, all) => !index || all[index - 1].node < slot.node));
 const rounds = new Set([0, 1, 2, 3, 4, 5].map(round => JSON.stringify(diagramPractice(diagram, round).slots)));
 assert.ok(rounds.size > 1, 'otra ronda cambia los casilleros');
 const answers = first.slots.map(slot => slot.answer);
 assert.deepEqual(checkPractice(first, answers), {correct: [true, true], score: 2, complete: true});
 assert.deepEqual(checkPractice(first, [` ${answers[0].toUpperCase()} `]), {correct: [true, false], score: 1, complete: false});
 assert.equal(practiceSize({...diagramSamples.CONCEPT_MAP, nodes: diagramSamples.CONCEPT_MAP.nodes.slice(0, 2)}), 1);
});

test('comparison practice hides table cells, not columns', () => {
 const practice = diagramPractice(diagramSamples.COMPARISON, 0);
 assert.equal(practice.slots.length, 1);
 const [slot] = practice.slots;
 assert.equal(slot.node, undefined);
 assert.equal(diagramSamples.COMPARISON.criteria[slot.row].values[slot.column], slot.answer);
 assert.equal(practiceSize({...diagramSamples.COMPARISON, criteria: []}), 0);
});

test('every catalog type draws its own figure and v2 keeps the classic reader', () => {
 for (const [type, diagram] of Object.entries(diagramSamples)) {
  const html = renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram}));
  assert.match(html, /<svg/, type);
  assert.match(html, /Explorar/, type);
  assert.match(html, /Ponete a prueba/, type);
  assert.doesNotMatch(html, /Presentar/, `${type}: el estudiante no presenta`);
  for (const node of diagram.nodes) assert.ok(html.includes(node.label.split(' ')[0]), `${type}: ${node.label}`);
 }
 const timeline = renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram: diagramSamples.TIMELINE}));
 assert.match(timeline, /1810/);
 assert.match(timeline, /Hecho 1 de 3/);
 const table = renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram: diagramSamples.COMPARISON}));
 assert.match(table, /Criterio 1 de 2/);
 assert.match(table, /Tiene, de celulosa/);
 const v2 = {...diagramSamples.CONCEPT_MAP, schemaVersion: 'foxy-diagram-v2'};
 delete v2.type;
 const classic = renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram: v2}));
 assert.match(classic, /Mapa de conceptos/);
 assert.doesNotMatch(classic, /<svg[^>]*role="group"/);
 assert.match(renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram: diagramSamples.TREE, teacher: true})), /Presentar/);
});

test('explore shows explanation, example and source, relations and comparison rows', async () => {
 const view = hookView(reader.TypedDiagram, {diagram: diagramSamples.CONCEPT_MAP});
 try {
  await view.flush();
  const caption = () => text(find(view.tree, n => n.props?.['aria-live'] === 'polite')[0]);
  assert.match(caption(), /Concepto 1 de 4/);
  assert.match(caption(), /La luz del Sol/);
  assert.match(caption(), /Fuente: Apunte de óptica/);
  const node = byLabel(view.tree, 'Refracción');
  assert.equal(node.props.role, 'button');
  assert.equal(node.props.tabIndex, 0);
  let prevented = false;
  node.props.onKeyDown({key: 'Enter', preventDefault() { prevented = true; }});
  await view.flush();
  assert.ok(prevented);
  assert.equal(byLabel(view.tree, 'Refracción').props['aria-pressed'], true);
  assert.match(caption(), /Refracción: explicación breve/);
  assert.doesNotMatch(caption(), /Fuente/);
  byLabel(view.tree, 'Refracción: explica → Lentes').props.onClick();
  await view.flush();
  assert.match(caption(), /Relación/);
  assert.match(caption(), /Refracción → Lentes/);
  assert.match(caption(), /Por qué explica/);
 } finally { view.close(); }
 const table = hookView(reader.TypedDiagram, {diagram: diagramSamples.COMPARISON});
 try {
  await table.flush();
  byLabel(table.tree, 'Cloroplastos').props.onClick();
  await table.flush();
  const caption = text(find(table.tree, n => n.props?.['aria-live'] === 'polite')[0]);
  assert.match(caption, /Clave para distinguirlas/);
  assert.match(caption, /Célula vegetal.*Sí, hace fotosíntesis/s);
 } finally { table.close(); }
});

test('practice masks the slots, checks the picks and starts another round', async () => {
 const diagram = diagramSamples.TREE, view = hookView(reader.TypedDiagram, {diagram});
 try {
  await view.flush();
  const radio = label => find(view.tree, n => n.props?.role === 'radio' && text(n).includes(label))[0];
  radio('Ponete a prueba').props.onClick();
  await view.flush();
  assert.equal(radio('Ponete a prueba').props['aria-checked'], true);
  const practice = diagramPractice(diagram, 0);
  for (const slot of practice.slots) assert.equal(byLabel(view.tree, diagram.nodes[slot.node].label), undefined, 'el nodo oculto no se nombra');
  assert.match(text(find(view.tree, n => n.type === 'svg')[0]), /\? 1/);
  assert.equal(button(view.tree, 'Comprobar').props.disabled, true);
  // 10f: se toca el casillero y después la opción del banco (ya no hay listas desplegables).
  assert.equal(find(view.tree, n => n.type === 'select').length, 0);
  const bank = label => find(view.tree, n => n.type === 'button' && !n.props['aria-label'] && n.props.children === label)[0];
  bank(practice.slots[0].answer).props.onClick();
  await view.flush();
  byLabel(view.tree, 'Casillero 2: vacío').props.onClick();
  await view.flush();
  const other = practice.bank.find(option => option !== practice.slots[1].answer);
  bank(other).props.onClick();
  await view.flush();
  const form = find(view.tree, n => n.type === 'form')[0];
  form.props.onSubmit({preventDefault() {}});
  await view.flush();
  const html = text(find(view.tree, n => n.type === 'form')[0]);
  assert.match(html, /Acertaste 1 de 2/);
  assert.match(html, /Correcto/);
  assert.match(html, new RegExp(`Era: ${practice.slots[1].answer}`));
  button(view.tree, 'Otra ronda').props.onClick();
  await view.flush();
  assert.doesNotMatch(text(find(view.tree, n => n.type === 'form')[0]), /Acertaste/);
  assert.ok(byLabel(view.tree, 'Casillero 1: vacío'));
 } finally { view.close(); }
});

test('presenting steps through nodes with the keyboard and reveals only what was shown', async () => {
 const diagram = diagramSamples.PROCESS, closed = [];
 const view = hookView(reader.DiagramPresentation, {diagram, onClose: () => closed.push(true)});
 try {
  await view.flush();
  const stage = () => find(view.tree, n => n.props?.['aria-roledescription'] === 'presentación')[0];
  const canvas = () => raw(view.tree, n => n.type?.name === 'DiagramCanvas')[0];
  assert.match(text(stage()), /Paso 1 de 4/);
  assert.equal(canvas().props.shown('node', 0), true);
  assert.equal(canvas().props.shown('node', 1), false);
  const key = name => stage().props.onKeyDown({key: name, target: {}, preventDefault() {}});
  key('ArrowRight'); await view.flush();
  key('ArrowRight'); await view.flush();
  assert.match(text(stage()), /Paso 3 de 4/);
  assert.match(text(stage()), /Estómago: explicación breve/);
  key('ArrowLeft'); await view.flush();
  assert.match(text(stage()), /Paso 2 de 4/);
  key('End'); await view.flush();
  assert.equal(canvas().props.shown('node', 3), true);
  assert.equal(button(view.tree, 'Siguiente').props.disabled, true);
  key('ArrowRight'); await view.flush();
  assert.match(text(stage()), /Paso 4 de 4/);
  key('Home'); await view.flush();
  assert.match(text(stage()), /Paso 1 de 4/);
  button(view.tree, 'Salir de la presentación').props.onClick();
  assert.equal(closed.length, 1);
 } finally { view.close(); }
 const table = hookView(reader.DiagramPresentation, {diagram: diagramSamples.COMPARISON, onClose() {}});
 try {
  await table.flush();
  const canvas = raw(table.tree, n => n.type?.name === 'DiagramCanvas')[0];
  assert.equal(canvas.props.shown('row', 0), true);
  assert.equal(canvas.props.shown('row', 1), false);
  assert.match(text(table.tree), /Criterio 1 de 2/);
 } finally { table.close(); }
});

// F4 corte 3: exportación como imagen y PDF.
test('the exported text keeps every node, example, source, relation and row without markup', async () => {
 const {diagramMarkdown} = await import('../src/core/domain/foxy/diagram-text.ts');
 const map = diagramMarkdown({...diagramSamples.CONCEPT_MAP, nodes: diagramSamples.CONCEPT_MAP.nodes.map((node, index) => index ? node : {...node, label: '# Luz *visible*'}),
  challenge: {question: '¿Qué une a todo?', answer: 'La luz.'}});
 assert.match(map, /^\*\*Mapa conceptual\.\*\* Esquema de la luz\./);
 assert.match(map, /\*\*Luz visible\.\*\* /);
 assert.match(map, /- \*\*Ejemplo:\*\* La luz del Sol\./);
 assert.match(map, /- \*\*Fuente:\*\* Apunte de óptica/);
 assert.match(map, /## Relaciones\n\n- \*\*Luz visible\*\* puede sufrir \*\*Reflexión\*\*: Por qué puede sufrir\./);
 assert.match(map, /## Pregunta de repaso\n\n¿Qué une a todo\?\n\n\*\*Respuesta:\*\* La luz\./);
 const table = diagramMarkdown(diagramSamples.COMPARISON);
 assert.match(table, /## Cloroplastos\n\nClave para distinguirlas\.\n\n- \*\*Célula animal:\*\* No\n- \*\*Célula vegetal:\*\* Sí, hace fotosíntesis/);
 assert.doesNotMatch(table, /## Relaciones/);
 assert.match(diagramMarkdown(diagramSamples.TIMELINE), /## Hechos\n\n\*\*1810 · Revolución de Mayo\.\*\*/);
});

test('the export size follows the figure and the SVG fills it', async () => {
 const {createTypedDiagramSvg, diagramExportSize} = await import('../src/core/domain/foxy/diagram-svg.ts');
 for (const diagram of Object.values(diagramSamples)) {
  const size = diagramExportSize(diagram);
  assert.ok(size.width >= 900 && size.width <= 1600, diagram.type);
  assert.ok(size.height > 200, diagram.type);
  assert.match(createTypedDiagramSvg(diagram, size.width, size.height), new RegExp(`viewBox="0 0 ${size.width} ${size.height}"`));
 }
 assert.equal(diagramExportSize(diagramSamples.TIMELINE).width, 900);
});

test('both roles download the image and open the PDF preview, and a failure is reported', async () => {
 const calls = [];
 const exporter = {downloadDiagramPng: async diagram => { calls.push(['png', diagram.title]); if (calls.length > 1) throw new Error('sin lienzo'); },
  createDiagramPdfBytes: async diagram => { calls.push(['pdf', diagram.title]); return new Uint8Array([37]); }};
 const {TypedDiagram} = componentWithPorts('apps/shared-ui/typed-diagram.tsx', {'./diagram-export': exporter});
 const exportButtons = tree => raw(tree, n => n.type?.name === 'ExportButtons')[0];
 for (const teacher of [false, true]) {
  const view = hookView(TypedDiagram, {diagram: diagramSamples.CYCLE, teacher});
  try {
   await view.flush();
   assert.ok(exportButtons(view.tree), `teacher=${teacher}`);
  } finally { view.close(); }
 }
 const view = hookView(TypedDiagram, {diagram: diagramSamples.CYCLE});
 await view.flush();
 const element = exportButtons(view.tree);
 view.close();
 const panel = hookView(element.type, element.props);
 try {
  await panel.flush();
  const press = async label => { find(panel.tree, n => n.type === 'button' && text(n).includes(label))[0].props.onClick(); for (let i = 0; i < 5; i++) await panel.flush(); };
  await press('Descargar imagen');
  assert.deepEqual(calls.at(-1), ['png', 'Ciclo del agua']);
  assert.doesNotMatch(text(panel.tree), /No pudimos/);
  await press('Ver el PDF');
  // La vista previa del mismo PDF (10e) arma el archivo con createDiagramPdfBytes.
  const preview = find(panel.tree, n => n.type?.name === 'VistaPreviaPdf')[0];
  assert.equal(preview.props.titulo, 'Ciclo del agua');
  assert.deepEqual([...await preview.props.crear()], [37]);
  assert.deepEqual(calls.at(-1), ['pdf', 'Ciclo del agua']);
  preview.props.onClose();
  for (let i = 0; i < 3; i++) await panel.flush();
  assert.equal(find(panel.tree, n => n.type?.name === 'VistaPreviaPdf').length, 0);
  await press('Descargar imagen');
  assert.match(text(panel.tree), /No pudimos descargar la imagen/);
  assert.equal(find(panel.tree, n => n.type === 'button').every(n => !n.props.disabled), true);
 } finally { panel.close(); }
});

// Corte 5 de fidelidad: el dibujo y «Explorar» de la maqueta (centro, atenuado, paso a paso y diferencias).
const canvas = componentWithPorts('apps/shared-ui/typed-diagram-canvas.tsx', {});
test('explorar atenúa lo que no es vecino y marca el centro del mapa y la raíz del árbol', () => {
 const map = diagramSamples.CONCEPT_MAP;
 const centro = canvas.centralNode(map);
 assert.ok(centro !== undefined && centro >= 0, 'el mapa tiene un centro');
 const degree = map.nodes.map(node => map.edges.filter(edge => edge.from === node.id || edge.to === node.id).length);
 assert.equal(degree[centro], Math.max(...degree), 'el centro es el más conectado');
 const cerca = canvas.closeTo(map, {kind: 'node', index: centro});
 assert.ok(cerca.nodes.has(map.nodes[centro].id));
 for (const index of cerca.edges) assert.ok([map.edges[index].from, map.edges[index].to].includes(map.nodes[centro].id));
 const edge = canvas.closeTo(map, {kind: 'edge', index: 0});
 assert.deepEqual([...edge.nodes].sort(), [map.edges[0].from, map.edges[0].to].sort());
 assert.equal(canvas.closeTo(diagramSamples.COMPARISON, {kind: 'node', index: 0}), undefined, 'el cuadro no se atenúa por vecinos');
 const tree = diagramSamples.TREE;
 const root = canvas.centralNode(tree);
 assert.equal(tree.edges.some(item => item.to === tree.nodes[root].id), false, 'la raíz no tiene padre');
 assert.equal(canvas.centralNode(diagramSamples.TIMELINE), undefined);
});

test('explorar recorre el esquema paso a paso y el cuadro resalta sus diferencias', async () => {
 const view = hookView(reader.TypedDiagram, {diagram: diagramSamples.CONCEPT_MAP});
 try {
  await view.flush();
  const caption = () => text(find(view.tree, n => n.props?.['aria-live'] === 'polite')[0]);
  assert.match(caption(), /Concepto 1 de 4/);
  byLabel(view.tree, 'Siguiente').props.onClick();
  await view.flush();
  assert.match(caption(), /Concepto 2 de 4/);
  assert.equal(byLabel(view.tree, 'Anterior').props.disabled, false);
 } finally { view.close(); }
 const table = diagramSamples.COMPARISON;
 const distintas = canvas.differentRows(table);
 assert.equal(distintas.length, table.criteria.length);
 assert.deepEqual(canvas.differentRows({...table, criteria: [{label: 'Igual', values: table.nodes.map(() => ' Lo mismo ')}]}), [false]);
 const comparar = hookView(reader.TypedDiagram, {diagram: table});
 try {
  await comparar.flush();
  const toggle = find(comparar.tree, n => n.type === 'button' && text(n).includes('Resaltar diferencias'))[0];
  assert.equal(toggle.props['aria-pressed'], false);
  toggle.props.onClick();
  await comparar.flush();
  assert.equal(raw(comparar.tree, n => n.type?.name === 'DiagramCanvas')[0].props.diferencias, true);
 } finally { comparar.close(); }
});
