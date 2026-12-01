import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
/** Minimal structural operations consumed by the participation/attempts transport. */
export interface AttemptsHttpOperations {
    activityHistory(request: RequestContext, classroomId: string, activityId: string): Promise<unknown>;
    activitySubmissions(request: RequestContext, classroomId: string, activityId: string): Promise<unknown>;
    reopenActivity(request: RequestContext, classroomId: string, activityId: string, input: unknown): Promise<unknown>;
    activityAttempt(request: RequestContext, classroomId: string, attemptId: string): Promise<unknown>;
    activitySession(request: RequestContext, classroomId: string, activityId: string): Promise<unknown>;
    activityEligibility(request: RequestContext, classroomId: string, activityId: string): Promise<unknown>;
    startActivity(request: RequestContext, classroomId: string, activityId: string, input: unknown): Promise<unknown>;
    authorizeFirstSubmission(request: RequestContext, classroomId: string, activityId: string, input: unknown): Promise<unknown>;
    transferAttemptEditor(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    saveAttemptAnswer(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    submitQuestionnaireAttempt(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    removeAttemptAttachment(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    submitPracticalAttempt(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    savePracticalResponse(request: RequestContext, classroomId: string, attemptId: string, input: unknown): Promise<unknown>;
    assignmentSubmissions(request: RequestContext, classroomId: string, activityId: string): Promise<unknown>;
    assignmentSubmission(request: RequestContext, classroomId: string, attemptId: string): Promise<unknown>;
}
