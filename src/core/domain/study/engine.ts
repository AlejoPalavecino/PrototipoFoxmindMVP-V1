/**
 * Study rules without I/O: input and output shapes, validation of what the model returns, scoring and exam planning.
 * The prompt and the provider call live in apps/api/src/modules/study/generation/application/study-engine.ts (D9).
 */
import { parseFoxyDiagram } from '../foxy/visual-validation.ts';
import type { FoxyDiagram } from '../foxy/visual.ts';
import { studyReviewActivityLimit } from './review.ts';
import { arrangeChoices } from '../activities/choice-order.ts';
export type SourceRef = { id: string; version: string };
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
  evidence?: {topicId:string;attemptedQuestions:number;errors:number}[];
  questionCount?: number; difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  reviewMinutes?: number[];
};
export type StudySchemaContext = { action?: StudyAction; topics: { id: string }[]; sources: SourceRef[]; questionCount: number; reviewCount?: number };
export type StudyQuestion = {
  id: string; topicId: string; type: 'SINGLE' | 'MULTIPLE' | 'DEVELOPMENT'; prompt: string;
  options: { id: string; text: string }[]; correctOptionIds: string[];
  optionFeedback?: { optionId: string; text: string }[];
  scoringRule?: 'EXACT' | 'PARTIAL'; explanation: string; sourceRefs: SourceRef[];
};
export type StudyPractice = { title: string; questions: StudyQuestion[] };
export type GeneratedReviewSession = { title: string; topicIds: string[]; activity: string };
export type StudyResult = {
  status: 'COMPLETE' | 'INSUFFICIENT'; title: string; markdown: string;
  sourceRefs: SourceRef[]; missingInformation: string[]; practice?: StudyPractice;
  units?: { title: string; topics: string[] }[];
  diagram?: FoxyDiagram;
  reviewSessions?: GeneratedReviewSession[];
};
export type StudyAnswers = Record<string, string | string[]>;
export type PracticeResult = { questions: { id: string; topicId: string; score: number | null;
  scoreFraction: { numerator: number; denominator: number } | null;
  feedbackStatus: 'OBJECTIVE' | 'PENDING' | 'EMPTY'; explanation: string }[] };
const invalid = (code = 'INVALID_STUDY_INPUT'): never => { throw new Error(code); };
export function parseStudyOutline(value: unknown): FoxyDiagram {
  let diagram: FoxyDiagram;
  try {
    diagram = parseFoxyDiagram(value);
  } catch {
    return invalid('INVALID_STUDY_OUTPUT');
  }
  if (diagram.schemaVersion !== 'foxy-diagram-v2') return invalid('INVALID_STUDY_OUTPUT');
  return diagram;
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid('INVALID_STUDY_OUTPUT');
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
function references(value: unknown, allowed: Set<string>): SourceRef[] {
  const refs = list(value, 20).map(item => { const r = record(item); return { id: text(r.id, 120), version: text(r.version, 120) }; });
  if (new Set(refs.map(key)).size !== refs.length || refs.some(ref => !allowed.has(key(ref)))) return invalid('INVALID_STUDY_SOURCE');
  return refs;
}
function parsePractice(value: unknown, topics: StudyTopic[], allowed: Set<string>, count: number): StudyPractice {
  const p = record(value);
  const questions = list(p.questions, 30).map(item => {
    const q = record(item), type = text(q.type, 20);
    if (!['SINGLE','MULTIPLE','DEVELOPMENT'].includes(type) || !topics.some(t => t.id === q.topicId)) return invalid('INVALID_STUDY_OUTPUT');
    const options = list(q.options, 8).map(item => { const o = record(item); return { id: text(o.id, 120), text: text(o.text, 2000) }; });
    const correctOptionIds = list(q.correctOptionIds, 8).map(id => text(id, 120));
    if (new Set(options.map(o => o.id)).size !== options.length || new Set(correctOptionIds).size !== correctOptionIds.length
      || correctOptionIds.some(id => !options.some(o => o.id === id))
      || (type === 'DEVELOPMENT' ? options.length !== 0 || correctOptionIds.length !== 0
        : options.length < 2 || !correctOptionIds.length || (type === 'SINGLE' && correctOptionIds.length !== 1)
          || (type === 'MULTIPLE' && correctOptionIds.length < 2))) return invalid('INVALID_STUDY_OUTPUT');
    const sourceRefs = references(q.sourceRefs, allowed);
    if (!sourceRefs.length) return invalid('INVALID_STUDY_SOURCE');
    if (q.scoringRule !== undefined && !['EXACT','PARTIAL'].includes(String(q.scoringRule))) return invalid('INVALID_STUDY_OUTPUT');
    const optionFeedback = q.optionFeedback === undefined ? undefined : list(q.optionFeedback, 8).map((item) => {
      const entry = record(item);
      const optionId = text(entry.optionId, 120);
      if (!options.some((option) => option.id === optionId)) return invalid('INVALID_STUDY_OUTPUT');
      return { optionId, text: text(entry.text, 500) };
    });
    if (optionFeedback && new Set(optionFeedback.map((entry) => entry.optionId)).size !== optionFeedback.length)
      return invalid('INVALID_STUDY_OUTPUT');
    const prompt = text(q.prompt,5000);
    return { id: text(q.id,120), topicId: String(q.topicId), type: type as StudyQuestion['type'], prompt,
      options: arrangeChoices(options, `${String(q.id)}\u0000${prompt}\u0000${options.map(o => o.id).join('\u0000')}`), correctOptionIds, scoringRule: (q.scoringRule ?? 'EXACT') as 'EXACT' | 'PARTIAL', explanation: text(q.explanation,5000), sourceRefs,
      ...(optionFeedback ? { optionFeedback } : {}) };
  });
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
    ...(finalized || confirmedQuestionIds.includes(q.id) ? {correctOptionIds:[...q.correctOptionIds],explanation:q.explanation,scoringRule:q.scoringRule ?? 'EXACT',
      ...(q.optionFeedback ? { optionFeedback: q.optionFeedback.map(entry => ({ ...entry })) } : {})} : {})}))};
}
export function finalizePractice(practice: StudyPractice, answers: StudyAnswers, confirmedEmpty = false): PracticeResult {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers) || Object.keys(answers).some(id=>!practice.questions.some(q=>q.id===id))) return invalid();
  const questions=practice.questions.map(q=>{
    const answer=answers[q.id];
    if(q.type==='DEVELOPMENT') {
      if(answer!==undefined && (typeof answer!=='string' || answer.length>20000)) return invalid();
      const empty=!answer || !(answer as string).trim();
      if(empty&&!confirmedEmpty)return invalid('EMPTY_ANSWERS');
      return {id:q.id,topicId:q.topicId,score:empty?0:null,scoreFraction:empty?{numerator:0,denominator:1}:null,feedbackStatus:empty?'EMPTY' as const:'PENDING' as const,explanation:''};
    }
    const selected=answer ?? [];
    if(!Array.isArray(selected) || new Set(selected).size!==selected.length || selected.some(id=>typeof id!=='string'||!q.options.some(o=>o.id===id)) || (q.type==='SINGLE'&&selected.length>1))return invalid();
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
  | ({ orientative: true } & StudyResult);
// Validation helpers for the application engine, which builds the prompt and parses the provider's answer with them.
export { invalid as studyInvalid, record as studyRecord, text as studyText, list as studyList, key as studySourceKey,
  references as studyReferences, parsePractice as parseStudyPractice, parseReviewSessions as parseStudyReviewSessions };
