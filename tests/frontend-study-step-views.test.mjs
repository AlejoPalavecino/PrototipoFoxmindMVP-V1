import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

const presentation = 'apps/web/src/features/study/practice/presentation/';
/** El informe de una práctica anterior a las evaluaciones por pregunta: la devolución es un solo texto. */
const legacyReport = (feedback, answer) => {
  const { InformePractica } = loadTsModule(`${presentation}study-practice-informe.tsx`);
  const practice = { id: 'p', kind: 'QUIZ', status: 'FINALIZED', questions: [{ id: 'q', type: 'DEVELOPMENT', prompt: 'Calculá' }], answers: { q: answer }, feedback };
  return renderToStaticMarkup(createElement(InformePractica, { practice, practices: [practice], topics: [] }));
};

test('practice feedback renders legacy model line breaks without leaking an orphan emphasis marker', () => {
  for (const feedback of [
    String.raw`Buen comienzo.\n\n Acierto: Multiplicaste por 50.\n Mejora prioritaria: Revisá la unidad.\n Próximo paso:* Deducí la medida del plano.`,
    { status: 'COMPLETE', markdown: String.raw`Buen comienzo.\n\n Acierto: Multiplicaste por 50.\n Mejora prioritaria: Revisá la unidad.\n Próximo paso:* Deducí la medida del plano.` },
  ]) {
    const html = legacyReport(feedback, 'x');
    assert.match(html, /<p>Buen comienzo\.<\/p>/);
    assert.match(html, /Próximo paso: Deducí la medida del plano\./);
    assert.doesNotMatch(html, /\\n|paso:\*/);
  }
});

test('practice feedback keeps deliberate emphasis, multiplication, inline literals and learner answers', () => {
  const html = legacyReport({ status: 'COMPLETE', markdown: '**Próximo paso:** Compará 2 * 50.\n\nMostrá `\\n` y escribí *metro*.' }, String.raw`2 * 50\n100`);
  assert.match(html, /<strong>Próximo paso:<\/strong> Compará 2 × 50\./);
  assert.match(html, /<code>\\n<\/code> y escribí <em>metro<\/em>/);
  assert.match(html, /Respondiste:<\/b> 2 \* 50\\n100/);
});

test('practice question presenter preserves selected answers and emits the existing answer value', () => {
  const { renderStudyPracticeQuestion } = loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-question.tsx');
  const changes = [];
  const tree = renderStudyPracticeQuestion({
    question: { id: 'q', type: 'MULTIPLE', prompt: 'Elegí', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] },
    index: 0, total: 1, busy: false, heading: { current: null }, answers: { q: ['a'] },
    change: (id, value) => changes.push([id, value]),
  });
  const inputs = descendants(tree, node => node.type === 'input');
  assert.equal(inputs[0].props.checked, true);
  assert.equal(inputs[1].props.checked, false);
  inputs[1].props.onChange({ target: { checked: true } });
  assert.deepEqual(changes, [['q', ['a', 'b']]]);
});

test('review session and Agenda confirmation show the suggested or edited activity before saving', () => {
  const base = 'apps/web/src/features/study/practice/exam-planning/';
  const { renderStudyExamSessions } = loadTsModule(base + 'study-exam-sessions.tsx');
  const { renderStudyExamAgendaConfirmation } = loadTsModule(base + 'study-exam-agenda-confirmation.tsx');
  const session = { id: 'one', topicIds: ['t'], title: 'Escala', startAt: '2099-02-01T17:00Z', endAt: '2099-02-01T17:25Z', minutes: 25 };
  const activities = new Map([['one', 'Explicá el procedimiento sin mirar el material.'], ['two', 'No seleccionada']]);
  const props = { exam: { timeZone: 'UTC', sessions: [session] }, sessions: [session], activities, scheduled: new Map(), selection: ['one'], busy: false, saving: false, error: '',
    setSelection() {}, setEditing() {}, setConfirmation() {}, onConfirm() {}, allTopics: [{ id: 't', title: 'Escala' }],
    longDate: () => '1 de febrero', local: value => value.slice(0, 16) };
  for (const render of [renderStudyExamSessions, renderStudyExamAgendaConfirmation]) {
    const tree = render(props);
    const text = renderToStaticMarkup(tree);
    assert.match(text, /Explicá el procedimiento sin mirar el material/);
    assert.doesNotMatch(text, /No seleccionada/);
  }
});

test('wizard program presenter preserves the upload control callbacks without submitting or uploading', () => {
  const { renderStudyFolderProgram } = loadTsModule('apps/web/src/features/study/folders/wizard/study-folder-program.tsx');
  let uploads = 0;
  const onFile = async () => { uploads += 1; };
  const planSource = { file: { id: 'file', name: 'Plan', ready: true }, uploading: false, disabled: false,
    fileUrl: id => `/fixture/${id}`, onFile, onError() {}, onRefresh() {}, onRemoveFile() {} };
  const tree = renderStudyFolderProgram({ origin: 'program', linked: '', classrooms: [], planSource, onOrigin() {}, onClassroom() {} });
  assert.equal(uploads, 0);
  const source = descendants(tree, node => node.type?.name === 'FuentePrograma')[0];
  assert.equal(source.props.onFile, onFile);
  assert.equal(source.props.file, planSource.file);
});

