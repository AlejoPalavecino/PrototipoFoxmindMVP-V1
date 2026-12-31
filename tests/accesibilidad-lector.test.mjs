// Issue #235, etapa 2: lo que se lee sin ver el dibujo ni distinguir los colores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { diagramSamples, largeDiagramSamples } from './helpers/diagram-samples.mjs';

const plano = html => html.replaceAll(/<[^>]+>/gu, ' ').replaceAll(/\s+/gu, ' ');
const escapado = texto => plano(renderToStaticMarkup(React.createElement('p', null, texto))).trim();

test('lector: «Leer como lista» dice todo lo que el esquema dibuja', () => {
  const { DiagramList } = loadTsModule('apps/shared-ui/typed-diagram-list.tsx');
  for (const [nombre, diagram] of Object.entries({ ...diagramSamples, ...largeDiagramSamples })) {
    const html = renderToStaticMarkup(React.createElement(DiagramList, { diagram })), texto = plano(html);
    assert.match(html, /^<details class="fmr-esq-lista"><summary>Leer como lista<\/summary>/u, nombre);
    const dicho = [diagram.description, ...diagram.nodes.flatMap(node => [node.label, node.explanation, node.when, node.example]),
      ...(diagram.criteria ?? []).flatMap(criterion => [criterion.label, criterion.explanation, ...criterion.values]),
      // En el árbol la relación es estar adentro; en los demás se lee con su nombre.
      ...(diagram.type === 'TREE' ? [] : diagram.edges.map(edge => edge.label))];
    for (const parte of dicho.filter(Boolean)) assert.ok(texto.includes(escapado(parte)), `${nombre}: falta «${parte}»`);
  }
  const arbol = renderToStaticMarkup(React.createElement(DiagramList, { diagram: diagramSamples.TREE }));
  assert.match(arbol, /<strong>Animales<\/strong>[^<]*<ul><li><strong>Vertebrados<\/strong>/u, 'cada rama lleva lo suyo adentro');
  assert.match(renderToStaticMarkup(React.createElement(DiagramList, { diagram: diagramSamples.PROCESS })), /<ol><li><strong>Boca<\/strong>/u, 'un proceso se lee numerado');
  // Un árbol que vuelve sobre sí mismo termina de dibujarse.
  const [a, b] = diagramSamples.TREE.nodes;
  assert.ok(renderToStaticMarkup(React.createElement(DiagramList, { diagram: { ...diagramSamples.TREE, edges: [...diagramSamples.TREE.edges, { from: b.id, to: a.id, label: 'vuelve' }] } })));
});

test('lector: cada pregunta de la práctica dice cómo va, y ningún estado depende sólo del color', () => {
  const { etiquetaDePregunta } = loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-hoja.tsx');
  assert.deepEqual(['bien', 'parcial', 'mal', 'res', ''].map(estado => etiquetaDePregunta('Pregunta', 1, estado, estado === 'res')),
    ['Pregunta 2, correcta', 'Pregunta 2, parcialmente correcta', 'Pregunta 2, para repasar', 'Pregunta 2, respondida, no estás seguro', 'Pregunta 2, sin responder']);
  const hoja = nombre => readFileSync(`apps/web/src/features/study/styles/rediseno/${nombre}.css`, 'utf8');
  // Sin las propiedades de color, cada estado sigue teniendo una forma propia.
  const formas = (css, clase, estados) => estados.map(estado => [...css.matchAll(new RegExp(`${clase}\\[data-estado="${estado}"\\](?: > b)? \\{([^}]+)\\}`, 'gu'))]
    .flatMap(([, reglas]) => reglas.split(';').map(regla => regla.trim()).filter(regla => /^(border-radius|transform|text-decoration|box-shadow)|gradient/u.test(regla))
      .map(regla => regla.replaceAll(/var\([^)]+\)/gu, 'color'))).join('; '));
  for (const [css, clase, estados] of [[hoja('temas'), '\\.fmr-estudio-punto', ['ON_TRACK', 'MASTERED', 'TO_REVIEW', 'STRUGGLING']],
    [hoja('ventanas'), '\\.fmr-hq-p', ['res', 'parcial', 'mal']], [hoja('practica'), '\\.fmr-es-tira ', ['res', 'parcial', 'mal']]]) {
    const encontradas = formas(css, clase, estados);
    assert.equal(new Set(encontradas).size, estados.length, `${clase}: ${encontradas.join(' | ')}`);
  }
});
