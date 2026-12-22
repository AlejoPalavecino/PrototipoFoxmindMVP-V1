import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { encodeFoxyQuiz } from '../src/core/domain/foxy/foxy-quiz.ts';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 6 de fidelidad: el cuerpo de las tarjetas de Foxy como la maqueta. Lee el mismo Markdown que guarda Foxy
// y, si no tiene la forma esperada, lo muestra como texto, como antes.

const cuerpo = () => loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado-cuerpo.tsx');
const resultado = () => loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
const planMd = '# Plan de luz\n\n## Inicio · 10 minutos\n\nPreguntá qué ven.\n\n## Desarrollo · 25 minutos\n\nExperimento.\n\n## Cierre · 5 minutos\n\nPuesta en común.\n\n## Materiales\n\n- Linterna';
const rubricaMd = 'Para el informe.\n\n## Hipótesis\n\n- Logrado: Clara.\n- En proceso: Parcial.\n- Inicial: Ausente.\n\n## Datos\n\n- Logrado: Completos.\n- En proceso: Algunos.\n- Inicial: Ninguno.';
const turno = (purpose, markdown) => ({ id: `t-${purpose}`, sequence: 1, state: 'READY', purpose, message: 'Pedido', createdAt: '2026-12-19T10:00:00.000Z', citations: [],
  answer: { title: 'X', markdown, references: [], warnings: [], missingInformation: [] } });
const tarjeta = (purpose, markdown, titulo = 'Plan de luz') => renderToStaticMarkup(createElement(resultado().ResultadoFoxy,
  { turn: turno(purpose, markdown), answer: turno(purpose, markdown).answer, titulo, onAbrir: () => {} }));

test('el plan muestra la barra de tiempos, los momentos con sus minutos y las demás secciones en bloques', () => {
  const html = tarjeta('LESSON_PLAN', planMd);
  assert.match(html, /class="fmr-foxy-plan-barra" role="img" aria-label="Clase de 40 minutos: Inicio, 10; Desarrollo, 25; Cierre, 5"/);
  assert.match(html, /<ol class="fmr-foxy-plan-momentos" aria-label="Momentos de la clase"><li><b>10 min<\/b><div><strong>Inicio<\/strong>/);
  assert.match(html, /<section class="fmr-foxy-plan-seccion"><h4>Materiales<\/h4>/);
  assert.doesNotMatch(html, /<h1[^>]*>Plan de luz/, 'el título no se repite en el cuerpo');
});

test('la rúbrica pareja va en una grilla de criterios por niveles; si los niveles difieren, queda como texto', () => {
  const { RubricaCuerpo } = cuerpo();
  const html = renderToStaticMarkup(createElement(RubricaCuerpo, { markdown: rubricaMd }));
  assert.match(html, /<thead><tr><th scope="col">Criterio<\/th><th scope="col">Logrado<\/th><th scope="col">En proceso<\/th><th scope="col">Inicial<\/th><\/tr><\/thead>/);
  assert.match(html, /<th scope="row">Hipótesis<\/th><td data-nivel="Logrado">/);
  const dispar = rubricaMd.replace('- Inicial: Ninguno.', '- Sin datos: Ninguno.');
  assert.doesNotMatch(renderToStaticMarkup(createElement(RubricaCuerpo, { markdown: dispar })), /<table/);
  assert.match(tarjeta('RUBRIC', rubricaMd, 'Rúbrica'), /class="fmr-foxy-rubrica"/);
});

test('el apunte va en bloques, compartidos con Mi estudio; un texto sin subtítulos queda igual', () => {
  const { CuerpoApunte } = loadTsModule('apps/shared-ui/rediseno/cuerpo-apunte.tsx');
  const pinta = markdown => renderToStaticMarkup(createElement(CuerpoApunte, { markdown }));
  assert.match(pinta('Intro.\n\n## Idea clave\n\nLa luz viaja.'), /Intro\..*<section class="fmr-apunte-bloque"><h4>Idea clave<\/h4><div>/s);
  assert.doesNotMatch(pinta('Sólo un párrafo.'), /fmr-apunte/);
  assert.match(pinta('## La luz\n\n> **Idea clave**\n>\n> Viaja en línea recta.'), /data-bloque="key"/, 'los bloques de la hoja FoxMind llevan su ícono y su color');
  assert.match(tarjeta('SUMMARY', '## Idea\n\nTexto.', 'Resumen'), /fmr-apunte-bloque/);
  assert.doesNotMatch(tarjeta('EXPLANATION', '## Idea\n\nTexto.', 'Explicación'), /fmr-apunte/, 'la explicación sigue como texto');
});

test('el quiz alterna «Revisión docente» y «Vista estudiante», que oculta las correctas y los criterios', async () => {
  const { QuizCuerpo } = cuerpo();
  const option = (text, correct) => ({ text, correct, feedback: correct ? 'Bien.' : 'Revisá.' });
  const quiz = { objective: 'O.', instructions: 'C.', questions: [
    { prompt: '¿Cuál?', options: [option('Metafase', true), option('Anafase', false)] },
    { type: 'DEVELOPMENT', prompt: 'Explicá.', options: [], criteria: ['Nombra la separación.'] },
  ] };
  const view = hookView(QuizCuerpo, { quiz });
  try {
    await view.flush();
    const buscar = predicate => descendants(view.tree, predicate);
    const lista = () => buscar(node => node.props?.className === 'fmr-foxy-quiz')[0];
    assert.equal(lista().props['data-vista'], 'docente');
    assert.equal(buscar(node => node.props?.['data-correcta'] === true).length, 1);
    assert.equal(buscar(node => node.props?.['aria-label'] === 'Criterios de corrección').length, 1);
    const botones = buscar(node => node.type === 'button');
    assert.deepEqual(botones.map(boton => [boton.props.children, boton.props['aria-pressed']]), [['Revisión docente', true], ['Vista estudiante', false]]);
    botones[1].props.onClick();
    await view.flush();
    assert.equal(lista().props['data-vista'], 'estudiante');
    assert.equal(buscar(node => node.props?.['data-correcta'] === true).length, 0);
    assert.equal(buscar(node => node.props?.['aria-label'] === 'Criterios de corrección').length, 0);
    assert.equal(buscar(node => node.props?.['aria-label'] === 'Espacio para responder').length, 1);
  } finally { view.close(); }
  assert.match(tarjeta('ACTIVITY_IDEAS', encodeFoxyQuiz(quiz), 'Quiz'), /Revisión docente/);
});

test('el PDF del plan desde la tarjeta usa la hoja del plan de clase, como el editor', () => {
  const { teacherPlanningSheet } = loadTsModule('apps/web/src/features/foxy/resources/teacher-planning-sheet.ts');
  const desdeTarjeta = teacherPlanningSheet('LESSON_PLAN', 'Plan de luz', planMd);
  assert.ok(desdeTarjeta, 'LESSON_PLAN tiene hoja');
  assert.deepEqual(JSON.parse(JSON.stringify(desdeTarjeta)), JSON.parse(JSON.stringify(teacherPlanningSheet('PLAN', 'Plan de luz', planMd))));
});
