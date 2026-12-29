import { strictObject } from '../curriculum/plan.ts';
import type { ActivityQuestion } from '../activities/activity-generation.ts';
import { arrangeChoices } from '../activities/choice-order.ts';

export const foxyQuizFence = '~~~foxy-quiz-v1\n';
const quizRequest = /^Prepará un quiz interactivo de ([1-9]|10) preguntas?\.$/mu;
export type FoxyQuizOption = { text: string; correct: boolean; feedback: string };
/**
 * A question without `type` is single-answer: every quiz saved before F3 reads the same.
 * MULTIPLE has two or more correct options; DEVELOPMENT has no options and carries the teacher's grading criteria.
 */
export type FoxyQuizQuestion =
  | { prompt: string; options: FoxyQuizOption[] }
  | { type: 'MULTIPLE'; prompt: string; options: FoxyQuizOption[] }
  | { type: 'DEVELOPMENT'; prompt: string; options: []; criteria: string[] };
export type FoxyQuiz = {
  objective: string;
  instructions: string;
  questions: FoxyQuizQuestion[];
};
export const foxyQuizQuestionKind = (question: FoxyQuizQuestion) => 'type' in question ? question.type : 'SINGLE';

export function foxyQuizQuestionCount(message: string): number | null {
  const match = quizRequest.exec(message);
  return match ? Number(match[1]) : null;
}

/**
 * Question format of a teacher quiz. CHOICE, TRUE_FALSE and MIXED are single-answer, as before F3;
 * MULTIPLE (selección múltiple) and DEVELOPMENT (desarrollo con criterios) were added in F3.
 * ALL_FORMATS (corte 9, FX-3) is the «Mixto» the teacher picks now: the four formats in one quiz. MIXED stays readable
 * for the quizzes already asked for, and is no longer offered.
 */
export type FoxyQuizFormat = 'CHOICE' | 'TRUE_FALSE' | 'MIXED' | 'MULTIPLE' | 'DEVELOPMENT' | 'ALL_FORMATS';
const formatLines: Record<Exclude<FoxyQuizFormat, 'CHOICE'>, string> = {
  TRUE_FALSE: 'Formato: verdadero o falso.',
  MIXED: 'Formato: mixto, opción múltiple y verdadero o falso.',
  MULTIPLE: 'Formato: selección múltiple.',
  DEVELOPMENT: 'Formato: desarrollo con criterios.',
  ALL_FORMATS: 'Formato: mixto, opción única, selección múltiple, verdadero o falso y desarrollo.',
};
const formatLine = new RegExp(`^(?:${Object.values(formatLines).map(line => line.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|')})$`, 'mu');
const formatByLine = Object.fromEntries(Object.entries(formatLines).map(([format, line]) => [line, format as FoxyQuizFormat]));

export function foxyQuizRequest(count: number, brief: string, format: FoxyQuizFormat = 'CHOICE') {
  // Multiple choice keeps the historical request so saved conversations read the same.
  const head = `Prepará un quiz interactivo de ${count} ${count === 1 ? 'pregunta' : 'preguntas'}.`;
  return format === 'CHOICE' ? `${head}\n${brief}` : `${head}\n${formatLines[format]}\n${brief}`;
}

export function foxyQuizFormat(message: string): FoxyQuizFormat {
  if (foxyQuizQuestionCount(message) === null) return 'CHOICE';
  const match = formatLine.exec(message);
  return match ? formatByLine[match[0]] ?? 'CHOICE' : 'CHOICE';
}

export function foxyQuizBrief(message: string) {
  return message.replace(quizRequest, '').replace(formatLine, '').trim();
}

function quizText(value: unknown, maximum: number) {
  if (typeof value !== 'string' || !value.trim() || [...value].length > maximum
    || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(value)) throw new Error('INVALID_INPUT');
  return value.trim();
}

/** Every criterion of a development question, as the teacher-only grading rubric of the activity (≤ 5000 characters). */
export const foxyQuizCriteriaLimit = 5000;
export function foxyQuizGradingCriteria(quiz: FoxyQuiz): string {
  return quiz.questions.flatMap((question, index) => 'criteria' in question
    ? [`Pregunta ${index + 1}:\n${question.criteria.map(criterion => `- ${criterion}`).join('\n')}`] : []).join('\n\n');
}

function quizOptions(value: unknown): FoxyQuizOption[] {
  if (!Array.isArray(value) || value.length < 2 || value.length > 5) throw new Error('INVALID_INPUT');
  const options = value.map((item) => {
    const option = strictObject(item, ['text', 'correct', 'feedback']);
    if (typeof option.correct !== 'boolean') throw new Error('INVALID_INPUT');
    return { text: quizText(option.text, 500), correct: option.correct, feedback: quizText(option.feedback, 400) };
  });
  if (new Set(options.map((option) => option.text.toLocaleLowerCase('es'))).size !== options.length) throw new Error('INVALID_INPUT');
  return options;
}

