/**
 * Study rules without I/O: input and output shapes, validation of what the model returns, scoring and exam planning.
 * The prompt and the provider call live in apps/api/src/modules/study/generation/application/study-engine.ts (D9).
 */
import { parseFoxyDiagram } from '../foxy/visual-validation.ts';
import type { FoxyDiagram } from '../foxy/visual.ts';
import { diagramMatchesRequest, type FoxyDiagramRequest } from '../foxy/diagram-catalog.ts';
import { studyReviewActivityLimit } from './review.ts';
import { arrangeChoices } from '../activities/choice-order.ts';
import { isRecord } from '../shared/record.ts';
export type SourceRef = { id: string; version: string };
/** 11k: la fuente de una respuesta, con la página o sección y el pasaje exacto en que se apoyó, si se conocen. */
export type CitedSourceRef = SourceRef & { locator?: string; quote?: string };
export type StudyDocument = {kind:'pdf';bytes:Uint8Array}|{kind:'text';text:string};
export type StudySource = SourceRef & { title: string; text: string; document?:StudyDocument; available?:boolean };
export type StudyTopic = { id: string; title: string };
export type StudyAction = 'CHAT' | 'EXPLANATION' | 'NOTE' | 'OUTLINE' | 'PLAN' | 'QUIZ' | 'EXERCISE' | 'MOCK_EXAM' | 'REVIEW_PLAN';
export function usesStudyPracticeEvidence(action: StudyAction): boolean {
  return action === 'CHAT' || action === 'QUIZ' || action === 'EXERCISE' || action === 'MOCK_EXAM';
}
export type StudyInput = {
  action: StudyAction; message: string; topics: StudyTopic[]; sources: StudySource[];
  history?: { role: string; text: string; sourceRefs: SourceRef[] }[];
  /** F2: `state` es el estado del tema en el Mapa de temas (STRUGGLING, TO_REVIEW, ON_TRACK, UNPRACTICED o MASTERED). */
  evidence?: {topicId:string;attemptedQuestions:number;errors:number;state?:string}[];
  questionCount?: number; difficulty?: StudyDifficulty;
  /** F1: tipos de pregunta pedidos; sin valor, el modelo elige entre los tipos históricos. */
  questionKinds?: StudyQuestionKind[];
  /** F4: tipo de esquema pedido en Conectar ideas; sin valor, Foxy elige. */
  diagramType?: FoxyDiagramRequest;
  /** ES-9: cómo explica Foxy en «Explicame un tema»; sin valor, Foxy elige. */
  explanationStyle?: StudyExplanationStyle;
  reviewMinutes?: number[];
};
/** ES-9: con un ejemplo de todos los días, paso a paso o con una analogía. */
export type StudyExplanationStyle = 'EXAMPLE' | 'STEPS' | 'ANALOGY';
export const studyExplanationStyles: readonly StudyExplanationStyle[] = ['EXAMPLE', 'STEPS', 'ANALOGY'];
export function isStudyExplanationStyle(value: unknown): value is StudyExplanationStyle {
  return studyExplanationStyles.includes(value as StudyExplanationStyle);
}
export type StudyDifficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'ADAPTIVE';
export const studyDifficulties: readonly StudyDifficulty[] = ['EASY', 'MEDIUM', 'HARD', 'ADAPTIVE'];
/** Tipos que puede elegir el estudiante (F1). El desarrollo se pide corto o extenso. */
export type StudyQuestionKind = 'SINGLE' | 'MULTIPLE' | 'TRUE_FALSE' | 'DEVELOPMENT_SHORT' | 'DEVELOPMENT_LONG';
export const studyQuestionKinds: readonly StudyQuestionKind[] = ['SINGLE', 'MULTIPLE', 'TRUE_FALSE', 'DEVELOPMENT_SHORT', 'DEVELOPMENT_LONG'];
export type StudyCorrectionMode = 'IMMEDIATE' | 'END';
/** Verdadero o falso usa siempre estas dos opciones, en este orden. */
export const trueFalseOptions = [{ id: 'true', text: 'Verdadero' }, { id: 'false', text: 'Falso' }] as const;
export function parseStudyQuestionKinds(value: unknown): StudyQuestionKind[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || !value.length || value.length > studyQuestionKinds.length || new Set(value).size !== value.length
    || value.some(kind => !studyQuestionKinds.includes(kind as StudyQuestionKind))) return invalid();
  return studyQuestionKinds.filter(kind => value.includes(kind));
}
export function questionKindOf(question: Pick<StudyQuestion, 'type' | 'length'>): StudyQuestionKind {
  return question.type === 'DEVELOPMENT' ? (question.length === 'LONG' ? 'DEVELOPMENT_LONG' : 'DEVELOPMENT_SHORT') : question.type;
}
export type StudySchemaContext = { action?: StudyAction; topics: { id: string }[]; sources: SourceRef[]; questionCount: number; reviewCount?: number;
  /** Devolución estructurada de desarrollo (F1): una evaluación por cada pregunta enviada. */
  feedbackQuestionIds?: string[] };
