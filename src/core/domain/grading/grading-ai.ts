import { isRecord } from '../shared/record.ts';
export interface GradingAiQuestionSpec { ref: string; maxPoints: string; manual: boolean }
export interface GradingAiSpec {
  type: 'ASSIGNMENT' | 'QUESTIONNAIRE' | 'EVALUATION';
  questions: GradingAiQuestionSpec[];
  /** Cantidad de criterios de la rúbrica congelada en el pedido (14b); ausente sin rúbrica. */
  criteria?: number;
}
/** Niveles por criterio (AT-13): Logrado, En proceso e Inicial. */
export type GradingAiRubricLevel = 'ACHIEVED' | 'IN_PROGRESS' | 'INITIAL';
export const gradingAiRubricLevelScores: Record<GradingAiRubricLevel, string> = { ACHIEVED: '10', IN_PROGRESS: '6.5', INITIAL: '3' };
export interface GradingAiRubricMark { criterionIndex: number; level: GradingAiRubricLevel }
interface ProposalBody {
  overallGrade: string | null;
  overallFeedback: string;
  questions: { ref: string; points: string | null; feedback: string }[];
  warnings: string[];
}
/** v1 son las propuestas anteriores al corte 14b; v2 suma un nivel por criterio de la rúbrica. */
export type GradingAiProposal = (ProposalBody & { schemaVersion: 'grading-proposal-v1' })
  | (ProposalBody & { schemaVersion: 'grading-proposal-v2'; rubricMarks: GradingAiRubricMark[] });

const invalid = (): never => { throw new Error('INVALID_AI_OUTPUT'); };
function record(value: unknown, keys: string[]): Record<string, unknown> {
  if (!isRecord(value)) return invalid();
  const object = value as Record<string, unknown>;
  if (Object.keys(object).length !== keys.length || !keys.every(key => Object.hasOwn(object, key))) return invalid();
  return object;
}
function text(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.length <= limit;
}
function hundredths(value: unknown): bigint {
  if (typeof value !== 'string' || value.length > 20 || !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(value)) return invalid();
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole!) * 100n + BigInt(fraction.padEnd(2, '0'));
}
function validateQuestions(value: unknown, spec: GradingAiSpec): void {
  if (!Array.isArray(value) || value.length !== spec.questions.length || value.length > 500) return invalid();
  const expected = new Map(spec.questions.map(question => [question.ref, question]));
  if (expected.size !== spec.questions.length) return invalid();
  const seen = new Set<string>();
  for (const item of value) {
    const question = record(item, ['ref', 'points', 'feedback']);
    if (typeof question.ref !== 'string' || seen.has(question.ref) || !text(question.feedback, 5000)) return invalid();
    const rule = expected.get(question.ref);
    if (!rule) return invalid();
    seen.add(question.ref);
    if (rule.manual ? hundredths(question.points) > hundredths(rule.maxPoints) : question.points !== null) return invalid();
  }
}

function validateRubricMarks(value: unknown, criteria: number): void {
  if (!Array.isArray(value) || value.length !== criteria) return invalid();
  const seen = new Set<number>();
  for (const item of value) {
    const mark = record(item, ['criterionIndex', 'level']);
    const index = mark.criterionIndex;
    if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= criteria || seen.has(index)
      || !Object.hasOwn(gradingAiRubricLevelScores, String(mark.level))) return invalid();
    seen.add(index);
  }
}
/** Validates untrusted provider output without changing deterministic objective scoring. */
export function validateGradingAiProposal(value: unknown, spec: GradingAiSpec): GradingAiProposal {
  const version = isRecord(value) ? (value as Record<string, unknown>).schemaVersion : undefined;
  const v2 = version === 'grading-proposal-v2';
  const proposal = record(value, ['schemaVersion', 'overallGrade', 'overallFeedback', 'questions', 'warnings', ...(v2 ? ['rubricMarks'] : [])]);
  const criteria = spec?.criteria ?? 0;
  if (!Number.isInteger(criteria) || criteria < 0 || criteria > 12) return invalid();
  // Una entrega con rúbrica exige un nivel por criterio; v1 sólo vale sin rúbrica.
  if (v2) validateRubricMarks(proposal.rubricMarks, criteria); else if (criteria > 0) return invalid();
  if (!['grading-proposal-v1', 'grading-proposal-v2'].includes(String(proposal.schemaVersion)) || !text(proposal.overallFeedback, 5000)
    || !Array.isArray(proposal.warnings) || proposal.warnings.length > 20
    || !proposal.warnings.every(warning => text(warning, 1000) && warning.trim().length > 0)) return invalid();
  if (!spec || !Array.isArray(spec.questions) || !['ASSIGNMENT', 'QUESTIONNAIRE', 'EVALUATION'].includes(spec.type)) return invalid();
  if (spec.type === 'ASSIGNMENT') {
    if (spec.questions.length !== 0 || hundredths(proposal.overallGrade) > 1000n) return invalid();
  } else if (proposal.overallGrade !== null) return invalid();
  validateQuestions(proposal.questions, spec);
  return value as GradingAiProposal;
}
/** Pasa los niveles propuestos a `rubricMarks` de la corrección privada (10, 6,5 y 3). */
export function proposalRubricMarks(proposal: GradingAiProposal): { criterionIndex: number; score: string }[] {
  if (proposal.schemaVersion !== 'grading-proposal-v2') return [];
  return [...proposal.rubricMarks].sort((a, b) => a.criterionIndex - b.criterionIndex)
    .map(mark => ({ criterionIndex: mark.criterionIndex, score: gradingAiRubricLevelScores[mark.level] }));
}
