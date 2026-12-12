import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

test('practice feedback renders legacy model line breaks without leaking an orphan emphasis marker', () => {
  const { renderStudyPracticeFeedback } = loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-feedback.tsx');
  for (const feedback of [
    String.raw`Buen comienzo.\n\n Acierto: Multiplicaste por 50.\n Mejora prioritaria: Revisá la unidad.\n Próximo paso:* Deducí la medida del plano.`,
    { status: 'COMPLETE', markdown: String.raw`Buen comienzo.\n\n Acierto: Multiplicaste por 50.\n Mejora prioritaria: Revisá la unidad.\n Próximo paso:* Deducí la medida del plano.` },
  ]) {
    const html = renderToStaticMarkup(renderStudyPracticeFeedback({
      practice: { questions: [], feedback }, heading: { current: null }, hasDevelopmentAnswers: true,
      answerText: () => '', feedbackComplete: true, busy: false, onRetryFeedback() {},
    }));
    assert.match(html, /<p>Buen comienzo\.<\/p>/);
    assert.match(html, /Próximo paso: Deducí la medida del plano\./);
    assert.doesNotMatch(html, /\\n|paso:\*/);
  }
});

test('practice feedback keeps deliberate emphasis, multiplication, inline literals and learner answers', () => {
  const { renderStudyPracticeFeedback } = loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-feedback.tsx');
  const html = renderToStaticMarkup(renderStudyPracticeFeedback({
    practice: { questions: [{ id: 'q', prompt: 'Calculá' }], feedback: { status: 'COMPLETE',
      markdown: '**Próximo paso:** Compará 2 * 50.\n\nMostrá `\\n` y escribí *metro*.' } },
    heading: { current: null }, hasDevelopmentAnswers: true, answerText: () => String.raw`2 * 50\n100`,
    feedbackComplete: true, busy: false, onRetryFeedback() {},
  }));
  assert.match(html, /<strong>Próximo paso:<\/strong> Compará 2 \* 50\./);
  assert.match(html, /<code>\\n<\/code> y escribí <em>metro<\/em>/);
  assert.match(html, /Tu respuesta: 2 \* 50\\n100/);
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
  const props = { exam: {}, sessions: [session], activities, scheduled: new Map(), selection: ['one'], busy: false, saving: false, error: '',
    setSelection() {}, setEditing() {}, setConfirmation() {}, onConfirm() {}, allTopics: [{ id: 't', title: 'Escala' }],
    longDate: () => '1 de febrero', local: value => value.slice(0, 16) };
  for (const render of [renderStudyExamSessions, renderStudyExamAgendaConfirmation]) {
    const tree = render(props);
    const text = descendants(tree, node => node.type === 'p' && typeof node.props.children === 'string')
      .map(node => node.props.children).join(' ');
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
  const { renderStudyPracticeFeedback } = loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-feedback.tsx');
  const base = { practice: { questions: [] }, heading: { current: null }, hasDevelopmentAnswers: false, answerText: () => '', feedbackComplete: true, busy: false, onRetryFeedback() {} };
  const chosen = [];
  const tree = renderStudyPracticeFeedback({ ...base, missedTopics: ['t2'], onPracticeMissed: ids => chosen.push(['missed', ids]), onPlanReview: ids => chosen.push(['plan', ids]) });
  const buttons = descendants(tree, node => node.type === 'button');
  const labels = buttons.map(node => [node.props.children].flat().filter(part => typeof part === 'string').join(''));
  assert.deepEqual(labels, ['Practicar sólo lo que fallé', 'Agendar un repaso']);
  buttons.forEach(node => node.props.onClick());
  assert.deepEqual(chosen, [['missed', ['t2']], ['plan', ['t2']]]);
  const allRight = renderToStaticMarkup(renderStudyPracticeFeedback({ ...base, missedTopics: [], onPracticeMissed() {}, onPlanReview() {} }));
  assert.doesNotMatch(allRight, /Practicar sólo lo que fallé/);
  assert.match(allRight, /Respondiste todo bien/);
  assert.doesNotMatch(renderToStaticMarkup(renderStudyPracticeFeedback(base)), /¿Y ahora\?/, 'sin acciones no promete pasos');
});

test('practice trail names each stop by how it went', () => {
  const { renderStudyPracticeProgress } = loadTsModule('apps/web/src/features/study/practice/presentation/study-practice-progress.tsx');
  const questions = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const states = { a: 'correct', b: 'review', c: 'pending' };
  const html = renderToStaticMarkup(renderStudyPracticeProgress({ practice: { questions }, empty: 1, index: 2, step: q => states[q.id], guided: true, setIndex() {} }));
  assert.match(html, /aria-label="Pregunta 1, correcta" class="fmr-es-correct  fmr-es-answered"/);
  assert.match(html, /aria-label="Pregunta 2, para repasar" class="fmr-es-review  fmr-es-answered"/);
  assert.match(html, /aria-label="Pregunta 3" aria-current="step"/);
});