export type StudyQuestion = {
  id: string; topicId: string; type: 'SINGLE' | 'MULTIPLE' | 'TRUE_FALSE' | 'DEVELOPMENT'; prompt: string;
  /** Desarrollo: extensión esperada y criterios de corrección, privados hasta finalizar. */
  length?: 'SHORT' | 'LONG'; criteria?: string[];
  options: { id: string; text: string }[]; correctOptionIds: string[];
  optionFeedback?: { optionId: string; text: string }[];
  scoringRule?: 'EXACT' | 'PARTIAL'; explanation: string; sourceRefs: SourceRef[];
};
export type StudyPractice = { title: string; questions: StudyQuestion[] };
export type GeneratedReviewSession = { title: string; topicIds: string[]; activity: string };
export type StudyResult = {
  status: 'COMPLETE' | 'INSUFFICIENT'; title: string; markdown: string;
  sourceRefs: CitedSourceRef[]; missingInformation: string[]; practice?: StudyPractice;
  units?: { title: string; topics: string[] }[];
  diagram?: FoxyDiagram;
  reviewSessions?: GeneratedReviewSession[];
};
export type StudyAnswers = Record<string, string | string[]>;
export type PracticeResult = { questions: { id: string; topicId: string; score: number | null;
  scoreFraction: { numerator: number; denominator: number } | null;
  feedbackStatus: 'OBJECTIVE' | 'PENDING' | 'EMPTY'; explanation: string }[] };
