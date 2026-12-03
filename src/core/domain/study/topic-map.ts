import { developmentErrorTypes, type DevelopmentErrorType, type DevelopmentLevel } from './engine.ts';

/**
 * F2: Mapa de temas. Cada tema del plan recibe un estado en palabras a partir de la evidencia de la propia
 * carpeta: resultados de las prácticas, niveles y tipos de error de la devolución de desarrollo, marcas
 * «no estoy seguro» y el tiempo desde la última práctica. No compara con otros estudiantes ni diagnostica
 * a la persona. Ver docs/product/foxy-estudio-herramientas-propuesta.md, sección 7.
 */

export const studyTopicStates = ['UNPRACTICED', 'ON_TRACK', 'MASTERED', 'TO_REVIEW', 'STRUGGLING'] as const;
export type StudyTopicState = typeof studyTopicStates[number];
export const studyTopicStateLabels: Readonly<Record<StudyTopicState, string>> = {
  UNPRACTICED: 'Sin practicar', ON_TRACK: 'En camino', MASTERED: 'Lo tenés', TO_REVIEW: 'Para repasar', STRUGGLING: 'Te está costando',
};

/** Umbrales del mapa. Están acá, y en la guía de Estudio, para que la regla se lea en un solo lugar. */
export const studyTopicMapRules = {
  /** Promedio del tema en las dos últimas prácticas que lo incluyen para considerarlo logrado. */
  masteredAverage: 0.8,
  /** Mínimo de preguntas del tema, en total, para decir «Lo tenés». */
  masteredEvidence: 3,
  /** Una práctica cuenta como floja para el tema por debajo de este promedio. */
  weakAverage: 0.5,
  /** Prácticas flojas, en momentos distintos, para «Te está costando». */
  weakPractices: 2,
  /** Días sin practicar un tema logrado hasta pasarlo a «Para repasar». */
  reviewAfterDays: 21,
  /** Un acierto marcado «no estoy seguro» vale menos que uno firme. */
  unsureCorrectScore: 0.75,
  /** Días en los que el panel celebra un tema recuperado. */
  celebrateDays: 7,
  /** D5.1: «Te está costando» en prácticas separadas por al menos estos días. */
  persistentDays: 7,
  /** Temas que muestra «Qué me está costando». */
  struggles: 3,
} as const;

const dayMs = 86_400_000;

/** Lo mínimo de una práctica que el mapa necesita; sirve para la vista web y para el estado guardado. */
export type StudyTopicEvidencePractice = {
  id: string; title?: string; kind?: string; status: string; finalizedAt?: string;
  questions: readonly { id: string; topicId?: string; type: string; prompt?: string }[];
  result?: unknown; feedback?: unknown; unsureQuestionIds?: readonly string[];
};

export type StudyTopicEvaluation = { questionId: string; level: DevelopmentLevel; errorType: DevelopmentErrorType | null };

/** Evaluaciones reconocibles de una devolución completa; descarta lo que no entiende. */
export function studyFeedbackEvaluations(feedback: unknown): Map<string, StudyTopicEvaluation> {
  const result = new Map<string, StudyTopicEvaluation>();
  if (!feedback || typeof feedback !== 'object' || (feedback as { status?: unknown }).status !== 'COMPLETE') return result;
  const list = (feedback as { evaluations?: unknown }).evaluations;
  if (!Array.isArray(list)) return result;
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const { questionId, level, errorType } = item as Record<string, unknown>;
    if (typeof questionId !== 'string' || !['ACHIEVED', 'PARTIAL', 'REVIEW'].includes(level as string)) continue;
    if (errorType !== null && !developmentErrorTypes.includes(errorType as DevelopmentErrorType)) continue;
    result.set(questionId, { questionId, level: level as DevelopmentLevel, errorType: errorType as DevelopmentErrorType | null });
  }
  return result;
}

function resultScores(result: unknown): Map<string, number> {
  const scores = new Map<string, number>();
  const rows = result && typeof result === 'object' ? (result as { questions?: unknown }).questions : undefined;
  if (!Array.isArray(rows)) return scores;
  for (const row of rows as { id?: unknown; score?: unknown }[])
    if (row && typeof row.id === 'string' && typeof row.score === 'number' && Number.isFinite(row.score)) scores.set(row.id, Math.min(1, Math.max(0, row.score)));
  return scores;
}

const levelScore: Readonly<Record<DevelopmentLevel, number>> = { ACHIEVED: 1, PARTIAL: 0.5, REVIEW: 0 };

export type StudyTopicMiss = { practiceId: string; practiceTitle: string; questionId: string; prompt: string; type: string; errorType: DevelopmentErrorType | null };

/** Lo que una práctica dice de un tema. */
type TopicSample = { practiceId: string; at: number; sum: number; count: number; unsure: number; misses: StudyTopicMiss[] };

