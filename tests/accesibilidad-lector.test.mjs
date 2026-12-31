// Issue #235, etapa 2: lo que se lee sin ver el dibujo ni distinguir los colores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView } from './agenda-ui-helpers.test.mjs';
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

test('lector: el chat avisa una vez que Foxy escribe y una vez que terminó', async () => {
  const { AnuncioRespuesta } = loadTsModule('apps/shared-ui/rediseno/chat.tsx');
  const pasos = async (...lista) => {
    let cambiar;
    const view = hookView(() => { const [props, setProps] = React.useState(lista[0]); cambiar = setProps; return AnuncioRespuesta(props); });
    const oido = [];
    for (const props of lista) {
      await view.flush(); cambiar(props); await view.flush();
      const texto = view.tree.props.children;
      if (texto && texto !== oido.at(-1)) oido.push(texto);
    }
    view.close();
    return oido;
  };
  const quieta = { conversacion: 'a', trabajando: false, escribiendo: false, lista: true }, pensando = { ...quieta, trabajando: true, lista: false }, escribe = { ...pensando, escribiendo: true };
  const listo = 'Respuesta de Foxy lista para leer.', escribiendo = 'Foxy está escribiendo…';
  assert.deepEqual(await pasos(quieta, quieta), [], 'abrir una conversación terminada no anuncia nada');
  assert.deepEqual(await pasos(quieta, pensando, escribe, { ...escribe }, { ...escribe }, quieta, { ...quieta }), [escribiendo, listo]);
  assert.deepEqual(await pasos(quieta, pensando, quieta), [listo], 'una respuesta que llega entera también avisa');
  assert.deepEqual(await pasos(quieta, pensando, { ...quieta, lista: false }, quieta), [listo], 'el mensaje puede llegar un instante después');
  assert.deepEqual(await pasos(quieta, pensando, { ...quieta, lista: false }), [], 'detenida o fallida no dice que está lista');
  assert.deepEqual(await pasos(quieta, escribe, { ...quieta, conversacion: 'b' }), [escribiendo], 'pasar a otra conversación no es terminar');
  assert.deepEqual(await pasos({ ...quieta, conversacion: undefined, lista: false }, { ...pensando, conversacion: undefined }, pensando, quieta), [listo], 'la primera pregunta estrena su conversación');
});

test('lector: todo campo con error dice cuál es', () => {
  const pantallas = ['apps/web/src', 'apps/shared-ui'].flatMap(base => readdirSync(base, { recursive: true }).filter(f => f.endsWith('.tsx')).map(f => `${base}/${f}`));
  let revisados = 0;
  for (const archivo of pantallas) {
    const fuente = readFileSync(archivo, 'utf8');
    for (const { index } of fuente.matchAll(/\baria-invalid=\{/gu)) {
      revisados++;
      // La etiqueta entera: desde su «<» hasta el cierre, sin confundirlo con una flecha.
      const abre = fuente.slice(0, index).search(/<[A-Za-z][\w.]*\s[^<]*$/u), cierra = index + fuente.slice(index).search(/(?<!=)>\s*(?:$|<|\{)|\/>/mu);
      const etiqueta = fuente.slice(abre, cierra), linea = fuente.slice(0, index).split('\n').length;
      assert.match(etiqueta, /aria-describedby=/u, `${archivo}:${linea} marca un error y no lo une con su texto`);
      for (const [, id] of etiqueta.slice(etiqueta.indexOf('aria-describedby=')).matchAll(/'([a-z][\w-]*(?: [a-z][\w-]*)*)'/gu))
        for (const cada of id.split(' ')) if (cada.includes('-')) assert.ok(fuente.split(cada).length > 2, `${archivo}:${linea} nombra «${cada}», que no existe`);
    }
  }
  assert.ok(revisados >= 15, `sólo encontró ${revisados}`);
});