test('wizard origin is one question: by hand needs no file and the classroom option shows only its picker', () => {
  const { renderStudyFolderProgram } = loadTsModule('apps/web/src/features/study/folders/wizard/study-folder-program.tsx');
  const chosen = [];
  const base = { linked: '', classrooms: [{ id: 'room', name: 'Fotografía y luz', academicYear: 2026 }], planSource: { file: null }, onOrigin: value => chosen.push(value), onClassroom() {} };
  const empty = renderStudyFolderProgram({ ...base, origin: null });
  const radios = descendants(empty, node => node.type === 'input' && node.props.name === 'study-origin');
  assert.deepEqual(radios.map(node => node.props['aria-label']), ['Del aula', 'De mi programa', 'A mano']);
  assert.equal(descendants(empty, node => node.type?.name === 'FuentePrograma').length, 0, 'no pide archivo antes de elegir');
  radios.forEach(node => node.props.onChange());
  assert.deepEqual(chosen, ['classroom', 'program', 'manual']);
  const manual = renderToStaticMarkup(renderStudyFolderProgram({ ...base, origin: 'manual' }));
  assert.match(manual, /Empezás con una unidad vacía/);
  assert.doesNotMatch(manual, /study-classroom/);
  const classroom = renderStudyFolderProgram({ ...base, origin: 'classroom', linked: 'room' });
  assert.equal(descendants(classroom, node => node.type === 'input' && node.props.name === 'study-classroom')[0].props.checked, true);
  assert.equal(descendants(classroom, node => node.type?.name === 'FuentePrograma').length, 0);
});

test('practice result offers next steps: missed topics first, review plan always', () => {
  const { AccionesInforme } = loadTsModule(`${presentation}study-practice-informe.tsx`);
  const question = { id: 'q', topicId: 't2', type: 'SINGLE', prompt: 'P', options: [{ id: 'a', text: 'A' }] };
  const withScore = score => ({ id: 'p', kind: 'QUIZ', status: 'FINALIZED', questions: [question], answers: { q: ['a'] }, result: { questions: [{ id: 'q', topicId: 't2', score }] } });
  const chosen = [], base = { topics: [{ id: 't2', title: 'Fracciones' }], deshabilitado: false };
  const buttons = tree => descendants(tree, node => node.type?.name === 'Boton');
  const labels = tree => buttons(tree).map(node => [node.props.children].flat().filter(part => typeof part === 'string').join(''));
  const missed = AccionesInforme({ ...base, practice: withScore(0), onPracticeMissed: ids => chosen.push(['missed', ids]), onPlanReview: ids => chosen.push(['plan', ids]) });
  assert.deepEqual(labels(missed), ['Practicar lo que falló', 'Organizar mi repaso']);
  buttons(missed).forEach(node => node.props.onClick());
  assert.deepEqual(chosen, [['missed', ['t2']], ['plan', ['t2']]]);
  assert.deepEqual(labels(AccionesInforme({ ...base, practice: withScore(1), onPracticeMissed() {}, onPlanReview() {} })), ['Organizar mi repaso']);
  assert.deepEqual(labels(AccionesInforme({ ...base, practice: withScore(0) })), [], 'sin acciones no promete pasos');
});

test('the practice sheet names each stop by how it went and takes the student there', () => {
  const { HojaDePractica } = loadTsModule(`${presentation}study-practice-hoja.tsx`);
  const options = [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }];
  const question = (id, extra) => ({ id, type: 'SINGLE', prompt: id, options, correctOptionIds: ['a'], ...extra });
  const questions = [question('a'), question('b'), question('c', { type: 'MULTIPLE', correctOptionIds: ['a', 'b'] }), question('d'), question('e')];
  const visited = [], props = { practice: { questions }, answers: { a: ['a'], b: ['b'], c: ['a'], d: ['b'] }, confirmadas: new Set(['a', 'b', 'c']), alMomento: true };
  const sheet = createElement(HojaDePractica, { ...props, ir: { actual: 4, dudas: ['b'], unidad: 'Pregunta', onIr: i => visited.push(i) } });
  const html = renderToStaticMarkup(sheet);
  assert.deepEqual([...html.matchAll(/aria-label="([^"]+)"/g)].map(([, label]) => label), ['Pregunta 1, correcta', 'Pregunta 2, para repasar, no estás seguro',
    'Pregunta 3, parcialmente correcta', 'Pregunta 4, respondida', 'Pregunta 5, sin responder'], 'elegida sin confirmar no adelanta si está bien');
  assert.match(html, /aria-current="step" aria-label="Pregunta 5, sin responder"/);
  const grid = HojaDePractica(sheet.props);
  descendants(grid.type(grid.props), node => node.type === 'button')[1].props.onClick();
  assert.deepEqual(visited, [1]);
  assert.doesNotMatch(renderToStaticMarkup(createElement(HojaDePractica, props)), /<button/, 'en la tarjeta es sólo un dibujo');
  const atTheEnd = renderToStaticMarkup(createElement(HojaDePractica, { ...props, alMomento: false, ir: { actual: 0, dudas: [], unidad: 'Pregunta', onIr() {} } }));
  assert.doesNotMatch(atTheEnd, /correcta|para repasar/, 'con la corrección al final no se adelanta nada');
});