function samplesByTopic(practices: readonly StudyTopicEvidencePractice[]): Map<string, TopicSample[]> {
  const byTopic = new Map<string, TopicSample[]>();
  const ordered = practices.filter(practice => practice.status === 'FINALIZED')
    .map((practice, index) => ({ practice, index, at: Date.parse(practice.finalizedAt ?? '') }))
    // Sin fecha, la práctica es anterior a todas las fechadas; entre iguales manda el orden guardado.
    .sort((left, right) => (Number.isFinite(left.at) ? left.at : -Infinity) - (Number.isFinite(right.at) ? right.at : -Infinity) || left.index - right.index);
  for (const { practice, at } of ordered) {
    const scores = resultScores(practice.result), evaluations = studyFeedbackEvaluations(practice.feedback);
    const unsure = new Set(practice.unsureQuestionIds ?? []);
    const local = new Map<string, TopicSample>();
    for (const question of practice.questions) {
      if (!question.topicId) continue;
      const evaluation = evaluations.get(question.id);
      let score = question.type === 'DEVELOPMENT' ? (evaluation ? levelScore[evaluation.level] : undefined) : scores.get(question.id);
      if (score === undefined) continue;
      if (unsure.has(question.id) && score === 1) score = studyTopicMapRules.unsureCorrectScore;
      const sample = local.get(question.topicId) ?? { practiceId: practice.id, at: Number.isFinite(at) ? at : NaN, sum: 0, count: 0, unsure: 0, misses: [] };
      sample.sum += score;
      sample.count += 1;
      if (unsure.has(question.id)) sample.unsure += 1;
      const missed = question.type === 'DEVELOPMENT' ? evaluation!.level !== 'ACHIEVED' : (scores.get(question.id) ?? 1) < 1;
      if (missed || (evaluation && evaluation.level !== 'ACHIEVED'))
        sample.misses.push({ practiceId: practice.id, practiceTitle: practice.title ?? 'Práctica', questionId: question.id,
          prompt: question.prompt ?? '', type: question.type, errorType: evaluation?.errorType ?? null });
      local.set(question.topicId, sample);
    }
    for (const [topicId, sample] of local) byTopic.set(topicId, [...(byTopic.get(topicId) ?? []), sample]);
  }
  return byTopic;
}

function stateOf(samples: readonly TopicSample[], now: number): StudyTopicState {
  if (!samples.length) return 'UNPRACTICED';
  const rules = studyTopicMapRules;
  const average = (list: readonly TopicSample[]) => list.reduce((sum, item) => sum + item.sum, 0) / list.reduce((sum, item) => sum + item.count, 0);
  const last = samples.at(-1)!;
  const weak = samples.filter(sample => sample.sum / sample.count < rules.weakAverage).length;
  if (weak >= rules.weakPractices && last.sum / last.count < rules.masteredAverage) return 'STRUGGLING';
  const evidence = samples.reduce((sum, item) => sum + item.count, 0);
  if (evidence >= rules.masteredEvidence && average(samples.slice(-2)) >= rules.masteredAverage)
    return Number.isFinite(last.at) && now - last.at <= rules.reviewAfterDays * dayMs ? 'MASTERED' : 'TO_REVIEW';
  return 'ON_TRACK';
}

export type StudyTopicMapEntry = {
  topicId: string; state: StudyTopicState;
  /** Preguntas del tema con resultado y prácticas que lo incluyeron. */
  evidence: number; practices: number; unsure: number;
  lastPracticedAt?: string;
  /** Errores de la devolución de desarrollo en el tema, del más frecuente al menos frecuente. */
  errorTypes: { type: DevelopmentErrorType; count: number }[];
  /** D5.1: fecha de la primera práctica de la racha actual en «Te está costando», y si ya dura siete días o más. */
  strugglingSince?: string; persistent: boolean;
};

export type StudyStruggle = {
  topicId: string; weakPractices: number;
  errorType?: DevelopmentErrorType; questionType?: string;
  /** Hasta tres preguntas recientes que muestran la dificultad. */
  misses: StudyTopicMiss[];
};

export type StudyTopicMap = { topics: StudyTopicMapEntry[]; struggles: StudyStruggle[]; recovered: string[] };

function mostFrequent<T>(values: readonly T[]): T | undefined {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  let best: T | undefined, max = 0;
  for (const [value, count] of counts) if (count > max) { best = value; max = count; }
  return best;
}

