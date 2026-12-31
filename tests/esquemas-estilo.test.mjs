import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { diagramSamples } from './helpers/diagram-samples.mjs';
import { valorDeVariable } from './helpers/rediseno/variables.mjs';

const { tonosEsquema } = componentWithPorts('apps/shared-ui/diagram-figure.ts', {});
const { DiagramCanvas } = componentWithPorts('apps/shared-ui/rediseno/esquema-figuras.tsx', {});
const { diagramImageSvg, diagramPaperSvg } = componentWithPorts('apps/shared-ui/diagram-paper-svg.ts', {});
const tonoDe = (diagram, label) => tonosEsquema(diagram)[diagram.nodes.findIndex(node => node.label === label)];

test('el color dice algo: rama en el árbol, papel en causa y consecuencia, un tono por paso', () => {
  const { TREE, CAUSE_EFFECT, PROCESS, CONCEPT_MAP } = diagramSamples;
  assert.equal(tonoDe(TREE, 'Seres vivos'), 'centro');
  assert.equal(tonoDe(TREE, 'Vertebrados'), tonoDe(TREE, 'Animales'));
  assert.notEqual(tonoDe(TREE, 'Plantas'), tonoDe(TREE, 'Animales'));
  assert.equal(tonoDe(CAUSE_EFFECT, 'Lluvia intensa'), tonoDe(CAUSE_EFFECT, 'Deforestación'));
  assert.equal(new Set(['Lluvia intensa', 'Erosión del suelo', 'Inundaciones'].map(label => tonoDe(CAUSE_EFFECT, label))).size, 3);
  assert.equal(new Set(tonosEsquema(PROCESS)).size, PROCESS.nodes.length);
  assert.equal(tonosEsquema(CONCEPT_MAP).filter(tono => tono === 'centro').length, 1);
});

test('Foxy está en el centro del mapa y en el paso elegido, como adorno', () => {
  const html = (diagram, selection) => renderToStaticMarkup(createElement(DiagramCanvas, { diagram, label: 'x', selection, onSelect() {} }));
  assert.equal(html(diagramSamples.CONCEPT_MAP).match(/fmr-esq-cara/g).length, 1);
  assert.equal(html(diagramSamples.PROCESS, { kind: 'node', index: 1 }).match(/fmr-esq-aca/g).length, 1);
  assert.doesNotMatch(html(diagramSamples.TIMELINE), /fmr-esq-aca/);
  assert.match(html(diagramSamples.CONCEPT_MAP), /<img[^>]*alt=""/);
});

test('«Descargar imagen» lleva título y paisaje, sin las marcas de la leyenda, en todos los tipos', () => {
  for (const diagram of Object.values(diagramSamples)) {
    const { svg, width, height } = diagramImageSvg({ ...diagram, title: '<b>Tema</b>' });
    assert.ok(width > 0 && height > 0);
    assert.match(svg, /&lt;b&gt;Tema/); assert.match(svg, /url\(#cielo\)/);
    assert.doesNotMatch(svg, /#ffc94d/);
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
  assert.match(diagramPaperSvg(diagramSamples.CONCEPT_MAP).svg, /#ffc94d/);
  assert.doesNotMatch(diagramImageSvg(diagramSamples.COMPARISON).svg, /<text[^>]*><\/text>/);
});

const luz = hex => { const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
test('cada tono se lee sobre su fondo suave y con texto blanco', () => {
  const css = readFileSync('apps/shared-ui/rediseno/esquemas.css', 'utf8');
  // Cada tono usa dos variables de tokens.css; el contraste se mide con el color que valen.
  const pares = [...css.matchAll(/--fmr-t: var\((--fmr-[\w-]+)\); --fmr-ts: var\((--fmr-[\w-]+)\);/g)].map(par => par.map((nombre, i) => i ? valorDeVariable(nombre) : nombre));
  assert.equal(pares.length, 6);
  for (const [, fuerte, suave] of pares) { assert.ok(contraste(fuerte, suave) >= 4.5, `${fuerte} sobre ${suave}`); assert.ok(contraste(fuerte, '#FFFFFF') >= 4.5, fuerte); }
});
