import type { StudyPractice } from '../../model/study-contracts.ts';
import { practiceQuestionOutcomes } from './study-practice-results.ts';
import {
  developmentErrorLabels, developmentLevelLabels, practiceEvaluations,
  type DevelopmentErrorType, type StudyDevelopmentEvaluation,
} from '../../model/study-practice-options.ts';
import { foxMindDocumentToMarkdown, type FoxMindBlock, type FoxMindDocument } from '../../../../../../../src/core/domain/documents/foxmind-document.ts';

/**
 * F1: informe de la práctica. Se arma sin IA con lo que ya tiene el intento: el resultado
 * determinista de las preguntas cerradas, los niveles de la devolución de desarrollo y las
 * marcas «no estoy seguro». Nunca es una nota (D4).
 */

type Question = StudyPractice['questions'][number];
export type PracticeReportOutcome = 'ACHIEVED' | 'PARTIAL' | 'REVIEW' | 'PENDING';
export const practiceReportOutcomeLabels: Readonly<Record<PracticeReportOutcome, string>> = {
  ...developmentLevelLabels, PENDING: 'Sin devolución',
};

export type PracticeReportItem = {
  number: number; question: Question; outcome: PracticeReportOutcome; unsure: boolean; evaluation?: StudyDevelopmentEvaluation;
};
export type PracticeReportTopic = {
  topicId: string; title: string; total: number; achieved: number; partial: number; review: number; pending: number; unsure: number;
};
export type PracticeReport = {
  items: PracticeReportItem[];
  counts: Record<PracticeReportOutcome, number>;
  topics: PracticeReportTopic[];
  errors: { type: DevelopmentErrorType; label: string; numbers: number[] }[];
  missed: PracticeReportItem[];
  unsureRight: number[];
  unsureWrong: number[];
  missedTopicIds: string[];
};

function outcomeOf(question: Question, score: number | undefined, evaluation?: StudyDevelopmentEvaluation): PracticeReportOutcome {
  if (question.type === 'DEVELOPMENT') return evaluation?.level ?? 'PENDING';
  if (score === undefined) return 'PENDING';
  return score === 1 ? 'ACHIEVED' : score === 0 ? 'REVIEW' : 'PARTIAL';
}

export function buildPracticeReport(practice: StudyPractice, topicTitles: Readonly<Record<string, string>> = {}): PracticeReport {
  const scores = practiceQuestionOutcomes(practice.result);
  const evaluations = practiceEvaluations(practice.feedback);
  const unsure = new Set(practice.unsureQuestionIds ?? []);
  const items = practice.questions.map((question, index): PracticeReportItem => {
    const evaluation = evaluations.get(question.id);
    return { number: index + 1, question, outcome: outcomeOf(question, scores.get(question.id), evaluation), unsure: unsure.has(question.id),
      ...(evaluation ? { evaluation } : {}) };
  });
  const counts: Record<PracticeReportOutcome, number> = { ACHIEVED: 0, PARTIAL: 0, REVIEW: 0, PENDING: 0 };
  const topics = new Map<string, PracticeReportTopic>();
  const errors = new Map<DevelopmentErrorType, number[]>();
  for (const item of items) {
    counts[item.outcome] += 1;
    const topicId = item.question.topicId ?? '';
    const topic = topics.get(topicId) ?? { topicId, title: topicTitles[topicId] ?? 'Otros temas',
      total: 0, achieved: 0, partial: 0, review: 0, pending: 0, unsure: 0 };
    topic.total += 1;
    topic[({ ACHIEVED: 'achieved', PARTIAL: 'partial', REVIEW: 'review', PENDING: 'pending' } as const)[item.outcome]] += 1;
    if (item.unsure) topic.unsure += 1;
    topics.set(topicId, topic);
    const type = item.evaluation?.errorType;
    if (type) errors.set(type, [...(errors.get(type) ?? []), item.number]);
  }
  const missed = items.filter(item => item.outcome === 'PARTIAL' || item.outcome === 'REVIEW');
  return {
    items, counts, topics: [...topics.values()], missed,
    // Orden fijo de los tipos, para que el informe se lea igual en cada intento.
    errors: (Object.keys(developmentErrorLabels) as DevelopmentErrorType[]).filter(type => errors.has(type))
      .map(type => ({ type, label: developmentErrorLabels[type], numbers: errors.get(type)! })),
    unsureRight: items.filter(item => item.unsure && item.outcome === 'ACHIEVED').map(item => item.number),
    unsureWrong: items.filter(item => item.unsure && (item.outcome === 'PARTIAL' || item.outcome === 'REVIEW')).map(item => item.number),
    missedTopicIds: [...new Set(missed.map(item => item.question.topicId).filter((id): id is string => !!id))],
  };
}