export function studyTopicMap(topics: readonly { id: string }[], practices: readonly StudyTopicEvidencePractice[], now = Date.now()): StudyTopicMap {
  const rules = studyTopicMapRules;
  const byTopic = samplesByTopic(practices);
  const entries: StudyTopicMapEntry[] = [], struggles: (StudyStruggle & { last: number })[] = [], recovered: string[] = [];
  for (const topic of topics) {
    const samples = byTopic.get(topic.id) ?? [];
    const state = stateOf(samples, now);
    const errors = new Map<DevelopmentErrorType, number>();
    for (const miss of samples.flatMap(sample => sample.misses)) if (miss.errorType) errors.set(miss.errorType, (errors.get(miss.errorType) ?? 0) + 1);
    // Racha: prácticas consecutivas, hasta la última, después de las cuales el tema quedaba en «Te está costando».
    let since: number | undefined;
    if (state === 'STRUGGLING') for (let end = samples.length; end > 0 && stateOf(samples.slice(0, end), now) === 'STRUGGLING'; end -= 1) since = samples[end - 1]!.at;
    const last = samples.at(-1);
    const persistent = state === 'STRUGGLING' && since !== undefined && Number.isFinite(since) && Number.isFinite(last!.at) && last!.at - since >= rules.persistentDays * dayMs;
    entries.push({
      topicId: topic.id, state, evidence: samples.reduce((sum, item) => sum + item.count, 0), practices: samples.length,
      unsure: samples.reduce((sum, item) => sum + item.unsure, 0),
      ...(last && Number.isFinite(last.at) ? { lastPracticedAt: new Date(last.at).toISOString() } : {}),
      errorTypes: developmentErrorTypes.filter(type => errors.has(type)).map(type => ({ type, count: errors.get(type)! })).sort((a, b) => b.count - a.count),
      ...(since !== undefined && Number.isFinite(since) ? { strugglingSince: new Date(since).toISOString() } : {}), persistent,
    });
    if (state === 'STRUGGLING') {
      const misses = samples.flatMap(sample => sample.misses);
      const errorType = mostFrequent(misses.map(miss => miss.errorType).filter((type): type is DevelopmentErrorType => !!type));
      const questionType = mostFrequent(misses.map(miss => miss.type));
      struggles.push({ topicId: topic.id, weakPractices: samples.filter(sample => sample.sum / sample.count < rules.weakAverage).length,
        ...(errorType ? { errorType } : {}), ...(questionType ? { questionType } : {}), misses: misses.slice(-3).reverse(),
        last: last!.sum / last!.count });
    }
    if (state === 'MASTERED' && samples.length > 1 && stateOf(samples.slice(0, -1), now) === 'STRUGGLING' && now - last!.at <= rules.celebrateDays * dayMs)
      recovered.push(topic.id);
  }
  struggles.sort((a, b) => b.weakPractices - a.weakPractices || a.last - b.last);
  return { topics: entries, struggles: struggles.slice(0, rules.struggles).map(({ last: _last, ...struggle }) => struggle), recovered };
}

const errorPatterns: Readonly<Record<DevelopmentErrorType, string>> = {
  CONCEPT: 'la idea central del tema', PROCEDURE: 'los pasos para resolver', PROMPT_READING: 'leer qué pide la consigna',
  VOCABULARY: 'usar los términos precisos', INCOMPLETE: 'completar la respuesta',
};
const questionPatterns: Readonly<Record<string, string>> = {
  SINGLE: 'de opción única', MULTIPLE: 'de selección múltiple', TRUE_FALSE: 'de verdadero o falso', DEVELOPMENT: 'de desarrollo',
};

/** El patrón en palabras simples, sin juicio sobre la persona. */
export function studyStrugglePattern(struggle: StudyStruggle): string {
  const where = struggle.questionType && questionPatterns[struggle.questionType] ? `, sobre todo en preguntas ${questionPatterns[struggle.questionType]}` : '';
  const first = `Se repitió en ${struggle.weakPractices} prácticas${where}.`;
  return struggle.errorType ? `${first} Lo que más cuesta es ${errorPatterns[struggle.errorType]}.` : first;
}

/** Orden de prioridad para repasar: primero lo que cuesta, después lo que hay que repasar y al final lo logrado. */
const priorityRank: Readonly<Record<StudyTopicState, number>> = { STRUGGLING: 0, TO_REVIEW: 1, ON_TRACK: 2, UNPRACTICED: 3, MASTERED: 4 };

/** F2: repaso priorizado. Conserva el orden del plan entre temas con el mismo estado. */
export function prioritizeStudyTopics<T extends { id: string }>(topics: readonly T[], practices: readonly StudyTopicEvidencePractice[], now = Date.now()): T[] {
  const states = new Map(studyTopicMap(topics, practices, now).topics.map(entry => [entry.topicId, entry.state]));
  return topics.map((topic, index) => ({ topic, index, rank: priorityRank[states.get(topic.id) ?? 'UNPRACTICED'] }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index).map(item => item.topic);
}

export type StudySuggestion = { topicId: string; state: 'STRUGGLING' | 'TO_REVIEW' };

/**
 * D2: por dónde seguir al abrir la carpeta. Primero el tema que más cuesta; si no hay, el tema logrado que hace
 * más tiempo que no se practica. Es una sugerencia que se puede ignorar y nunca muestra una nota.
 */
export function studySuggestedTopic(map: StudyTopicMap): StudySuggestion | undefined {
  const struggle = map.struggles[0];
  if (struggle) return { topicId: struggle.topicId, state: 'STRUGGLING' };
  const review = map.topics.filter(entry => entry.state === 'TO_REVIEW')
    .sort((a, b) => (a.lastPracticedAt ? Date.parse(a.lastPracticedAt) : -Infinity) - (b.lastPracticedAt ? Date.parse(b.lastPracticedAt) : -Infinity))[0];
  return review ? { topicId: review.topicId, state: 'TO_REVIEW' } : undefined;
}
