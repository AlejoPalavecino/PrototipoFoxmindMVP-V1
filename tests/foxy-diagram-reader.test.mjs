import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {componentWithPorts} from './foxmind-3d-flows-loader.test.mjs';
import {hookView} from './agenda-ui-helpers.test.mjs';
import {button, find, text, withData} from './helpers/diagram-tree.mjs';
import {diagramSamples, largeDiagramSamples} from './helpers/diagram-samples.mjs';
import {XMLValidator} from 'fast-xml-parser';
import {checkPractice, diagramPractice, practiceSize} from '../src/core/domain/foxy/diagram-practice.ts';

const canvas = componentWithPorts('apps/shared-ui/diagram-figure.ts', {});
// F4 corte 2: lector por tipo, «Ponete a prueba» y Presentar.
const reader = componentWithPorts('apps/shared-ui/typed-diagram.tsx', {});
const presentation = componentWithPorts('apps/shared-ui/typed-diagram-presentation.tsx', {});
const {InteractiveDiagram} = componentWithPorts('apps/shared-ui/interactive-diagram.tsx', {});

/** Sin expandir: para leer las props que recibe el dibujo. */
function raw(node, predicate) {
 if (Array.isArray(node)) return node.flatMap(value => raw(value, predicate));
 if (!React.isValidElement(node)) return [];
 return [...(predicate(node) ? [node] : []), ...raw(node.props.children, predicate)];
}
const byLabel = (tree, label) => find(tree, n => n.props?.['aria-label'] === label)[0];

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

const figures = {CONCEPT_MAP: 'fmr-esq-mapa', TREE: 'fmr-esq-arbol', PROCESS: 'fmr-esq-proceso', CYCLE: 'fmr-esq-vuelta', TIMELINE: 'fmr-esq-tiempo', COMPARISON: 'role="table"', CAUSE_EFFECT: 'fmr-esq-causas'};
test('every catalog type draws its own figure and v2 keeps the classic reader', () => {
 for (const [type, diagram] of Object.entries(diagramSamples)) {
  const html = renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram}));
  assert.match(html, new RegExp(figures[type]), type);
  assert.match(html, /Explorar/, type);
  assert.match(html, /Ponete a prueba/, type);
  assert.doesNotMatch(html, /Presentar/, `${type}: el estudiante no presenta`);
  // El árbol abre con la primera rama: el resto de las partes está a un toque.
  if (type !== 'TREE') for (const node of diagram.nodes) assert.ok(html.includes(node.label.split(' ')[0]), `${type}: ${node.label}`);
 }
 const timeline = renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram: diagramSamples.TIMELINE}));
 assert.match(timeline, /1810/);
 assert.match(timeline, /3 hitos/);
 const table = renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram: diagramSamples.COMPARISON}));
 assert.match(table, /role="rowheader"/);
 assert.match(table, /Tiene, de celulosa/);
 const v2 = {...diagramSamples.CONCEPT_MAP, schemaVersion: 'foxy-diagram-v2'};
 delete v2.type;
 const classic = renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram: v2}));
 assert.match(classic, /Mapa de conceptos/);
 assert.doesNotMatch(classic, /fmr-esq-mapa|Ponete a prueba/);
 assert.match(renderToStaticMarkup(React.createElement(InteractiveDiagram, {diagram: diagramSamples.TREE, teacher: true})), /Presentar/);
});