/** «preguntas 2, 4 y 5» o «pregunta 3». */
export function practiceQuestionList(numbers: readonly number[]): string {
  if (numbers.length === 1) return `pregunta ${numbers[0]}`;
  return `preguntas ${numbers.slice(0, -1).join(', ')} y ${numbers.at(-1)}`;
}

/** «en la pregunta 3» o «en las preguntas 2 y 3». */
export function practiceInQuestions(numbers: readonly number[]): string {
  return `${numbers.length === 1 ? 'en la' : 'en las'} ${practiceQuestionList(numbers)}`;
}

export function practiceTopicSummary(topic: PracticeReportTopic): string {
  const parts = [`${topic.achieved} de ${topic.total} ${topic.total === 1 ? 'lograda' : 'logradas'}`];
  if (topic.partial) parts.push(`${topic.partial} ${topic.partial === 1 ? 'parcial' : 'parciales'}`);
  if (topic.review) parts.push(`${topic.review} para revisar`);
  if (topic.pending) parts.push(`${topic.pending} sin devolución`);
  if (topic.unsure) parts.push(`${topic.unsure} con duda`);
  return parts.join(', ');
}

/** Texto del estudiante o de la práctica en una sola línea y sin marcas de énfasis del formato. */
function plain(text: string): string {
  return text.replace(/\s+/gu, ' ').replaceAll('*', '∗').trim();
}

/** Documento FoxMind del informe, para el lector, el PDF y el Word. */
export function practiceReportDocument(practice: StudyPractice, report: PracticeReport, answerText: (id: string) => string): FoxMindDocument {
  const { counts } = report;
  const sections: FoxMindDocument['sections'] = [];
  const summary = `Lograste ${counts.ACHIEVED} de ${report.items.length} preguntas.`
    + (counts.PARTIAL ? ` ${counts.PARTIAL} quedaron parciales.` : '') + (counts.REVIEW ? ` ${counts.REVIEW} quedaron para revisar.` : '');
  sections.push({ heading: 'Cómo te fue en cada tema', notes: [], blocks: [
    { type: 'key', text: summary },
    { type: 'list', ordered: false, items: report.topics.map(topic => `${plain(topic.title)}: ${practiceTopicSummary(topic)}.`) },
  ] });
  if (report.errors.length) sections.push({ heading: 'Qué tipo de errores aparecieron', notes: [], blocks: [
    { type: 'list', ordered: false, items: report.errors.map(error => `${error.label}: ${practiceQuestionList(error.numbers)}.`) },
  ] });
  if (report.missed.length) {
    const blocks: FoxMindBlock[] = [];
    for (const item of report.missed) {
      const { question, evaluation } = item;
      blocks.push({ type: 'paragraph', text: `Pregunta ${item.number} (${practiceReportOutcomeLabels[item.outcome]}). ${plain(question.prompt)}` });
      blocks.push({ type: 'paragraph', text: `Tu respuesta: ${plain(answerText(question.id)) || 'sin respuesta'}.` });
      const expected = question.options?.filter(option => question.correctOptionIds?.includes(option.id)).map(option => plain(option.text));
      if (expected?.length) blocks.push({ type: 'paragraph', text: `Respuesta esperada: ${expected.join(' · ')}.` });
      if (question.explanation) blocks.push({ type: 'paragraph', text: plain(question.explanation) });
      if (evaluation?.missing) blocks.push({ type: 'paragraph', text: `Lo que faltó: ${plain(evaluation.missing)}` });
      if (evaluation?.nextTime) blocks.push({ type: 'warning', text: plain(evaluation.nextTime) });
      if (evaluation?.sourceQuote) blocks.push({ type: 'source', text: `«${plain(evaluation.sourceQuote)}»` });
    }
    sections.push({ heading: 'Las preguntas para volver a mirar', notes: [], blocks });
  }
  if (report.unsureRight.length || report.unsureWrong.length) {
    const items = [
      ...(report.unsureRight.length ? [`Acertaste con duda ${practiceInQuestions(report.unsureRight)}. Conviene repasarlas para afirmar lo que sabés.`] : []),
      ...(report.unsureWrong.length ? [`Fallaste con duda ${practiceInQuestions(report.unsureWrong)}. Tu duda era una buena señal.`] : []),
    ];
    sections.push({ heading: 'Dónde marcaste «no estoy seguro»', notes: [], blocks: [{ type: 'list', ordered: false, items }] });
  }
  return {
    title: `Informe: ${plain(practice.title ?? 'Práctica personal')}`,
    dek: `Intento ${practice.attemptNumber ?? 1}. Es una orientación para estudiar, sin nota académica.`,
    objectives: [], sections, checks: [], sources: [],
  };
}

export function practiceReportMarkdown(practice: StudyPractice, report: PracticeReport, answerText: (id: string) => string): string {
  return foxMindDocumentToMarkdown(practiceReportDocument(practice, report, answerText));
}