const invalid = (code = 'INVALID_STUDY_INPUT'): never => { throw new Error(code); };
/** F4: el esquema es v3 y respeta el tipo pedido. Sin tipo pedido se sigue aceptando un v2. */
export function parseStudyOutline(value: unknown, request?: FoxyDiagramRequest): FoxyDiagram {
  let diagram: FoxyDiagram;
  try {
    diagram = parseFoxyDiagram(value);
  } catch {
    return invalid('INVALID_STUDY_OUTPUT');
  }
  const accepted = diagram.schemaVersion === 'foxy-diagram-v3' ? diagramMatchesRequest(diagram, request ?? 'AUTO')
    : diagram.schemaVersion === 'foxy-diagram-v2' && request === undefined;
  if (!accepted) return invalid('INVALID_STUDY_OUTPUT');
  return diagram;
}
function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) return invalid('INVALID_STUDY_OUTPUT');
  return value as Record<string, unknown>;
}
function text(value: unknown, max = 10000, empty = false): string {
  if (typeof value !== 'string' || (!empty && !value.trim()) || [...value].length > max
    || /<\/?[a-z][^>]*>/iu.test(value)) return invalid('INVALID_STUDY_OUTPUT');
  return value;
}
function list(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) return invalid('INVALID_STUDY_OUTPUT');
  return value;
}
const key = (ref: SourceRef) => JSON.stringify([ref.id, ref.version]);
/** Citar dos pasajes del mismo material es válido: la fuente queda una sola vez. Una fuente ajena sigue rechazando la respuesta. */
function references(value: unknown, allowed: Set<string>): SourceRef[] {
  const refs = list(value, 20).map(item => { const r = record(item); return { id: text(r.id, 120), version: text(r.version, 120) }; });
  if (refs.some(ref => !allowed.has(key(ref)))) return invalid('INVALID_STUDY_SOURCE');
  return [...new Map(refs.map(ref => [key(ref), ref])).values()];
}
type ParsedQuestionType = StudyQuestion['type'];
function questionOptions(q: Record<string, unknown>, type: string) {
  const options = list(q.options, 8).map(item => { const o = record(item); return { id: text(o.id, 120), text: text(o.text, 2000) }; });
  if (type !== 'TRUE_FALSE') return options;
  if (options.length !== 2 || trueFalseOptions.some(option => !options.some(o => o.id === option.id))) return invalid('INVALID_STUDY_OUTPUT');
  return trueFalseOptions.map(option => ({ ...option }));
}
/** F1: extensión y criterios sólo en desarrollo; con tipos pedidos, la pregunta tiene que ser de uno de ellos. */
function developmentShape(q: Record<string, unknown>, type: string, kinds?: StudyQuestionKind[]) {
  const length = q.length === undefined || q.length === null ? undefined : q.length;
  if (length !== undefined && (type !== 'DEVELOPMENT' || (length !== 'SHORT' && length !== 'LONG'))) return invalid('INVALID_STUDY_OUTPUT');
  const criteria = q.criteria === undefined ? [] : list(q.criteria, 6).map(item => text(item, 400).trim());
  if (type !== 'DEVELOPMENT' && criteria.length) return invalid('INVALID_STUDY_OUTPUT');
  if (kinds && (!kinds.includes(questionKindOf({ type: type as ParsedQuestionType, length: length as StudyQuestion['length'] }))
    || (type === 'DEVELOPMENT' && (length === undefined || !criteria.length)))) return invalid('INVALID_STUDY_OUTPUT');
  return { length: length as StudyQuestion['length'] | undefined, criteria };
}
function validAnswerKey(type: string, options: { id: string }[], correctOptionIds: string[]) {
  if (new Set(options.map(o => o.id)).size !== options.length || new Set(correctOptionIds).size !== correctOptionIds.length
    || correctOptionIds.some(id => !options.some(o => o.id === id))) return false;
  if (type === 'DEVELOPMENT') return options.length === 0 && correctOptionIds.length === 0;
  return options.length >= 2 && correctOptionIds.length > 0 && (type === 'MULTIPLE' ? correctOptionIds.length >= 2 : correctOptionIds.length === 1);
}
function optionFeedbackOf(q: Record<string, unknown>, options: { id: string }[]) {
  if (q.optionFeedback === undefined) return undefined;
  const optionFeedback = list(q.optionFeedback, 8).map((item) => {
    const entry = record(item);
    const optionId = text(entry.optionId, 120);
    if (!options.some((option) => option.id === optionId)) return invalid('INVALID_STUDY_OUTPUT');
    return { optionId, text: text(entry.text, 500) };
  });
  if (new Set(optionFeedback.map((entry) => entry.optionId)).size !== optionFeedback.length) return invalid('INVALID_STUDY_OUTPUT');
  return optionFeedback;
}
function parseQuestion(item: unknown, topics: StudyTopic[], allowed: Set<string>, kinds?: StudyQuestionKind[]): StudyQuestion {
  const q = record(item), type = text(q.type, 20);
  if (!['SINGLE','MULTIPLE','TRUE_FALSE','DEVELOPMENT'].includes(type) || !topics.some(t => t.id === q.topicId)) return invalid('INVALID_STUDY_OUTPUT');
  const options = questionOptions(q, type);
  const { length, criteria } = developmentShape(q, type, kinds);
  const correctOptionIds = list(q.correctOptionIds, 8).map(id => text(id, 120));
  if (!validAnswerKey(type, options, correctOptionIds)) return invalid('INVALID_STUDY_OUTPUT');
  const sourceRefs = references(q.sourceRefs, allowed);
  if (!sourceRefs.length) return invalid('INVALID_STUDY_SOURCE');
  if (q.scoringRule !== undefined && !['EXACT','PARTIAL'].includes(String(q.scoringRule))) return invalid('INVALID_STUDY_OUTPUT');
  const optionFeedback = optionFeedbackOf(q, options);
  const prompt = text(q.prompt,5000);
  const arranged = type === 'TRUE_FALSE' ? options
    : arrangeChoices(options, `${String(q.id)}\u0000${prompt}\u0000${options.map(o => o.id).join('\u0000')}`);
  return { id: text(q.id,120), topicId: String(q.topicId), type: type as ParsedQuestionType, prompt,
    options: arranged, correctOptionIds, scoringRule: (type === 'MULTIPLE' ? q.scoringRule ?? 'EXACT' : 'EXACT') as 'EXACT' | 'PARTIAL', explanation: text(q.explanation,5000), sourceRefs,
    ...(optionFeedback ? { optionFeedback } : {}),
    ...(type === 'DEVELOPMENT' ? { length: length ?? 'SHORT', ...(criteria.length ? { criteria } : {}) } : {}) };
}
function parsePractice(value: unknown, topics: StudyTopic[], allowed: Set<string>, count: number, kinds?: StudyQuestionKind[]): StudyPractice {
  const p = record(value);
  const questions = list(p.questions, 30).map(item => parseQuestion(item, topics, allowed, kinds));
  if (questions.length !== count || new Set(questions.map(q => q.id)).size !== questions.length) return invalid('INVALID_STUDY_OUTPUT');
  return { title: text(p.title,200), questions };
}
function parseReviewSessions(value: unknown, topics: StudyTopic[], count: number): GeneratedReviewSession[] {
  const sessions = list(value, count).map(item => {
    const session = record(item);
    if (Object.keys(session).some(field => !['title', 'topicIds', 'activity'].includes(field))) return invalid('INVALID_STUDY_OUTPUT');
    const topicIds = list(session.topicIds, topics.length).map(id => text(id, 120));
    if (!topicIds.length || new Set(topicIds).size !== topicIds.length || topicIds.some(id => !topics.some(topic => topic.id === id)))
      return invalid('INVALID_STUDY_OUTPUT');
    return { title: text(session.title, 120).trim(), topicIds, activity: text(session.activity, studyReviewActivityLimit).trim() };
  });
  const assignedTopics = new Set(sessions.flatMap(session => session.topicIds));
  if (sessions.length !== count || topics.some(topic => !assignedTopics.has(topic.id))) return invalid('INVALID_STUDY_OUTPUT');
  return sessions;
}
/** Never spread a private question: future private fields remain private. */
export function publicPractice(practice: StudyPractice, finalized = false, confirmedQuestionIds: string[] = []) {
  return {title:practice.title,questions:practice.questions.map(q=>({id:q.id,topicId:q.topicId,type:q.type,prompt:q.prompt,
    options:q.options.map(o=>({id:o.id,text:o.text})),sourceRefs:q.sourceRefs.map(r=>({...r})),
    ...(q.type === 'DEVELOPMENT' && q.length ? { length: q.length } : {}),
    ...(finalized || confirmedQuestionIds.includes(q.id) ? {correctOptionIds:[...q.correctOptionIds],explanation:q.explanation,scoringRule:q.scoringRule ?? 'EXACT',
      ...(q.optionFeedback ? { optionFeedback: q.optionFeedback.map(entry => ({ ...entry })) } : {})} : {}),
    ...(finalized && q.criteria ? { criteria: [...q.criteria] } : {})}))};
}
export function finalizePractice(practice: StudyPractice, answers: StudyAnswers, confirmedEmpty = false): PracticeResult {
  if (!isRecord(answers) || Object.keys(answers).some(id=>!practice.questions.some(q=>q.id===id))) return invalid();
  const questions=practice.questions.map(q=>{
    const answer=answers[q.id];
    if(q.type==='DEVELOPMENT') {
      if(answer!==undefined && (typeof answer!=='string' || answer.length>20000)) return invalid();
      const empty=!answer || !(answer as string).trim();
      if(empty&&!confirmedEmpty)return invalid('EMPTY_ANSWERS');
      return {id:q.id,topicId:q.topicId,score:empty?0:null,scoreFraction:empty?{numerator:0,denominator:1}:null,feedbackStatus:empty?'EMPTY' as const:'PENDING' as const,explanation:''};
    }
    const selected=answer ?? [];
    if(!Array.isArray(selected) || new Set(selected).size!==selected.length || selected.some(id=>typeof id!=='string'||!q.options.some(o=>o.id===id)) || (q.type!=='MULTIPLE'&&selected.length>1))return invalid();
    if(!selected.length&&!confirmedEmpty)return invalid('EMPTY_ANSWERS');
    const hits=selected.filter(id=>q.correctOptionIds.includes(id)).length;
    const wrong=selected.some(id=>!q.correctOptionIds.includes(id));
    const partial=q.scoringRule==='PARTIAL';
    const denominator=partial?q.correctOptionIds.length:1;
    const numerator=wrong?0:partial?hits:hits===q.correctOptionIds.length?1:0;
    return {id:q.id,topicId:q.topicId,score:numerator/denominator,scoreFraction:{numerator,denominator},feedbackStatus:'OBJECTIVE' as const,explanation:q.explanation};
  });
  return {questions};
}
/** F1: justificación de verdadero o falso y marca «no estoy seguro». Son datos del estudiante; no cambian el puntaje. */
export type StudyPracticeMarks = { justifications?: Record<string, string>; unsureQuestionIds?: string[] };
export function checkPracticeMarks(practice: StudyPractice, marks: StudyPracticeMarks): Required<StudyPracticeMarks> {
  const justifications: Record<string, string> = {};
  if (marks.justifications !== undefined) {
    if (!isRecord(marks.justifications)) return invalid();
    for (const [id, value] of Object.entries(marks.justifications)) {
      if (practice.questions.find(q => q.id === id)?.type !== 'TRUE_FALSE' || typeof value !== 'string' || [...value].length > 5000) return invalid();
      if (value.trim()) justifications[id] = value;
    }
  }
  const unsure = marks.unsureQuestionIds ?? [];
  if (!Array.isArray(unsure) || new Set(unsure).size !== unsure.length || unsure.some(id => typeof id !== 'string' || !practice.questions.some(q => q.id === id)))
    return invalid();
  return { justifications, unsureQuestionIds: practice.questions.filter(q => unsure.includes(q.id)).map(q => q.id) };
}
export function topicEvidence(topics: StudyTopic[], attempts: PracticeResult[]) {
  return topics.map(t=>{const results=attempts.flatMap(a=>a.questions).filter(q=>q.topicId===t.id&&q.score!==null);
    const errors=results.filter(q=>q.score!<1).length;
    return {topicId:t.id,attemptedQuestions:results.length,errors,evidence:results.length?'AVAILABLE':'INSUFFICIENT',priority:errors?'REVIEW':results.length?'MAINTAIN':'PRACTICE'};});
}
export function planExam(input: {examAt:string;timeZone:string;now:string;topics:StudyTopic[];availability:{start:string;minutes:number}[];minutesPerTopic:number;sessionCount?:number}) {
  function instant(value:unknown):number{
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u.test(value))return invalid('INVALID_EXAM_INSTANT');
    const parts=value.slice(0,10).split('-').map(Number),calendar=new Date(Date.UTC(parts[0],parts[1]-1,parts[2]));
    if(calendar.getUTCFullYear()!==parts[0]||calendar.getUTCMonth()!==parts[1]-1||calendar.getUTCDate()!==parts[2])return invalid('INVALID_EXAM_INSTANT');
    const parsed=Date.parse(value);if(!Number.isFinite(parsed))return invalid('INVALID_EXAM_INSTANT');return parsed;
  }
  if(!input||!Array.isArray(input.topics)||!Array.isArray(input.availability))return invalid();
  instant(input.examAt);instant(input.now);
  const exam=Date.parse(input.examAt),now=Date.parse(input.now);
  try { new Intl.DateTimeFormat('es',{timeZone:input.timeZone}); } catch { return invalid('INVALID_TIME_ZONE'); }
  if(!Number.isFinite(exam)||!Number.isFinite(now)||!input.topics.length||input.topics.length>100||input.availability.length>200
    ||!Number.isInteger(input.minutesPerTopic)||input.minutesPerTopic<1||input.minutesPerTopic>1440)return invalid();
  const exact = input.sessionCount !== undefined;
  if(input.sessionCount !== undefined && (!Number.isInteger(input.sessionCount) || input.sessionCount < 2
    || input.sessionCount > 5 || input.availability.length !== input.sessionCount || exam <= now)) return invalid();
  if(exam<=now)return {sessions:[],warnings:['EXAM_IN_PAST']};
  const warnings:string[]=[],sessions:{id:string;title:string;topicIds:string[];startAt:string;endAt:string;minutes:number;timeZone:string}[]=[];
  let previousEnd=now,topic=0,remaining=input.minutesPerTopic;
  for(const slot of [...input.availability].sort((a,b)=>Date.parse(a.start)-Date.parse(b.start))){
    record(slot);const start=instant(slot.start),end=start+slot.minutes*60000;
    if(!Number.isFinite(start)||!Number.isInteger(slot.minutes)||slot.minutes<1||slot.minutes>1440)return invalid();
    if(start<now||end>exam){if(exact)return invalid();warnings.push('OUTSIDE_EXAM_WINDOW');continue;}
    if(start<previousEnd){if(exact)return invalid();warnings.push('OVERLAPPING_AVAILABILITY');continue;}previousEnd=end;
    if (exact) {
      const selected = input.topics[sessions.length % input.topics.length];
      sessions.push({ id: `session-${sessions.length + 1}`, title: `Repaso: ${selected.title}`, topicIds: [selected.id],
        startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString(), minutes: slot.minutes, timeZone: input.timeZone });
      continue;
    }
    let capacity=slot.minutes,cursor=start;
    while(capacity>0&&topic<input.topics.length){const minutes=Math.min(capacity,remaining);
      sessions.push({id:`session-${sessions.length+1}`,title:`Repaso: ${input.topics[topic].title}`,topicIds:[input.topics[topic].id],startAt:new Date(cursor).toISOString(),endAt:new Date(cursor+minutes*60000).toISOString(),minutes,timeZone:input.timeZone});
      cursor+=minutes*60000;capacity-=minutes;remaining-=minutes;if(!remaining){topic++;remaining=input.minutesPerTopic;}}
  }
  if(!exact&&topic<input.topics.length)warnings.push('INSUFFICIENT_TIME');
  return {sessions,warnings:[...new Set(warnings)]};
}

