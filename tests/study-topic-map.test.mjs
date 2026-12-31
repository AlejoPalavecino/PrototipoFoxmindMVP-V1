import test from 'node:test';
import assert from 'node:assert/strict';
import { studyTopicMap, studyStrugglePattern, studyTopicMapRules } from '../src/core/domain/study/topic-map.ts';

const now = Date.parse('2026-12-03T12:00:00Z');
const daysAgo = days => new Date(now - days * 86_400_000).toISOString();
let serial = 0;
/** rows: [topicId, type, score | level, options?] */
function practice(days, rows, { unsure = [], title = 'Práctica', finalizedAt = days === null ? undefined : daysAgo(days), status = 'FINALIZED' } = {}) {
  const id = `p${++serial}`;
  const questions = rows.map(([topicId, type], index) => ({ id: `${id}q${index}`, topicId, type, prompt: `Consigna ${index + 1} de ${id}` }));
  const result = { questions: rows.flatMap(([topicId, type, score], index) => type === 'DEVELOPMENT' ? [] : [{ id: `${id}q${index}`, topicId, score }]) };
  const evaluations = rows.flatMap(([, type, value, errorType], index) => type === 'DEVELOPMENT' && typeof value === 'string'
    ? [{ questionId: `${id}q${index}`, level: value, errorType: value === 'ACHIEVED' ? null : errorType ?? 'CONCEPT' }]
    : type !== 'DEVELOPMENT' && errorType ? [{ questionId: `${id}q${index}`, level: 'PARTIAL', errorType }] : []);
  return { id, title, status, ...(finalizedAt ? { finalizedAt } : {}), questions, result,
    feedback: evaluations.length ? { status: 'COMPLETE', evaluations } : undefined, unsureQuestionIds: unsure.map(index => `${id}q${index}`) };
}
const topics = ['luz', 'sombra', 'color', 'lente', 'foco'].map(id => ({ id }));
const stateOf = (map, id) => map.topics.find(entry => entry.topicId === id).state;

