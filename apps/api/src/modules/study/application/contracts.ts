import type * as SharedStudy from '../../../../../../src/core/contracts/study.ts';
import type { StudyInput, StudyResult } from '../../../../../../src/core/domain/study/engine.ts';
import type { AiBudgetRejectionCode, AiMonthlyQuotaRejection } from '../../../../../../src/core/contracts/ai-quota.ts';
import type { StudyFeedbackInput, StudyFeedbackResult, StudyGenerationIntent, StudySource, StudyReviewWindow, StudyAgendaConflict, StudyNextReview } from '../domain/state.ts';
import type { RequestContext } from '../../../../../../src/core/contracts/request-context.ts';
export { STUDY_GENERATION_PENDING_MS, projectFolder, projectFolderSummary } from '../domain/state.ts';
export type { StudySource, StudyMaterial, StudyPlanOrigin, StudyFolder, StudyFolderSummary, StudySummaryRow, StudyPreferences, StudyGenerationIntent, StoredStudyPractice, StudyFeedbackInput, StudyFeedbackResult, StudyState, StudyReviewWindow, StudyAgendaConflict, StudyNextReview, FolderRow } from '../domain/state.ts';
import type { StudyFolder, StudyFolderSummary } from '../domain/state.ts';
export interface StudyGenerationView extends StudyGenerationIntent {
    status: 'PENDING' | 'COMPLETE' | 'FAILED' | 'CANCELLED' | 'INSUFFICIENT';
    reason?: 'INTERRUPTED';
    errorCode?: AiBudgetRejectionCode;
    quota?: AiMonthlyQuotaRejection;
    missingInformation?: string[];
}
export interface StudyQuery {
    query<T = Record<string, unknown>>(sql: string, ...values: unknown[]): Promise<T[]>;
}
export interface StudyDatabase {
    $transaction<T>(operation: (raw: {
        $queryRawUnsafe<T = unknown>(sql: string, ...values: unknown[]): Promise<T>;
    }) => Promise<T>, options?: { maxWait: number; timeout: number }): Promise<T>;
}
export type StudyAuthentication = (tx: StudyQuery, request: RequestContext, write: boolean) => Promise<string>;
export type StudyImageRaster = { mimeType: 'image/png' | 'image/jpeg'; bytes: Uint8Array };
export interface StudyImages {
    generate?(input: { message: string; topic?: string }, context: { ownerId: string; requestId: string; folderId: string; authorize?: () => Promise<void> }): Promise<StudyImageRaster>;
    store(tx: StudyQuery, ownerId: string, folderId: string, id: string, raster: StudyImageRaster): Promise<void>;
    read(tx: StudyQuery, ownerId: string, folderId: string, id: string): Promise<StudyImageRaster | undefined>;
}
export interface StudyOptions {
    database: StudyDatabase;
    authenticate: StudyAuthentication;
    images?: StudyImages;
    files?: {
        prepareRead?(tx: StudyQuery, source: StudySource, docxPreview?: boolean): Promise<StudyDocumentRead>;
        assertOwn(tx: StudyQuery, ownerId: string, folderId: string, fileId: string, purpose: 'plan' | 'material'): Promise<void>;
        readText?(tx: StudyQuery, source: StudySource): Promise<string>;
        previewDocx?(tx: StudyQuery, source: StudySource): Promise<string>;
        chatSources?(tx: StudyQuery, ownerId: string, folderId: string, conversationId?: string): Promise<StudySource[]>;
        readSource?(tx: StudyQuery, source: StudySource): Promise<{
            text: string;
            document?: StudySource['document'];
        }>;
    };
    agenda?: {
        conflicts?(tx: StudyQuery, ownerId: string, timeZone: string, sessions: StudyReviewWindow[]): Promise<StudyAgendaConflict[]>;
        scheduled?(tx: StudyQuery, ownerId: string, folderId: string): Promise<{ sessionId: string; eventId: string }[]>;
        /** Earliest upcoming review per folder that is still in the owner's Agenda. */
        nextReviews?(tx: StudyQuery, ownerId: string): Promise<({ folderId: string } & StudyNextReview)[]>;
        confirm(tx: StudyQuery, ownerId: string, folderId: string, exam: unknown, sessions: unknown[], requestId: string): Promise<unknown>;
        cancel(tx: StudyQuery, ownerId: string, folderId: string): Promise<void>;
    };
    generate?: (input: StudyInput, context?: {
        ownerId: string;
        requestId: string;
        folderId?: string;
        authorize?: () => Promise<void>;
    }) => Promise<StudyResult>;
    /** Transient partial answer of the owner's running chat request, if any. */
    chatPreview?(ownerId: string, folderId: string, requestId: string): string | undefined;
    feedback?: (input: StudyFeedbackInput, context?: {
        ownerId: string;
        requestId: string;
        authorize?: () => Promise<void>;
    }) => Promise<StudyFeedbackResult>;
}
export interface StudyDocumentRead {
    version: string;
    load(): Promise<{ text: string; document?: StudySource['document'] }>;
}

/**
 * P5 (2026-12-13 audit): what the API projects must satisfy the Study DTOs that the web reads, so a change on one side
 * fails to compile instead of drifting. Every field the web expects must be there with a compatible type; the API may
 * send more.
 */
type Satisfies<Projected extends Shared, Shared> = Projected;
export type StudyFolderWire = Satisfies<StudyFolder, SharedStudy.StudyFolder>;
export type StudyFolderSummaryWire = Satisfies<StudyFolderSummary & { progressShared: boolean }, SharedStudy.StudyFolderSummary>;
