import type { GradingData, GradeCorrectionsData, PublishedResultData, ProgressData } from '../../../../../../src/core/contracts/grading.ts';
import type { PrivateGradingInput, gradeCorrectionInput } from '../../../../../../src/core/domain/grading/grading.ts';
import type { GradingAiProposal } from '../../../../../../src/core/domain/grading/grading-ai.ts';

export interface GradingEditingOperations {
  load(signal?: AbortSignal): Promise<GradingData>;
  save(input: PrivateGradingInput, signal?: AbortSignal): Promise<GradingData>;
  fileUrl(id: string, preview?: boolean): string;
}
export interface GradingPublicationOperations {
  publish(revision: string, signal?: AbortSignal): Promise<GradingData>;
}
export interface GradingAiJob {
  id: string | null; state: string; snapshotHash: string | null; proposal: GradingAiProposal | null; error?: string | null;
  /** P3: con AI_MONTHLY_BUDGET_EXCEEDED, el saldo que queda y la renovación. */
  quota?: unknown;
}
export interface GradingAiDecision { requestId: string; revision: string }
export interface GradingAiApplication extends GradingAiDecision { snapshotHash: string; proposal: GradingAiProposal }
/** «Corregir con Foxy» (AU-1, AT-16): pedir, consultar, usar o descartar la propuesta de una entrega. */
export interface GradingAiReviewOperations {
  load(signal?: AbortSignal): Promise<GradingAiJob | null>;
  request(input: GradingAiDecision, signal?: AbortSignal): Promise<GradingAiJob>;
  apply(jobId: string, input: GradingAiApplication, signal?: AbortSignal): Promise<unknown>;
  discard(jobId: string, input: GradingAiDecision, signal?: AbortSignal): Promise<unknown>;
}
export interface GradeCorrectionsOperations {
  load(signal?: AbortSignal): Promise<GradeCorrectionsData>;
  correct(input: ReturnType<typeof gradeCorrectionInput>, signal?: AbortSignal): Promise<GradeCorrectionsData>;
}
export interface GradingResultsOperations {
  load(signal?: AbortSignal): Promise<PublishedResultData>;
  fileUrl(id: string, preview?: boolean): string;
}
export interface GradingProgressOperations {
  load(studentId?: string, signal?: AbortSignal): Promise<ProgressData>;
}
export interface StudentSummaryFinding { text: string; evidenceRefs: string[] }
export interface StudentSummary {
  /** AVAILABLE: no hay pedido para la evidencia actual (AU-10); PENDING: pedida, en cola. */
  state: 'AVAILABLE' | 'PENDING' | 'RUNNING' | 'READY' | 'INSUFFICIENT_EVIDENCE' | 'STALE' | 'FAILED' | 'DISABLED';
  generatedAt: string | null;
  evidenceHash: string | null;
  /** P3: con AI_MONTHLY_BUDGET_EXCEEDED, el saldo que queda y la renovación. */
  quota?: unknown;
  evidenceReferences?: { ref: string; title: string }[];
  report: {
    overview: string;
    strengths: StudentSummaryFinding[];
    supportNeeds: StudentSummaryFinding[];
    recommendations: StudentSummaryFinding[];
    limitations: string[];
  } | null;
  error: string | null;
}
export interface StudentSummaryOperations {
  load(signal?: AbortSignal): Promise<StudentSummary>;
  /** AU-10: «Pedir lectura», con el saldo del docente. */
  request(): Promise<StudentSummary>;
}