function parseQuestion(item: unknown): FoxyQuizQuestion {
  const typed = item !== null && typeof item === 'object' && Object.hasOwn(item, 'type');
  const kind = typed ? (item as { type: unknown }).type : 'SINGLE';
  if (kind === 'DEVELOPMENT') {
    const question = strictObject(item, ['type', 'prompt', 'options', 'criteria']);
    if (!Array.isArray(question.options) || question.options.length || !Array.isArray(question.criteria)
      || !question.criteria.length || question.criteria.length > 5) throw new Error('INVALID_INPUT');
    const criteria = question.criteria.map(criterion => quizText(criterion, 300));
    if (new Set(criteria.map(criterion => criterion.toLocaleLowerCase('es'))).size !== criteria.length) throw new Error('INVALID_INPUT');
    return { type: 'DEVELOPMENT', prompt: quizText(question.prompt, 2000), options: [], criteria };
  }
  if (kind !== 'MULTIPLE' && kind !== 'SINGLE') throw new Error('INVALID_INPUT');
  const question = strictObject(item, kind === 'MULTIPLE' ? ['type', 'prompt', 'options'] : ['prompt', 'options']);
  const options = quizOptions(question.options);
  const correct = options.filter((option) => option.correct).length;
  // Selección múltiple: two or more correct options and at least one that is not.
  if (kind === 'MULTIPLE' ? correct < 2 || correct === options.length || options.length < 3 : correct !== 1) throw new Error('INVALID_INPUT');
  const prompt = quizText(question.prompt, 2000);
  return kind === 'MULTIPLE' ? { type: 'MULTIPLE', prompt, options } : { prompt, options };
}

/** With `format`, a generated quiz must match what the teacher asked for; saved quizzes are read without it. */
function fitsFormat(question: FoxyQuizQuestion, format: FoxyQuizFormat) {
  if (format === 'ALL_FORMATS') return true;
  const kind = foxyQuizQuestionKind(question);
  // Not every provider can enforce list sizes through the response schema.
  if (format === 'TRUE_FALSE' && question.options.length !== 2) return false;
  return format === 'MULTIPLE' || format === 'DEVELOPMENT' ? kind === format : kind === 'SINGLE';
}

export function parseFoxyQuiz(value: unknown, count?: number, format?: FoxyQuizFormat): FoxyQuiz {
  const quiz = strictObject(value, ['objective', 'instructions', 'questions']);
  if (!Array.isArray(quiz.questions) || !quiz.questions.length || quiz.questions.length > 10
    || (count !== undefined && quiz.questions.length !== count)) throw new Error('INVALID_INPUT');
  const questions = quiz.questions.map(parseQuestion);
  if (new Set(questions.map((question) => question.prompt.toLocaleLowerCase('es'))).size !== questions.length
    || (format && !questions.every(question => fitsFormat(question, format)))) throw new Error('INVALID_INPUT');
  const parsed = { objective: quizText(quiz.objective, 1400), instructions: quizText(quiz.instructions, 5000), questions };
  if ([...foxyQuizGradingCriteria(parsed)].length > foxyQuizCriteriaLimit) throw new Error('INVALID_INPUT');
  return parsed;
}

/** Reorders the options of a freshly generated quiz; saved quizzes keep the order the teacher sees. */
export function arrangeFoxyQuizOptions(quiz: FoxyQuiz): FoxyQuiz {
  return { ...quiz, questions: quiz.questions.map((question, index) => 'criteria' in question ? question : ({
    ...question,
    options: arrangeChoices(question.options, `${index}\u0000${question.prompt}\u0000${question.options.map(option => option.text).join('\u0000')}`),
  })) };
}

export function encodeFoxyQuiz(quiz: FoxyQuiz) {
  return `${foxyQuizFence}${JSON.stringify(quiz)}\n~~~`;
}

export function readFoxyQuiz(markdown: string): FoxyQuiz | null {
  if (!markdown.startsWith(foxyQuizFence) || !markdown.endsWith('\n~~~') || markdown.length > 50000) return null;
  try {
    return parseFoxyQuiz(JSON.parse(markdown.slice(foxyQuizFence.length, -4)));
  } catch {
    return null;
  }
}

/** Single → SINGLE_CHOICE (EXACT); multiple → MULTIPLE_CHOICE (PARTIAL); development → DEVELOPMENT without options. */
export function foxyQuizActivityQuestions(quiz: FoxyQuiz): ActivityQuestion[] {
  return quiz.questions.map((question) => {
    const kind = foxyQuizQuestionKind(question);
    const options = question.options.map(({ text, correct }) => ({ text, correct }));
    return kind === 'DEVELOPMENT' ? { type: 'DEVELOPMENT', prompt: question.prompt, points: '1', scoringRule: null, options: [] }
      : { type: kind === 'MULTIPLE' ? 'MULTIPLE_CHOICE' : 'SINGLE_CHOICE', prompt: question.prompt, points: '1',
        scoringRule: kind === 'MULTIPLE' ? 'PARTIAL' : 'EXACT', options };
  });
}

/** «3 preguntas de opción única», «2 de selección múltiple y 1 de desarrollo». */
export function foxyQuizComposition(quiz: FoxyQuiz): string {
  const labels = { SINGLE: 'opción única', MULTIPLE: 'selección múltiple', DEVELOPMENT: 'desarrollo' } as const;
  const counts = new Map<keyof typeof labels, number>();
  for (const question of quiz.questions) counts.set(foxyQuizQuestionKind(question), (counts.get(foxyQuizQuestionKind(question)) ?? 0) + 1);
  const parts = [...counts].map(([kind, count], index) =>
    `${count} ${index === 0 ? (count === 1 ? 'pregunta' : 'preguntas') + ' ' : ''}de ${labels[kind]}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts.at(-1)}` : parts[0]!;
}
