import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {componentWithPorts} from './foxmind-3d-flows-loader.test.mjs';
import {hookView} from './agenda-ui-helpers.test.mjs';
import {button, find, text} from './helpers/diagram-tree.mjs';
import {diagramSamples} from './helpers/diagram-samples.mjs';
import {diagramPractice} from '../src/core/domain/foxy/diagram-practice.ts';

// Corte 10, parte 10f (DO-7, REQ-006): «Ponete a prueba» por toque con banco de opciones.
const reader = componentWithPorts('apps/shared-ui/typed-diagram.tsx', {});
const labelled = (tree, label) => find(tree, n => n.props?.['aria-label'] === label);
const bankButton = (tree, option) => find(tree, n => n.props?.['data-b'] !== undefined && n.props.children === option)[0];

async function practicing(diagram, props = {}) {
 const view = hookView(reader.TypedDiagram, {diagram, ...props});
 await view.flush();
 button(view.tree, 'Ponete a prueba').props.onClick();
 await view.flush();
 return view;
}

test('each option of the bank can be used once per slot that needs it', () => {
 const practice = {slots: [{answer: 'Sí', node: 0}, {answer: 'sí', node: 1}, {answer: 'No', node: 2}], bank: ['No', 'Sí']};
 assert.deepEqual(reader.bankUses(practice, []), [{option: 'No', left: 1}, {option: 'Sí', left: 2}]);
 assert.deepEqual(reader.bankUses(practice, ['Sí', undefined, 'No']), [{option: 'No', left: 0}, {option: 'Sí', left: 1}]);
});

test('tapping a slot then an option fills it, advances to the next empty one and disables a used option', async () => {
 const diagram = diagramSamples.TREE, practice = diagramPractice(diagram, 0), view = await practicing(diagram);
 try {
  assert.match(text(find(view.tree, n => n.type === 'form')[0]), /Tocá un casillero y después la opción que va ahí/);
  assert.equal(labelled(view.tree, 'Banco de opciones').length, 1);
  const [canvasSlot, ...rest] = labelled(view.tree, 'Casillero 1: vacío');
  assert.equal(canvasSlot.type, 'button', 'el casillero del dibujo se toca');
  assert.equal(canvasSlot.props['aria-pressed'], true);
  assert.equal(rest.length, 0, 'cada casillero está una sola vez, en el dibujo');
  bankButton(view.tree, practice.slots[0].answer).props.onClick();
  await view.flush();
  const filled = `Casillero 1: ${practice.slots[0].answer}`;
  assert.equal(labelled(view.tree, filled).length, 1);
  assert.match(text(find(view.tree, n => n.props?.className === 'fmr-esq-lienzo')[0]), new RegExp(practice.slots[0].answer));
  assert.equal(labelled(view.tree, 'Casillero 2: vacío')[0].props['aria-pressed'], true, 'pasa al siguiente vacío');
  assert.equal(bankButton(view.tree, practice.slots[0].answer).props.disabled, true, 'la opción ya se usó');
  labelled(view.tree, filled)[0].props.onClick();
  await view.flush();
  assert.equal(labelled(view.tree, 'Casillero 1: vacío')[0].props['aria-pressed'], true, 'tocar uno lleno lo vacía');
  assert.equal(bankButton(view.tree, practice.slots[0].answer).props.disabled, false);
 } finally { view.close(); }
});

test('comparison cells are tapped in the table and the checked slots show right and wrong', async () => {
 const diagram = diagramSamples.COMPARISON, practice = diagramPractice(diagram, 0), view = await practicing(diagram);
 try {
  const cell = labelled(view.tree, 'Casillero 1: vacío')[0];
  assert.equal(cell.type, 'button');
  cell.props.onClick();
  await view.flush();
  bankButton(view.tree, practice.slots[0].answer).props.onClick();
  await view.flush();
  const submit = find(view.tree, n => n.type === 'button' && n.props.type === 'submit')[0];
  assert.equal(submit.props.disabled, false);
  find(view.tree, n => n.type === 'form')[0].props.onSubmit({preventDefault() {}});
  await view.flush();
  const form = text(find(view.tree, n => n.type === 'form')[0]);
  assert.match(form, /Acertaste 1 de 1/);
  assert.equal(bankButton(view.tree, practice.slots[0].answer).props.disabled, true, 'tras comprobar no se cambia sin tocar');
  assert.equal(labelled(view.tree, `Casillero 1: ${practice.slots[0].answer}, correcto`)[0].props.disabled, true);
  assert.ok(button(view.tree, 'Otra ronda'), 'en lugar de comprobar otra vez');
 } finally { view.close(); }
});

test('every diagram type keeps its data in the reader and Presentar stays for the teacher', () => {
 for (const [type, diagram] of Object.entries(diagramSamples)) {
  const html = renderToStaticMarkup(React.createElement(reader.TypedDiagram, {diagram, teacher: true}));
  if (type !== 'TREE') for (const node of diagram.nodes) assert.match(html, new RegExp(node.label.split(' ')[0]), `${type}: ${node.label}`);
  assert.match(html, /Presentar/, type);
  assert.match(html, /Ponete a prueba/, type);
 }
});