test('F2: cada tema recibe uno de los cinco estados según la evidencia de la carpeta', () => {
  const practices = [
    practice(2, [['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1], ['sombra', 'SINGLE', 0.5]]),
    practice(1, [['luz', 'MULTIPLE', 1], ['luz', 'TRUE_FALSE', 1], ['color', 'SINGLE', 0], ['lente', 'SINGLE', 1]]),
    practice(40, [['lente', 'SINGLE', 1], ['lente', 'SINGLE', 1]]),
    practice(5, [['color', 'SINGLE', 0], ['color', 'DEVELOPMENT', 'REVIEW', 'PROMPT_READING']]),
    practice(1, [['foco', 'SINGLE', 1]], { status: 'IN_PROGRESS' }),
  ];
  const map = studyTopicMap(topics, practices, now);
  assert.deepEqual(map.topics.map(entry => [entry.topicId, entry.state]), [
    ['luz', 'MASTERED'], ['sombra', 'ON_TRACK'], ['color', 'STRUGGLING'], ['lente', 'MASTERED'], ['foco', 'UNPRACTICED'],
  ]);
  const color = map.topics.find(entry => entry.topicId === 'color');
  assert.equal(color.evidence, 3);
  assert.equal(color.practices, 2);
  assert.equal(color.lastPracticedAt, daysAgo(1));
  assert.deepEqual(color.errorTypes, [{ type: 'PROMPT_READING', count: 1 }]);
  // Lo logrado hace más de tres semanas pasa a «Para repasar».
  const old = studyTopicMap(topics, [practice(30, [['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1]])], now);
  assert.equal(stateOf(old, 'luz'), 'TO_REVIEW');
  assert.equal(studyTopicMapRules.reviewAfterDays, 21);
  // Sin fecha no se puede afirmar que sea reciente.
  assert.equal(stateOf(studyTopicMap(topics, [practice(null, [['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1]])], now), 'luz'), 'TO_REVIEW');
});

test('F2: un acierto con duda no alcanza para «Lo tenés» y un desarrollo sin devolución no cuenta', () => {
  const unsure = studyTopicMap(topics, [practice(1, [['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1]], { unsure: [0, 1, 2] })], now);
  assert.equal(stateOf(unsure, 'luz'), 'ON_TRACK');
  assert.equal(unsure.topics[0].unsure, 3);
  const pending = practice(1, [['luz', 'DEVELOPMENT', undefined]]);
  const map = studyTopicMap(topics, [pending], now);
  assert.equal(stateOf(map, 'luz'), 'UNPRACTICED');
  assert.equal(map.topics[0].evidence, 0);
});

test('F2: «Qué me está costando» muestra hasta tres temas con su patrón y las preguntas recientes', () => {
  const practices = [
    practice(9, [['luz', 'DEVELOPMENT', 'REVIEW', 'PROCEDURE'], ['sombra', 'SINGLE', 0], ['color', 'SINGLE', 0], ['lente', 'SINGLE', 0]], { title: 'Primera' }),
    practice(6, [['luz', 'DEVELOPMENT', 'PARTIAL', 'PROCEDURE'], ['luz', 'SINGLE', 0], ['sombra', 'SINGLE', 0], ['color', 'SINGLE', 0], ['lente', 'SINGLE', 0]], { title: 'Segunda' }),
    practice(3, [['luz', 'DEVELOPMENT', 'REVIEW', 'CONCEPT'], ['sombra', 'SINGLE', 0], ['color', 'SINGLE', 0.5]], { title: 'Tercera' }),
  ];
  const map = studyTopicMap(topics, practices, now);
  assert.deepEqual(map.topics.filter(entry => entry.state === 'STRUGGLING').map(entry => entry.topicId), ['luz', 'sombra', 'color', 'lente']);
  // Más prácticas flojas primero; con empate, la última peor primero.
  assert.deepEqual(map.struggles.map(item => [item.topicId, item.weakPractices]), [['luz', 3], ['sombra', 3], ['lente', 2]]);
  const luz = map.struggles[0];
  assert.equal(luz.errorType, 'PROCEDURE');
  assert.equal(luz.questionType, 'DEVELOPMENT');
  assert.deepEqual(luz.misses.map(miss => miss.practiceTitle), ['Tercera', 'Segunda', 'Segunda'], 'las tres más recientes, primero la última');
  assert.equal(studyStrugglePattern(luz), 'Se repitió en 3 prácticas, sobre todo en preguntas de desarrollo. Lo que más cuesta es los pasos para resolver.');
  assert.equal(studyStrugglePattern(map.struggles[1]), 'Se repitió en 3 prácticas, sobre todo en preguntas de opción única.');
});

test('F2: un tema recuperado se celebra una semana y la racha mide la persistencia para el docente (D5.1)', () => {
  const struggled = [practice(12, [['luz', 'SINGLE', 0]]), practice(10, [['luz', 'SINGLE', 0]])];
  const recovered = [...struggled, practice(2, [['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1]])];
  assert.deepEqual(studyTopicMap(topics, recovered, now).recovered, ['luz']);
  assert.deepEqual(studyTopicMap(topics, recovered, now + 6 * 86_400_000).recovered, [], 'pasada la semana se retira');
  const short = studyTopicMap(topics, struggled, now).topics[0];
  assert.equal(short.state, 'STRUGGLING');
  assert.equal(short.strugglingSince, daysAgo(10), 'la racha empieza cuando el tema entra en «Te está costando»');
  assert.equal(short.persistent, false);
  const long = studyTopicMap(topics, [...struggled, practice(1, [['luz', 'SINGLE', 0]])], now).topics[0];
  assert.equal(long.strugglingSince, daysAgo(10));
  assert.equal(long.persistent, true, 'sigue costando en prácticas separadas por siete días o más');
  assert.equal(studyTopicMap(topics, recovered, now).topics[0].persistent, false, 'cuando mejora, la señal se retira sola');
});

test('F2: el riel nombra el estado de cada tema y el panel ofrece el circuito de recuperación', async () => {
  const { loadTsModule } = await import('./helpers/load-ts-module.mjs');
  const { descendants } = await import('./agenda-ui-helpers.test.mjs');
  const { StudyRail } = loadTsModule('apps/web/src/features/study/workspace/study-rail.tsx');
  const folder = { id: 'f', name: 'Fotografía', bannerKey: 'x', units: [{ id: 'u', title: 'Unidad', topics: [
    { id: 'luz', title: 'Luz' }, { id: 'sombra', title: 'Sombra' }, { id: 'color', title: 'Color' }] }] };
  const practices = [practice(9, [['sombra', 'SINGLE', 0], ['luz', 'SINGLE', 1]]), practice(2, [['sombra', 'SINGLE', 0], ['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1]])];
  const calls = [];
  const tree = StudyRail({ detail: { folder, sources: [], practices, exams: [], scheduledReviewSessions: [] }, selected: [], disabled: false, sourceCount: 0,
    onTopic() {}, onAddMaterial() {}, onRecover: (step, id) => calls.push([step, id]), now });
  const text = node => [node.props.children].flat().filter(part => typeof part === 'string').join('');
  assert.deepEqual(descendants(tree, node => node.type === 'small' && /fmr-estudio-s-rail-state/.test(node.props.className ?? '')).map(text), ['Lo tenés', 'Te está costando']);
  const [panel] = descendants(tree, node => node.type?.name === 'StudyStruggles');
  const expanded = panel.type(panel.props);
  assert.match(text(descendants(expanded, node => node.type === 'p')[0]), /Se repitió en 2 prácticas/);
  const buttons = descendants(expanded, node => node.type === 'button');
  assert.deepEqual(buttons.map(node => node.props['aria-label']), ['Explicar de otra forma: Sombra', 'Practicar sólo este punto: Sombra',
    'Comprobar con preguntas nuevas: Sombra', 'Agendar un repaso: Sombra']);
  buttons.forEach(node => node.props.onClick());
  assert.deepEqual(calls, [['EXPLAIN', 'sombra'], ['PRACTICE', 'sombra'], ['CHECK', 'sombra'], ['SCHEDULE', 'sombra']]);
  const { studyPracticeNextSteps } = loadTsModule('apps/web/src/features/study/practice/study-practice-next-steps.ts');
  const opened = [];
  const steps = studyPracticeNextSteps({ known: [{ id: 'sombra' }], close: () => true, select: ids => opened.push(['select', ids]),
    chooseTool: tool => opened.push(['tool', tool.kind]), choose() {}, plan: ids => opened.push(['plan', ids]) });
  ['EXPLAIN', 'PRACTICE', 'CHECK', 'SCHEDULE'].forEach(step => steps.onRecover(step, 'sombra'));
  assert.deepEqual(opened, [['select', ['sombra']], ['tool', 'EXPLANATION'], ['select', ['sombra']], ['tool', 'EXERCISE'],
    ['select', ['sombra']], ['tool', 'QUIZ'], ['plan', ['sombra']]]);
});

test('F2: el repaso prioriza lo que cuesta y Foxy sugiere por dónde seguir (D2)', async () => {
  const { prioritizeStudyTopics, studySuggestedTopic } = await import('../src/core/domain/study/topic-map.ts');
  const plan = [{ id: 'luz', title: 'Luz' }, { id: 'sombra', title: 'Sombra' }, { id: 'color', title: 'Color' }, { id: 'lente', title: 'Lente' }];
  const practices = [
    practice(40, [['lente', 'SINGLE', 1], ['lente', 'SINGLE', 1], ['lente', 'SINGLE', 1]]),
    practice(5, [['color', 'SINGLE', 0], ['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1], ['luz', 'SINGLE', 1]]),
    practice(2, [['color', 'SINGLE', 0]]),
  ];
  assert.deepEqual(prioritizeStudyTopics(plan, practices, now).map(topic => topic.id), ['color', 'lente', 'sombra', 'luz'],
    'cuesta, para repasar, sin practicar y logrado; entre iguales manda el plan');
  assert.deepEqual(prioritizeStudyTopics(plan, [], now).map(topic => topic.id), ['luz', 'sombra', 'color', 'lente']);
  assert.deepEqual(studySuggestedTopic(studyTopicMap(plan, practices, now)), { topicId: 'color', state: 'STRUGGLING' });
  assert.deepEqual(studySuggestedTopic(studyTopicMap(plan, practices.slice(0, 1), now)), { topicId: 'lente', state: 'TO_REVIEW' });
  assert.equal(studySuggestedTopic(studyTopicMap(plan, [], now)), undefined, 'sin evidencia no sugiere nada');

  const { loadTsModule } = await import('./helpers/load-ts-module.mjs');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { createElement } = await import('react');
  // 11g: la sugerencia vive en la bienvenida del chat común (SugerenciaEstudio); 11n retiró la bienvenida anterior.
  const { SugerenciaEstudio } = loadTsModule('apps/web/src/features/study/workspace/study-carpeta.tsx');
  const { sugerenciaCarpeta } = loadTsModule('apps/web/src/features/study/conversations/presentation/study-hilo.tsx');
  const sugerencia = (topicTitle, state) => renderToStaticMarkup(createElement(SugerenciaEstudio, { sugerencia: { topicTitle, state, onAccept() {} }, deshabilitado: false }));
  const html = sugerencia('Color', 'STRUGGLING');
  assert.match(html, /Color.*La última vez te costó\. ¿Lo vemos de nuevo, despacio\?.*Ver este tema/s);
  assert.match(html, /Ahora no/);
  assert.doesNotMatch(html.replace(/<[^>]+>/g, ''), /nota|%|\d+ de \d+/u, 'nunca aparece como nota');
  assert.match(sugerencia('Lente', 'TO_REVIEW'), /Lente.*Hace un tiempo que no lo practicás\. ¿Lo comprobamos con unas preguntas\?.*Comprobar este tema/s);
  assert.equal(sugerenciaCarpeta({ practices: [], folder: { units: [{ topics: [{ id: 'color', title: 'Color' }] }] } }, () => {}), undefined, 'sin evidencia no hay sugerencia');
});