const status = tree => text(find(tree, n => n.props?.role === 'status')[0]);
test('explore shows explanation, example and source, relations and comparison rows', async () => {
 const view = hookView(reader.TypedDiagram, {diagram: diagramSamples.CONCEPT_MAP});
 try {
  await view.flush();
  assert.match(status(view.tree), /Tocá una idea para ver con qué se relaciona/);
  withData(view.tree, 'i', 0).props.onClick(); await view.flush();
  assert.match(status(view.tree), /La luz del Sol/);
  assert.match(status(view.tree), /Fuente: Apunte de óptica/);
  withData(view.tree, 'i', 2).props.onClick(); await view.flush();
  assert.equal(withData(view.tree, 'i', 2).props['aria-pressed'], true);
  assert.match(status(view.tree), /Refracción: explicación breve/);
  assert.doesNotMatch(status(view.tree), /Fuente/);
  byLabel(view.tree, 'Relación: Refracción explica Lentes').props.onClick(); await view.flush();
  assert.match(status(view.tree), /Refracción <em>explica<\/em> Lentes/);
  assert.match(status(view.tree), /Por qué explica/);
  byLabel(view.tree, 'Relación: Refracción explica Lentes').props.onClick(); await view.flush();
  assert.match(status(view.tree), /Tocá una idea/, 'tocar lo elegido lo suelta');
 } finally { view.close(); }
 const table = hookView(reader.TypedDiagram, {diagram: diagramSamples.COMPARISON});
 try {
  await table.flush();
  withData(table.tree, 'f', 1).props.onClick(); await table.flush();
  assert.match(status(table.tree), /Clave para distinguirlas/);
  assert.match(status(table.tree), /Célula vegetal.*Sí, hace fotosíntesis/s);
 } finally { table.close(); }
});

test('a tree opens and closes its branches and a process walks «Paso N de M» with buttons and arrow keys', async () => {
 const diagram = largeDiagramSamples.ARBOL_4, tree = hookView(reader.TypedDiagram, {diagram});
 try {
  await tree.flush();
  const branch = () => find(tree.tree, n => n.type === 'button' && n.props['aria-expanded'] !== undefined && n.props['data-i'] !== undefined);
  assert.equal(branch()[0].props['aria-expanded'], true, 'la primera rama abre');
  button(tree.tree, 'Cerrar todo').props.onClick(); await tree.flush();
  assert.ok(branch().every(n => n.props['aria-expanded'] === false));
  assert.match(text(tree.tree), /partes? adentro/);
  assert.equal(button(tree.tree, 'Cerrar todo').props.disabled, true);
  branch()[0].props.onClick(); await tree.flush();
  assert.equal(branch()[0].props['aria-expanded'], true);
  button(tree.tree, 'Abrir todo').props.onClick(); await tree.flush();
  const html = text(tree.tree);
  for (const node of diagram.nodes) assert.ok(html.includes(node.label), node.label);
 } finally { tree.close(); }
 const process = hookView(reader.TypedDiagram, {diagram: diagramSamples.PROCESS});
 try {
  await process.flush();
  const board = () => find(process.tree, n => n.type === 'section' && n.props.onKeyDown)[0];
  assert.match(text(board()), /Paso 1 de 4/);
  assert.match(text(board()), /Todavía no llegaste/);
  button(process.tree, 'Siguiente').props.onClick(); await process.flush();
  assert.match(text(board()), /Paso 2 de 4/);
  let prevented = 0;
  const key = async name => { board().props.onKeyDown({key: name, preventDefault() { prevented++; }}); await process.flush(); };
  await key('ArrowRight'); assert.match(text(board()), /Paso 3 de 4/);
  await key('ArrowLeft'); assert.match(text(board()), /Paso 2 de 4/);
  await key('a'); assert.equal(prevented, 2, 'las demás teclas no se tocan');
 } finally { process.close(); }
});