/** Feedback on development answers; advisory only, it never overwrites objective scores or learner answers. */
export type StudyDevelopmentFeedback = { orientative: true; status: 'INSUFFICIENT'; markdown: ''; sourceRefs: SourceRef[]; missingInformation: string[] }
  | ({ orientative: true; evaluations?: DevelopmentEvaluation[] } & StudyResult);
/** D4: niveles en lugar de nota. El tipo de error falta sólo cuando el nivel es Logrado. */
export type DevelopmentLevel = 'ACHIEVED' | 'PARTIAL' | 'REVIEW';
export type DevelopmentErrorType = 'CONCEPT' | 'PROCEDURE' | 'PROMPT_READING' | 'VOCABULARY' | 'INCOMPLETE';
export const developmentLevels: readonly DevelopmentLevel[] = ['ACHIEVED', 'PARTIAL', 'REVIEW'];
export const developmentErrorTypes: readonly DevelopmentErrorType[] = ['CONCEPT', 'PROCEDURE', 'PROMPT_READING', 'VOCABULARY', 'INCOMPLETE'];
export type DevelopmentEvaluation = { questionId: string; level: DevelopmentLevel; errorType: DevelopmentErrorType | null;
  strengths: string; missing: string; nextTime: string; sourceRef: SourceRef; sourceQuote: string };
