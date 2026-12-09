import { fail, object, text, uuid } from '../../../../../../src/core/domain/classrooms/policy.ts';
import { activityTopics } from './topic-selection.ts';
import { parseEvaluationRubric, type EvaluationRubric } from '../../../../../../src/core/domain/grading/evaluation-rubric.ts';

export type ActivityType = 'ASSIGNMENT' | 'QUESTIONNAIRE' | 'EVALUATION';
/** «Cómo se corrige» (corte 7, AT-12): con rúbrica, con nota o sin nota. */
export type GradingMode = 'RUBRIC' | 'GRADE' | 'UNGRADED';
export function gradingMode(value: unknown): GradingMode {
  if (typeof value !== 'string' || !['RUBRIC', 'GRADE', 'UNGRADED'].includes(value)) return fail('INVALID_INPUT');
  return value as GradingMode;
}
export interface AuthoringQuestion {
  type: 'DEVELOPMENT' | 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE';
  prompt: string; points: string; scoringRule: 'EXACT' | 'PARTIAL' | null;
  options: { text: string; correct: boolean }[];
}
export interface ActivityPayload {
  objective?: string | null; teacherBrief?: string | null; teacherComment?: string | null;
  title: string | null; unitId: string | null; unitIds?: string[]; topicId: string | null; topicIds: string[]; instructions: string | null;
  attachmentRequired: boolean; instructionFileIds: string[]; materialIds: string[];
  questions: AuthoringQuestion[]; deadline: unknown; allowLate: boolean; aiGradingRubric?: string; evaluationRubric?: EvaluationRubric;
  gradingMode?: GradingMode;
}
export function activityType(value: unknown): ActivityType {
  if (typeof value !== 'string' || !['ASSIGNMENT', 'QUESTIONNAIRE', 'EVALUATION'].includes(value)) return fail('INVALID_INPUT');
  return value as ActivityType;
}
import { exactActivityObject } from '../../../../../../src/core/domain/classrooms/exact-object.ts';
export { exactActivityObject } from '../../../../../../src/core/domain/classrooms/exact-object.ts';