test('practice masks the slots, checks the picks and starts another round', async () => {
 const diagram = diagramSamples.TREE, view = hookView(reader.TypedDiagram, {diagram});
 try {
  await view.flush();
  button(view.tree, 'Ponete a prueba').props.onClick(); await view.flush();
  const practice = diagramPractice(diagram, 0);
  const figure = () => text(find(view.tree, n => n.props?.className === 'fmr-esq-lienzo')[0]);
  for (const slot of practice.slots) assert.ok(!figure().includes(`<strong>${diagram.nodes[slot.node].label}</strong>`), 'el nodo oculto no se nombra');
  assert.ok(byLabel(view.tree, 'Casillero 1: vacío'));
  assert.equal(button(view.tree, 'Comprobar').props.disabled, true);
  // 10f: se toca el casillero y después la opción del banco (ya no hay listas desplegables).
  assert.equal(find(view.tree, n => n.type === 'select').length, 0);
  const bank = label => find(view.tree, n => n.props?.['data-b'] !== undefined && n.props.children === label)[0];
  bank(practice.slots[0].answer).props.onClick(); await view.flush();
  byLabel(view.tree, 'Casillero 2: vacío').props.onClick(); await view.flush();
  bank(practice.bank.find(option => option !== practice.slots[1].answer))?.props.onClick(); await view.flush();
  find(view.tree, n => n.type === 'form')[0].props.onSubmit({preventDefault() {}}); await view.flush();
  assert.match(text(find(view.tree, n => n.type === 'form')[0]), /Acertaste 1 de 2/);
  assert.match(figure(), /, correcto"/);
  assert.match(figure(), /, incorrecto"/);
  assert.match(figure(), new RegExp(`Era: ${practice.slots[1].answer}`));
  button(view.tree, 'Otra ronda').props.onClick(); await view.flush();
  assert.doesNotMatch(text(find(view.tree, n => n.type === 'form')[0]), /Acertaste/);
  assert.ok(byLabel(view.tree, 'Casillero 1: vacío'));
 } finally { view.close(); }
});

test('presenting steps through nodes with the keyboard and reveals only what was shown', async () => {
 const diagram = diagramSamples.PROCESS, closed = [];
 const view = hookView(presentation.DiagramPresentation, {diagram, onClose: () => closed.push(true)});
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
  assert.doesNotMatch(text(stage()).replace(/aria-hidden="true".*?<\/div>/gsu, ''), /Estómago: explicación/, 'no adelanta lo que falta');
  key('End'); await view.flush();
  assert.equal(canvas().props.shown('node', 3), true);
  assert.equal(button(view.tree, 'Siguiente').props.disabled, true);
  key('ArrowRight'); await view.flush();
  assert.match(text(stage()), /Paso 4 de 4/);
  key('Home'); await view.flush();
  assert.match(text(stage()), /Paso 1 de 4/);
  button(view.tree, 'Terminar la presentación').props.onClick();
  assert.equal(closed.length, 1);
 } finally { view.close(); }
 const table = hookView(presentation.DiagramPresentation, {diagram: diagramSamples.COMPARISON, onClose() {}});
 try {
  await table.flush();
  const canvas = raw(table.tree, n => n.type?.name === 'DiagramCanvas')[0];
  assert.equal(canvas.props.shown('row', 0), true);
  assert.equal(canvas.props.shown('row', 1), false);
  assert.match(text(table.tree), /Paso 1 de 2/);
 } finally { table.close(); }
});

// F4 corte 3: exportación como imagen y PDF.
test('the printed sheet keeps every node, example, source, relation and row without markup, numbered like the figure', async () => {
 const {diagramSheet, relationMark} = await import('../apps/shared-ui/diagram-sheet.ts');
 const legend = (sheet, heading) => sheet.sections.find(section => section.heading === heading)?.blocks[0];
 const map = diagramSheet({...diagramSamples.CONCEPT_MAP, nodes: diagramSamples.CONCEPT_MAP.nodes.map((node, index) => index ? node : {...node, label: '# Luz *visible*'}),
  challenge: {question: '¿Qué une a todo?', answer: 'La luz.'}}, new Uint8Array([1]));
 assert.equal(map.sections[0].blocks[1].text, '**Mapa conceptual.** Esquema de la luz.');
 const parts = legend(map, 'Qué dice cada parte');
 assert.deepEqual(parts.items.map(item => item.mark), ['1', '2', '3', '4']);
 assert.equal(parts.items[0].title, 'Luz visible');
 assert.match(parts.items[0].example, /^La luz del Sol/);
 assert.equal(parts.items[0].source, 'Apunte de óptica');
 const relations = legend(map, 'Cómo se relacionan');
 assert.equal(relations.relations, true);
 assert.deepEqual({...relations.items[0]}, {mark: 'a', title: 'Luz visible *puede sufrir* Reflexión', text: 'Por qué puede sufrir.'});
 assert.deepEqual({...legend(map, 'Pregunta de repaso')}, {type: 'check', question: '¿Qué une a todo?', answer: 'La luz.'});
 assert.deepEqual([0, 25, 26].map(relationMark), ['a', 'z', 'aa']);
 const table = diagramSheet(diagramSamples.COMPARISON);
 assert.deepEqual(table.sections[0].blocks[0].rows[1], ['Cloroplastos', 'No', 'Sí, hace fotosíntesis'], 'el cuadro va como tabla, con sus valores enteros');
 assert.match(JSON.stringify(table.sections), /Clave para distinguirlas/);
 assert.equal(legend(table, 'Cómo se relacionan'), undefined);
 assert.equal(legend(diagramSheet(diagramSamples.TIMELINE), 'Qué dice cada parte').items[0].title, 'Revolución de Mayo *1810*');
});

test('the paper figure numbers every part and letters every relation inside its frame', async () => {
 const {diagramPaperSvg} = componentWithPorts('apps/shared-ui/diagram-paper-svg.ts', {});
 for (const [name, diagram] of Object.entries({...diagramSamples, ...largeDiagramSamples})) {
  if (diagram.type === 'COMPARISON') continue;
  const {svg, width, height} = diagramPaperSvg(diagram);
  assert.equal(XMLValidator.validate(svg), true, name);
  const marks = [...svg.matchAll(/text-anchor="middle"><tspan[^>]*>([^<]+)</gu)].map(match => match[1]);
  diagram.nodes.forEach((_, index) => assert.ok(marks.includes(String(index + 1)), `${name}: ${index + 1}`));
  if (diagram.type !== 'TIMELINE') diagram.edges.forEach((_, index) => assert.ok(marks.includes(String.fromCharCode(97 + index)), `${name}: relación ${index}`));
  const [x, y, w, h] = svg.match(/viewBox="([^"]+)"/u)[1].split(' ').map(Number);
  for (const [, cx, cy] of svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/gu)) assert.ok(cx > x + 5 && cx < x + w - 5 && cy > y + 5 && cy < y + h - 5, `${name}: marca fuera de la figura`);
  assert.ok(height <= width, `${name}: entra debajo del título`);
 }
 assert.match(diagramPaperSvg(diagramSamples.TREE, 'QUJD').svg, /@font-face\{font-family:Nunito/u);
});