export function parseDevelopmentEvaluations(value: unknown, questions: Pick<StudyQuestion, 'id' | 'sourceRefs'>[]): DevelopmentEvaluation[] {
  const evaluations = list(value, questions.length).map(item => {
    const e = record(item), question = questions.find(q => q.id === e.questionId);
    if (!question || !developmentLevels.includes(e.level as DevelopmentLevel)) return invalid('INVALID_STUDY_OUTPUT');
    const level = e.level as DevelopmentLevel;
    const errorType = e.errorType === null || e.errorType === undefined ? null : e.errorType;
    if ((level === 'ACHIEVED') !== (errorType === null) || (errorType !== null && !developmentErrorTypes.includes(errorType as DevelopmentErrorType)))
      return invalid('INVALID_STUDY_OUTPUT');
    const ref = record(e.sourceRef), sourceRef = { id: text(ref.id, 120), version: text(ref.version, 120) };
    if (!question.sourceRefs.some(r => r.id === sourceRef.id && r.version === sourceRef.version)) return invalid('INVALID_STUDY_SOURCE');
    return { questionId: question.id, level, errorType: errorType as DevelopmentErrorType | null,
      strengths: text(e.strengths, 600, true).trim(), missing: text(e.missing, 600, true).trim(), nextTime: text(e.nextTime, 600).trim(),
      sourceRef, sourceQuote: text(e.sourceQuote, 400).trim() };
  });
  if (evaluations.length !== questions.length || new Set(evaluations.map(e => e.questionId)).size !== evaluations.length)
    return invalid('INVALID_STUDY_OUTPUT');
  return questions.map(q => evaluations.find(e => e.questionId === q.id)!);
}
// Validation helpers for the application engine, which builds the prompt and parses the provider's answer with them.
export { invalid as studyInvalid, record as studyRecord, text as studyText, list as studyList, key as studySourceKey,
  references as studyReferences, parsePractice as parseStudyPractice, parseReviewSessions as parseStudyReviewSessions };
