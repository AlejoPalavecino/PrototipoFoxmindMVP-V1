import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
/** Minimal structural operations consumed by the grading/review transport. */
export interface ReviewHttpOperations {
    getAttemptResult(request: RequestContext, classroomId: string, attemptId: string): Promise<unknown>;
    publishAttemptGrade(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    getGradeCorrections(request: RequestContext, classroomId: string, attemptId: string): Promise<unknown>;
    correctPublishedGrade(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    getGradingAi(request: RequestContext, classroomId: string, attemptId: string): Promise<unknown>;
    requestGradingAi(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    applyGradingAi(request: RequestContext, classroomId: string, attemptId: string, generationId: string, input: unknown): Promise<unknown>;
    discardGradingAi(request: RequestContext, classroomId: string, attemptId: string, generationId: string, input: unknown): Promise<unknown>;
    getAttemptGrading(request: RequestContext, classroomId: string, attemptId: string): Promise<unknown>;
    saveAttemptGrading(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    getStudentAiReport(request: RequestContext, classroomId: string, studentId: string): Promise<unknown>;
    requestStudentAiReport(request: RequestContext, classroomId: string, studentId: string): Promise<unknown>;
    getProgress(request: RequestContext, classroomId: string): Promise<unknown>;
    getStudentProgress(request: RequestContext, classroomId: string, studentId: string): Promise<unknown>;
}
