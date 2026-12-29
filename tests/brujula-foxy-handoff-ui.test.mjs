import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const carpeta = 'apps/web/src/application/workflows/foxy-workspace/llevar';
const m = loadTsModule(`${carpeta}/llevar-modelo.ts`);
const c = loadTsModule('apps/web/src/features/foxy/resources/consignas-para-alumnos.ts');
const plan = ['### Objetivo', 'Reconocer la metafase.', '', '### Inicio · 8 minutos', '- **Qué hace el grupo:** Observa el esquema.', '- **Cómo interviene el docente:** Dice que es la metafase.', '',
  '### Ficha del alumno', '1. **Mirá:** ¿Qué ves?', '2. Dibujalo.', '', '### Sólo para el docente', 'Respuesta: la metafase.'].join('\n');
const recurso = (extra = {}) => ({ id: 'r', revision: '2', titulo: 'Plan de clase: Mitosis', markdown: plan, herramienta: 'PLAN', quiz: null, ...extra });
const detalle = (id, temas = ['Mitosis', 'Meiosis']) => ({ id, name: id, revision: '4', units: [{ id: `u-${id}`, name: 'Célula', topics: temas.map(name => ({ id: `${id}-${name}`, name })) }] });

test('de un plan sólo viaja lo del alumno; el título y el objetivo llegan listos', () => {
  const partes = m.partesDe(recurso());
  assert.deepEqual(partes.map(({ id }) => id), ['clase', 'ficha']);
  assert.deepEqual(partes[1].items, [{ t: 'Mirá', d: '¿Qué ves?' }, { t: '', d: 'Dibujalo.' }]);
  assert.doesNotMatch(JSON.stringify(partes), /interviene|Respuesta|Dice que es/);
  const l = m.empezar(recurso(), 'a', ['a-Mitosis'], 'nota');
  assert.deepEqual([m.textoDe(l).titulo, m.textoDe(l).objetivo, l.destino], ['Mitosis', 'Reconocer la metafase.', 'act']);
  assert.equal(m.empezar(recurso(), 'a', [], 'nota', 'mat').destino, 'act', 'un plan no se publica como material');
  for (const [antes, despues] of [['Materiales de clase: Ósmosis', 'Ósmosis'], ['Quiz interactivo: ósmosis', 'Ósmosis'], ['**La célula**', 'La célula']]) assert.equal(m.tituloParaAlumnos(antes), despues);
});

test('las consignas pierden las respuestas y los símbolos, y vuelven a un solo texto numerado', () => {
  const leida = c.leerConsignas('Trabajá solo.\n\n1. **Calculá** (10 min): $2 \\times 3$\nRespuesta: 6\n2. Explicá\n   - con un dibujo\n\n**Respuestas esperadas**\n1. seis');
  assert.equal(leida.intro, 'Trabajá solo.');
  assert.equal(leida.items.length, 2);
  assert.doesNotMatch(JSON.stringify(leida), /Respuesta|seis|\*\*|\$|times/);
  assert.equal(c.textoDeConsignas({ intro: 'Leé.', items: [{ t: 'Uno', d: 'Hacé.' }, { t: '', d: 'Pensá.' }] }), 'Leé.\n\n1. Uno\nHacé.\n\n2. Pensá.');
  const criterios = c.criteriosDelRecurso('## Criterios\n- **Procedimiento (60 %):** Muestra pasos.\n- **Resultado (40 %):** Es correcto.', 'ACTIVITY');
  assert.deepEqual(criterios.map(({ name, weight }) => [name, weight]), [['Procedimiento', 60], ['Resultado', 40]]);
  assert.equal(c.criteriosDelRecurso('Sin criterios', 'ACTIVITY').reduce((suma, { weight }) => suma + weight, 0), 100);
});

test('la ficha de unos materiales con «### Consigna 1», cuadros y renglones llega entera y sin las respuestas', () => {
  const ficha = ['## Sección 1: Ficha del alumno', '**Nombre:** ______________', '### Consigna 1', 'Explicá qué es la **ósmosis**.', '*Espacio para responder:*', '\\vspace{2cm}', '______________________',
    '### Consigna 2', 'Completá el cuadro:', '| Tipo | ¿Usa proteína? |', '| :--- | :--- |', '| **Difusión simple** | |', '', '## Sección 2: Ticket de salida', '### Consigna 1', '¿Qué cruza?', '',
    '## Sección 3: Guía de respuestas (exclusivo para el docente)', '### Respuestas de la Ficha del alumno', '* **Consigna 1:** El paso de agua.'].join('\n');
  const partes = c.partesParaAlumnos(ficha, 'MATERIALS');
  assert.deepEqual(partes.map(({ id, items }) => [id, items]), [['ficha', [{ t: '', d: 'Explicá qué es la ósmosis.' }, { t: '', d: 'Completá el cuadro:\n• Tipo · ¿Usa proteína?\n• Difusión simple' }]], ['ticket', [{ t: '', d: '¿Qué cruza?' }]]]);
});

