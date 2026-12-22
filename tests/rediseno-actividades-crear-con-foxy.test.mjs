// Corte 7 · parte 7a.4: «Crear con Foxy» con el diseño nuevo: pedido, espera y revisión antes de usar la propuesta (AT-9).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { useState } from 'react';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { authoringFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join(' ') : text(node?.props?.children ?? '');
const room = { id: 'room', name: 'Ciencias', division: 'A', role: 'teacher', archived: false, revision: 'r1', timezone: 'UTC',
  units: [{ id: 'u', name: 'Unidad', topics: [{ id: 't', name: 'Tema' }] }] };
const proposal = {
  title: 'Ambientes', objective: 'Comparar.', instructions: 'Compará dos ambientes.', assignmentPrompts: ['Describí uno.'], questions: [],
  warnings: [], evaluationRubric: [{ name: 'Evidencia', description: 'Usa ejemplos', weight: 100 }],
  evidence: [{ item: 'assignment', index: 0, references: [{ sourceId: 'm1', page: 2 }, { sourceId: 'm2', page: null }] }],
};
const rail = view => descendants(view.tree, node => node.type === 'ol' && node.props['aria-label'] === 'Etapas de edición')[0];
const boton = (view, label) => descendants(view.tree, node => node.type?.name === 'Boton' && text(node).trim() === label)[0];

function generation(job) {
  const { ActivityGeneration } = loadTsModule('apps/web/src/features/activity-authoring/generation/ActivityGeneration.tsx', { stubs: {
    './use-activity-generation.ts': { useActivityGeneration: () => {
      const [view] = useState(job);
      return { sources: [], jobs: [], view, busy: false, error: '', generate: async () => true, apply: async () => {}, refresh: async () => {} };
    } },
  } });
  return hookView(ActivityGeneration, authoringFixtureProps('ActivityGeneration', { api: {}, room, onApplied: async () => {}, onClose() {} }));
}

test('el pedido a Foxy es el primer paso y pide alcance e idea antes de generar', async () => {
  const view = generation(null);
  try {
    await view.flush();
    const root = view.tree;
    assert.match(root.props.className, /\bfmr-crear\b/);
    assert.equal(root.props['aria-label'], 'Generar actividad con IA');
    assert.match(text(descendants(root, node => node.type === 'h1')[0]), /Crear con Foxy/);
    assert.deepEqual(descendants(rail(view), node => node.type === 'li').map(item => item.props['aria-current']), ['step', undefined, undefined]);
    assert.match(text(rail(view)), /Pedido a Foxy.*Contenido.*Corrección y entrega/);
    const settings = descendants(root, node => node.props?.['aria-label'] === 'Pedido a Foxy')[0];
    assert.equal(settings.props.hidden, false);
    assert.equal(boton(view, 'Usar como borrador'), undefined, 'sin propuesta no hay nada que usar');
  } finally { view.close(); }
});

test('la revisión muestra la propuesta y cuántos materiales leyó, antes de usarla como borrador', async () => {
  const view = generation({ id: 'job', state: 'READY', proposal });
  try {
    await view.flush(); await view.flush();
    assert.match(text(descendants(view.tree, node => node.type === 'h1')[0]), /Revisá la propuesta/);
    assert.deepEqual(descendants(rail(view), node => node.type === 'li').map(item => item.props['data-estado']), ['hecho', 'ahora', undefined]);
    const aviso = descendants(view.tree, node => String(node.props?.className ?? '').includes('fmr-foxy-propuesta'))[0];
    assert.match(text(aviso), /Propuesta de Foxy.*leyó 2 materiales/);
    assert.ok(descendants(view.tree, node => node.type?.name === 'ActivityGenerationProposal').length);
    const usar = boton(view, 'Usar como borrador');
    assert.ok(usar && !usar.props.disabled);
    assert.equal(usar.props.variante, 'primario');
    assert.ok(boton(view, 'Pedir otra versión'));
  } finally { view.close(); }
});

test('la propuesta es una hoja continua con la fuente debajo de cada consigna (AT-9)', async () => {
  const { ActivityGenerationProposal } = loadTsModule('apps/web/src/features/activity-authoring/generation/ActivityGenerationProposal.tsx');
  const cambios = [];
  const view = hookView(ActivityGenerationProposal, { proposal, disabled: false, update: value => cambios.push(value), sources: [{ sourceId: 'm1', title: 'Guía' }, { sourceId: 'm2', title: 'Apunte' }] });
  try {
    await view.flush();
    assert.equal(descendants(view.tree, node => node.props?.hidden).length, 0, 'no hay secciones escondidas');
    assert.match(text(view.tree), /Se apoyó en\s+Guía, página 2 · Apunte/);
    descendants(view.tree, node => node.props?.['aria-label'] === 'Consigna 1')[0].props.onChange({ target: { value: 'Describí dos.' } });
    assert.deepEqual(cambios[0].assignmentPrompts, ['Describí dos.']);
    assert.ok(descendants(view.tree, node => node.type?.name === 'EvaluationRubricEditor').length);
  } finally { view.close(); }
});

test('las ventanas de Foxy usan el diálogo del rediseño y la capa no apaga el foco', () => {
  const dir = 'apps/web/src/features/activity-authoring/generation/';
  for (const file of ['ActivityGeneration.tsx', 'ActivityGenerationProposal.tsx'])
    assert.doesNotMatch(readFileSync(dir + file, 'utf8'), /shared-ui\/feedback/, `${file} no usa el diálogo anterior`);
  assert.match(readFileSync(dir + 'ActivityGeneration.tsx', 'utf8'), /<Dialogo /);
  const css = readFileSync('apps/web/src/features/activity-authoring/styles/rediseno/crear.css', 'utf8');
  assert.match(css, /\.fmr-foxy-propuesta/);
  assert.doesNotMatch(css, /outline:\s*(none|0)/);
});

test('los materiales del pedido se marcan hasta el tope; los que Foxy no lee no se pueden elegir', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { FuentesElegibles } = loadTsModule('apps/web/src/features/activity-authoring/drafting/FuentesElegibles.tsx');
  const cambios = [], props = { units: [{ id: 'u1', name: 'Uno', topics: [] }], vacio: 'Sin materiales.', maximo: 1, elegidas: ['a'], onCambiar: ids => cambios.push(ids),
    fuentes: [{ id: 'a', titulo: 'Apunte', unitId: 'u1' }, { id: 'b', titulo: 'Guía' }, { id: 'c', titulo: 'Esquema', motivo: 'Foxy no lo puede leer' }] };
  const casillas = FuentesElegibles(props).props.children.map(li => li.props.children.props.children[0].props);
  assert.deepEqual(casillas.map(casilla => casilla.disabled), [false, true, true], 'lo elegido se puede quitar; lo demás espera');
  casillas[0].onChange({ target: { checked: false } });
  assert.deepEqual(cambios, [[]]);
  const html = renderToStaticMarkup(createElement(FuentesElegibles, props));
  assert.match(html, /Apunte<\/span><small>Unidad 1</);
  assert.match(html, /Esquema<\/span><small>Foxy no lo puede leer</);
  assert.match(renderToStaticMarkup(createElement(FuentesElegibles, { ...props, fuentes: [] })), /Sin materiales\./);
});