test('the map gives every idea its own place and keeps the relation labels apart', () => {
 for (const diagram of [diagramSamples.CONCEPT_MAP, largeDiagramSamples.MAPA_7, largeDiagramSamples.MAPA_12]) {
  const figure = canvas.mapFigure(diagram);
  assert.equal(new Set(figure.places.map(place => `${place.x}|${place.y}`)).size, diagram.nodes.length);
  assert.ok(figure.places.every(place => place.x > 0 && place.x < 1 && place.y > 0 && place.y < 1));
  assert.equal(new Set(figure.links.map(link => `${link.x.toFixed(3)}|${link.y.toFixed(3)}`)).size, diagram.edges.length);
 }
 const causes = canvas.causeFigure(largeDiagramSamples.CAUSAS_CRUZADAS);
 assert.equal(new Set(causes.cells.map(cell => `${cell.column}|${cell.row}`)).size, causes.cells.length, 'ninguna causa se superpone');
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
 const view = hookView(reader.TypedDiagram, {diagram: diagramSamples.TIMELINE});
 try {
  await view.flush();
  assert.match(text(view.tree), /3 hitos/);
  button(view.tree, 'Empezar').props.onClick(); await view.flush();
  assert.match(text(view.tree), /Hito 1 de 3/);
  button(view.tree, 'Siguiente').props.onClick(); await view.flush();
  assert.match(text(view.tree), /Hito 2 de 3/);
  assert.equal(button(view.tree, 'Anterior').props.disabled, false);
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