test('antes de enviar se dice qué falta y dónde; los temas iguales de otra aula llegan elegidos', () => {
  const creacion = recurso(), nombre = id => id;
  let l = { ...m.empezar(creacion, null, [], 'rubrica') };
  assert.equal(m.faltaPara(l, creacion, nombre).campo, 'aulas');
  l = { ...l, aulas: ['a', 'b'], temas: { a: ['a-Mitosis'] } };
  assert.equal(m.faltaPara(l, creacion, nombre).campo, 'tema-b');
  const cargadas = { a: { detalle: detalle('a'), entregas: [] }, b: { detalle: detalle('b', ['mitosis ']), entregas: [] } };
  assert.deepEqual(m.temasParecidos(l, 'b', cargadas), ['b-mitosis ']);
  l = { ...l, temas: { ...l.temas, b: ['b-mitosis '] } };
  assert.equal(m.faltaPara(l, creacion, nombre), null);
  assert.equal(m.faltaPara({ ...l, criterios: [{ name: 'Uno', description: '', weight: 80 }] }, creacion, nombre).campo, 'criterios');
  const contenido = m.contenidoActividad(l, creacion);
  assert.equal(contenido.evaluationRubric.reduce((suma, { weight }) => suma + weight, 0), 100);
  const rubrica = recurso({ herramienta: 'RUBRIC', markdown: '## Claridad\n- Logrado: bien' }), r = { ...m.empezar(rubrica, 'a', ['a-Mitosis'], 'nota') };
  assert.equal(m.faltaPara(r, rubrica, nombre).campo, 'escribe', 'una rúbrica no trae consigna');
});

const abrir = async (extra = {}) => {
  const { LlevarAula } = componentWithPorts(`${carpeta}/LlevarAula.tsx`, {});
  const pedidos = [], idas = [];
  const compartir = { loadClassroom: async id => detalle(id), prepareActivity: async (id, input) => { pedidos.push(['crear', input]); return { activityId: 'act', classroomId: input.classroomId, revision: '5' }; } };
  const transporte = { call: async (path, metodo = 'GET') => { if (metodo !== 'GET') pedidos.push([metodo, path]); return path.includes('deadline') && metodo === 'GET' ? { reason: null, choices: [] } : { activities: [], revision: '6', choices: [] }; } };
  const view = hookView(LlevarAula, { creacion: recurso(), aulas: [{ id: 'a', name: 'Biología A', role: 'teacher' }, { id: 'v', name: 'Vieja', role: 'teacher', archived: true }], aulaInicial: 'a',
    temasIniciales: ['a-Mitosis'], transporte, compartir, pdf: () => '', onNavigate: href => idas.push(href), onClose() {}, ...extra });
  await view.flush();
  const boton = nombre => descendants(view.tree, n => n.type?.name === 'Boton' && n.props.children === nombre)[0];
  return { view, pedidos, idas, boton, tocar: async nombre => { boton(nombre).props.onClick(); await view.flush(); await view.flush(); } };
};

test('la ventana no manda nada hasta la confirmación, y avisa que los alumnos lo van a ver', async () => {
  const prior = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = () => 0;
  const f = await abrir();
  try {
    await f.tocar('Seguir'); await f.tocar('Seguir'); await f.tocar('Asignar en 1 aula');
    assert.deepEqual(f.pedidos, []);
    const capa = descendants(f.view.tree, n => n.type?.name === 'FoxyCapa')[0];
    assert.match(renderToStaticMarkup(React.createElement('div', null, capa.props.pie)), /Tus alumnos la van a ver ahora\..*Biología A/s);
    await f.tocar('Seguir revisando'); assert.deepEqual(f.pedidos, []);
    await f.tocar('Asignar en 1 aula'); await f.tocar('Sí, asignar');
    assert.equal(f.pedidos.filter(([paso]) => paso === 'crear').length, 1);
    assert.deepEqual(f.pedidos[0][1].payload.topicIds, ['a-Mitosis']);
    assert.doesNotMatch(JSON.stringify(f.pedidos[0]), /interviene/);
    assert.equal(descendants(f.view.tree, n => n.type?.name === 'LlevarFinal').length, 1);
  } finally { globalThis.requestAnimationFrame = prior; f.view.close(); }
});

test('sin aulas activas propias no hay a quién mandarle, y un quiz no se ofrece como material', async () => {
  const quiz = { objective: 'Ver.', instructions: 'Respondé.', questions: [{ prompt: '¿?', options: [] }] };
  assert.match(m.noVa(recurso({ quiz, herramienta: 'QUIZ' })).mat, /respuestas correctas/);
  const f = await abrir({ aulas: [{ id: 'v', name: 'Vieja', role: 'teacher', archived: true }], aulaInicial: 'v' });
  try {
    await f.tocar('Seguir');
    assert.deepEqual(descendants(f.view.tree, n => n.type?.name === 'LlevarAulas')[0].props.aulas, []);
  } finally { f.view.close(); }
});