function multiline(value: unknown, max: number, required = false): string {
  if (typeof value !== 'string' || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(value)
    || [...value].length > max || (required && !value.trim())) return fail('INVALID_INPUT');
  return value;
}
function ids(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every(uuid) || new Set(value).size !== value.length) return fail('INVALID_INPUT');
  return value;
}
export function authoringQuestion(input: unknown): AuthoringQuestion {
  const q = exactActivityObject(input, ['type', 'prompt', 'points', 'scoringRule', 'options']);
  if (!['DEVELOPMENT', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(q.type)) return fail('INVALID_INPUT');
  // Numeric input is canonical decimal text: no exponent, infinities or silently rounded precision.
  if (typeof q.points !== 'string' || !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(q.points) || !/[1-9]/.test(q.points)) return fail('INVALID_INPUT');
  if (!Array.isArray(q.options)) return fail('INVALID_INPUT');
  const options = q.options.map((item: unknown) => {
    const option = exactActivityObject(item, ['text', 'correct']);
    if (typeof option.correct !== 'boolean') return fail('INVALID_INPUT');
    return { text: multiline(option.text, 20000, true), correct: option.correct };
  });
  const correct = options.filter((o: { correct: boolean }) => o.correct).length;
  if (q.type === 'DEVELOPMENT' ? (q.scoringRule !== null || options.length !== 0)
    : q.type === 'SINGLE_CHOICE' ? (q.scoringRule !== 'EXACT' || options.length < 2 || correct !== 1)
    : (!['EXACT', 'PARTIAL'].includes(q.scoringRule) || options.length < 2 || correct < 2)) return fail('INVALID_INPUT');
  return { type: q.type, prompt: multiline(q.prompt, 20000, true), points: q.points, scoringRule: q.scoringRule, options };
}
export function activityPayload(input: unknown, type: ActivityType, published: boolean): ActivityPayload {
  const keys = ['title', 'instructions', 'attachmentRequired', 'instructionFileIds', 'materialIds', 'questions', 'deadline', 'allowLate'];
  const p = object(input, [...keys, 'unitId', 'unitIds', 'teacherBrief', 'topicId', 'topicIds', 'aiGradingRubric', 'evaluationRubric', 'objective', 'teacherComment', 'gradingMode']);
  if (keys.some(key => !Object.hasOwn(p, key))) return fail('INVALID_INPUT');
  const aiGradingRubric = Object.hasOwn(p, 'aiGradingRubric') ? multiline(p.aiGradingRubric, 5000) : '';
  let evaluationRubric: EvaluationRubric = [];
  try { if (Object.hasOwn(p, 'evaluationRubric')) evaluationRubric = parseEvaluationRubric(p.evaluationRubric); } catch { return fail('INVALID_INPUT'); }
  const mode = Object.hasOwn(p, 'gradingMode') ? gradingMode(p.gradingMode) : undefined;
  const selection = activityTopics(p, published);
  if (typeof p.attachmentRequired !== 'boolean' || typeof p.allowLate !== 'boolean' || !Array.isArray(p.questions)) return fail('INVALID_INPUT');
  const title = text(p.title, 200, published) || null;
  const instructions = multiline(p.instructions, 5000) || null;
  const instructionFileIds = ids(p.instructionFileIds), materialIds = ids(p.materialIds);
  const questions = p.questions.map(authoringQuestion);
  if (type === 'ASSIGNMENT') {
    if (questions.length || (published && !instructions?.trim() && !instructionFileIds.length)) return fail('INVALID_INPUT');
  } else if (instructionFileIds.length || p.attachmentRequired || (published && !questions.length)) return fail('INVALID_INPUT');
  return { title, ...selection, instructions,
    ...(Object.hasOwn(p, 'teacherBrief') ? { teacherBrief: p.teacherBrief === null ? null : multiline(p.teacherBrief, 1200).trim() || null } : {}),
    ...(Object.hasOwn(p, 'objective') ? { objective: p.objective === null ? null : multiline(p.objective, 1400) || null } : {}),
    ...(Object.hasOwn(p, 'teacherComment') ? { teacherComment: p.teacherComment === null ? null : multiline(p.teacherComment, 5000) || null } : {}), attachmentRequired: p.attachmentRequired,
    instructionFileIds, materialIds, questions, deadline: p.deadline, allowLate: p.allowLate, aiGradingRubric, evaluationRubric,
    ...(mode ? { gradingMode: mode } : {}) };
}

/** AU-5 desde el plan (5d.3): el tema y hasta 100 actividades, uuid y sin repetidos. */
function relatedActivityIds(op: Record<string, unknown>) {
  const ids = op.activityIds;
  if (!uuid(op.topicId) || !Array.isArray(ids) || ids.length > 100 || !ids.every(uuid)
    || new Set(ids.map(id => id.toLowerCase())).size !== ids.length) return fail('INVALID_INPUT');
}

export function activityOperation(input: unknown) {
  const op = object(input, ['action', 'id', 'type', 'payload', 'title', 'unitId', 'unitIds', 'topicId', 'topicIds', 'deadline', 'allowLate', 'activityIds', 'gradingMode']);
  const shapes: Record<string, string[]> = {
    create: ['action', 'type'], save: ['action', 'id', 'payload'], publish: ['action', 'id'], withdraw: ['action', 'id'],
    metadata: ['action', 'id', 'title'], deadline: ['action', 'id', 'deadline', 'allowLate'], relateTopic: ['action', 'topicId', 'activityIds'],
    gradingMode: ['action', 'id', 'gradingMode'],
  };
  const base = typeof op.action === 'string' && Object.hasOwn(shapes, op.action) ? shapes[op.action] : undefined;
  // Al crear, «Cómo se corrige» es opcional: sin él, la actividad nace con nota (AT-12).
  const shape = base && op.action === 'create' && Object.hasOwn(op, 'gradingMode') ? [...base, 'gradingMode'] : base;
  if (!shape) return fail('INVALID_INPUT');
  if (op.action === 'metadata') {
    object(op, [...shape, 'unitId', 'unitIds', 'topicId', 'topicIds']);
    if (shape.some(key => !Object.hasOwn(op, key))) return fail('INVALID_INPUT');
    activityTopics(op, false);
  } else exactActivityObject(op, shape);
  if (op.action === 'create') { activityType(op.type); if (Object.hasOwn(op, 'gradingMode')) gradingMode(op.gradingMode); }
  else if (op.action === 'relateTopic') relatedActivityIds(op);
  else if (!uuid(op.id)) return fail('INVALID_INPUT');
  if (op.action === 'gradingMode') gradingMode(op.gradingMode);
  return op;
}
