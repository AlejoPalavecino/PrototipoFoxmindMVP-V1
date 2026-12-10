import test from 'node:test';
import assert from 'node:assert/strict';
import {
  foxyQuizBrief, foxyQuizFormat, foxyQuizQuestionCount, foxyQuizRequest, parseFoxyQuiz, foxyQuizActivityQuestions, foxyQuizComposition,
} from '../src/core/domain/foxy/foxy-quiz.ts';
import { foxyQuizInstruction, foxyQuizResponseSchema } from '../apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-prompt.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 9, TASK-005: «Mixto» combina los cuatro formatos (FX-3); el texto libre del quiz es opcional (9c.2).

const option = (text, correct) => ({ text, correct, feedback: correct ? 'Correcto.' : 'Revisá la definición.' });
const mixto = {
  objective: 'Reconocer las fases de la mitosis.',
  instructions: 'Respondé cada pregunta.',
  questions: [
    { prompt: '¿En qué fase se alinean los cromosomas?', options: [option('Metafase', true), option('Anafase', false), option('Telofase', false)] },
    { type: 'MULTIPLE', prompt: 'Marcá todas las fases de la mitosis.', options: [option('Profase', true), option('Metafase', true), option('Interfase', false)] },
    { prompt: 'La mitosis produce dos células hijas.', options: [option('Verdadero', true), option('Falso', false)] },
    { type: 'DEVELOPMENT', prompt: 'Explicá qué pasa en la anafase.', options: [], criteria: ['Nombra la separación de cromátidas hermanas.'] },
  ],
};

test('el pedido «Mixto» se lee de vuelta, sin texto del docente, y el mixto anterior sigue leyéndose', () => {
  const pedido = foxyQuizRequest(4, 'Temas: Mitosis.', 'ALL_FORMATS');
  assert.equal(pedido, 'Prepará un quiz interactivo de 4 preguntas.\nFormato: mixto, opción única, selección múltiple, verdadero o falso y desarrollo.\nTemas: Mitosis.');
  assert.deepEqual([foxyQuizQuestionCount(pedido), foxyQuizFormat(pedido), foxyQuizBrief(pedido)], [4, 'ALL_FORMATS', 'Temas: Mitosis.']);
  const anterior = 'Prepará un quiz interactivo de 3 preguntas.\nFormato: mixto, opción múltiple y verdadero o falso.\nMitosis';
  assert.deepEqual([foxyQuizFormat(anterior), foxyQuizBrief(anterior)], ['MIXED', 'Mitosis']);
});

test('«Mixto» acepta los cuatro formatos en un mismo quiz y se lleva al aula con cada tipo', () => {
  const quiz = parseFoxyQuiz(mixto, 4, 'ALL_FORMATS');
  assert.equal(foxyQuizComposition(quiz), '2 preguntas de opción única, 1 de selección múltiple y 1 de desarrollo');
  assert.deepEqual(foxyQuizActivityQuestions(quiz).map(question => question.type), ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'SINGLE_CHOICE', 'DEVELOPMENT']);
  // El mixto anterior sigue siendo sólo de opción única.
  assert.throws(() => parseFoxyQuiz(mixto, 4, 'MIXED'), /INVALID_INPUT/);
  assert.throws(() => parseFoxyQuiz(mixto, 3, 'ALL_FORMATS'), /INVALID_INPUT/, 'la cantidad pedida sigue rigiendo');
});

test('el esquema de «Mixto» admite las tres formas de pregunta y la instrucción nombra los cuatro formatos', () => {
  const items = foxyQuizResponseSchema(4, 'ALL_FORMATS').properties.quiz.anyOf[0].properties.questions.items;
  assert.equal(items.anyOf.length, 3);
  const [single, multiple, development] = items.anyOf;
  assert.deepEqual(single.required, ['prompt', 'options']);
  assert.deepEqual([multiple.properties.type.enum, multiple.properties.options.minItems], [['MULTIPLE'], 3]);
  assert.deepEqual([development.properties.type.enum, development.properties.options.maxItems], [['DEVELOPMENT'], 0]);
  const instruction = foxyQuizInstruction(4, 'ALL_FORMATS');
  for (const pattern of [/single answer/, /type MULTIPLE/, /«Verdadero» and «Falso»/, /type DEVELOPMENT/, /exactly 4 questions/]) assert.match(instruction, pattern);
  // Los formatos anteriores conservan su instrucción y su esquema.
  assert.match(foxyQuizInstruction(3, 'MIXED'), /^For this activity prepare a single-answer quiz with exactly 3 questions\. Mix formats/);
  assert.equal(foxyQuizResponseSchema(3, 'MIXED').properties.quiz.anyOf[0].properties.questions.items.anyOf, undefined);
});

test('la ventana del quiz propone «Mixto» y un quiz con el mixto anterior vuelve como «Mixto»', () => {
  const v = loadTsModule('apps/web/src/features/foxy/tools/foxy-ventanas.ts');
  const formatos = v.foxyVentanas.QUIZ.etapas[0].campos.find(campo => campo.k === 'formato').opciones;
  assert.deepEqual(formatos.map(opcion => opcion.valor), ['ALL_FORMATS', 'CHOICE', 'MULTIPLE', 'TRUE_FALSE', 'DEVELOPMENT']);
  assert.deepEqual(formatos[0], { valor: 'ALL_FORMATS', label: 'Mixto', desc: 'Combina los cuatro formatos' });
  assert.equal(v.foxyVentanas.QUIZ.etapas[0].campos.find(campo => campo.k === 'nota').opcional, true, 'el texto libre es opcional');
  assert.equal(v.valoresIniciales('QUIZ', '', [], false).formato, 'ALL_FORMATS');
  const anterior = 'Prepará un quiz interactivo de 3 preguntas.\nFormato: mixto, opción múltiple y verdadero o falso.\nMitosis';
  assert.deepEqual(v.valoresIniciales('QUIZ', anterior, [], false), { temas: '', nota: 'Mitosis', formato: 'ALL_FORMATS', cantidad: 3 });
  const pedido = v.pedidoVentana('QUIZ', { temas: 'Mitosis', nota: '', formato: 'ALL_FORMATS', cantidad: 4 }, () => []);
  assert.equal(foxyQuizFormat(pedido), 'ALL_FORMATS');
  const { foxyRequestDisplay } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-request-display.ts');
  assert.deepEqual(foxyRequestDisplay(pedido), { label: 'Quiz · 4 preguntas · Mixto, cuatro formatos', text: 'Temas: Mitosis.' });
});
