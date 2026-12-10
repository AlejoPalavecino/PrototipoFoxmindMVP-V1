import type { StudyInput, StudyResult, StudyPractice, StudyAnswers, PracticeResult, SourceRef, CitedSourceRef, planExam, StudyDevelopmentFeedback,
    StudyDifficulty, StudyQuestionKind, StudyCorrectionMode, StudyExplanationStyle } from '../../../../../../src/core/domain/study/engine.ts';
import type { FolderFields } from '../../../../../../src/core/domain/study/folders.ts';
import type { StudyReviewRequest } from '../../../../../../src/core/domain/study/review.ts';
import type { FoxyDiagramRequest } from '../../../../../../src/core/domain/foxy/diagram-catalog.ts';
import { studyFolderProgress, type StudyFolderProgress, type StudyScoreRow, type StudyTopicRef } from '../../../../../../src/core/domain/study/progress.ts';
export interface StudySource {
    kind?: 'PLAN' | 'MATERIAL';
    extension?: string;
    readable?: boolean;
    id: string;
    version: string;
    title: string;
    origin: 'OWN' | 'CLASSROOM';
    fileId: string;
    text: string;
    available: boolean;
    ownerId?: string;
    folderId?: string;
    classroomId?: string;
    conversationId?: string;
    fromChatCopy?: boolean;
    document?: {
        kind: 'pdf';
        bytes: Uint8Array;
    } | {
        kind: 'text';
        text: string;
    };
}
export interface StudyMaterial {
    id: string;
    fileId: string;
    title: string;
    topicIds: string[];
}
export type StudyPlanOrigin = { classroomId: string; classroomRevision: string };
export interface StudyFolder extends FolderFields {
    planOrigin?: StudyPlanOrigin;
    id: string;
    ownerId: string;
    status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED' | 'DELETED';
    revision: string;
    materials: StudyMaterial[];
    createdAt: string;
    updatedAt: string;
}
/** The next review already in the student's Agenda, for the collection card. */
export type StudyNextReview = { startAt: string; endAt: string; title: string; timeZone: string };
export type StudyFolderSummary = Omit<StudyFolder, 'units' | 'materials'> & { progress: StudyFolderProgress; nextReview?: StudyNextReview;
    /** 11a: el permiso de compartir vale hoy (carpeta activa y vinculada, aula sin archivar, membresía vigente). */
    progressShared?: boolean };
export type StudySummaryRow = Omit<FolderRow, 'state'> & {fields: Omit<FolderFields, 'units'>; topics?: StudyTopicRef[] | null; scores?: StudyScoreRow[] | null};
function projectFields<T extends Pick<FolderFields, 'subject' | 'wizardStep'>>(fields: T, draft: boolean) {
    const { wizardStep, ...rest } = fields;
    return { ...rest, subject: fields.subject ?? '', ...(draft ? { wizardStep: wizardStep ?? 0 } : {}) };
}
export function projectFolderSummary(r: StudySummaryRow): StudyFolderSummary {
    return {id:r.id,ownerId:r.owner_id,status:r.status,revision:String(r.revision),...projectFields(r.fields, r.status === 'DRAFT'),
        createdAt:r.created_at.toISOString(),updatedAt:r.updated_at.toISOString(),progress:studyFolderProgress(r.topics ?? [], r.scores ?? [])};
}
export interface StudyPreferences {
    difficulty: StudyDifficulty;
    questionCount: number;
    topicIds: string[];
    lastTool: 'EXPLANATION' | 'NOTE' | 'OUTLINE' | 'QUIZ' | 'EXERCISE' | 'MOCK_EXAM';
    /** F1: la carpeta recuerda la última configuración de práctica. */
    questionTypes?: StudyQuestionKind[];
    correctionMode?: StudyCorrectionMode;
}
/** F1: configuración con la que se generó una práctica; la heredan los intentos siguientes. */
export type StudyPracticeSettings = { difficulty: StudyDifficulty; questionTypes?: StudyQuestionKind[]; correctionMode: StudyCorrectionMode };
export const STUDY_GENERATION_PENDING_MS = 600000;
export interface StudyGenerationIntent {
    requestId: string;
    kind: StudyPreferences['lastTool'] | 'IMAGE' | 'REVIEW_PLAN';
    review?: StudyReviewRequest;
    topicIds: string[];
    sourceIds?: string[];
    questionCount: number;
    difficulty: StudyPreferences['difficulty'];
    questionTypes?: StudyQuestionKind[];
    correctionMode?: StudyCorrectionMode;
    /** F4: tipo de esquema pedido en Conectar ideas. */
    diagramType?: FoxyDiagramRequest;
    /** ES-9: cómo pidió el estudiante que se le explique. */
    explanationStyle?: StudyExplanationStyle;
}
export type StoredStudyPractice = {
    id: string; kind: string; title: string; version: number; status: string;
    sourceRefs: SourceRef[]; privatePractice: StudyPractice; answers: StudyAnswers;
    conversationId?: string; previousPracticeId?: string; attemptNumber?: number;
    confirmedQuestionIds?: string[];
    settings?: StudyPracticeSettings;
    /** F1: justificación de verdadero o falso y preguntas marcadas «no estoy seguro». */
    justifications?: Record<string, string>; unsureQuestionIds?: string[];
    result?: PracticeResult; feedback?: StudyDevelopmentFeedback | { status: 'PENDING' };
    finalizedAt?: string;
};
export type StudyFeedbackInput = { practice: StudyPractice; answers: StudyAnswers; sources: StudySource[]; history?: StudyInput['history'];
    justifications?: Record<string, string> };
export type StudyFeedbackResult = StudyDevelopmentFeedback;
/** Known fields of persisted v1 records; optional turn IDs preserve earlier valid history. */
/** 11f: `createdAt` (ISO) se guarda desde el corte 11; los turnos y creaciones anteriores no lo tienen y se siguen leyendo. */
export const studyStamp = () => new Date().toISOString();
export type StoredStudyTurn = { id?: string; role: string; text?: string; sourceRefs?: CitedSourceRef[]; createdAt?: string;
    attachmentIds?: string[]; generation?: StudyGenerationIntent; generationRequestId?: string; creationId?: string; practiceId?: string; examId?: string;
    /** ES-10 (11l): el apunte que se guardó desde esta respuesta. */
    noteId?: string };
export type StoredStudyConversation = { id: string; title: string; turns: StoredStudyTurn[] };
export type StoredStudyCreation = { id: string; kind: string; title: string; markdown: string; sourceRefs: CitedSourceRef[]; revision: number; conversationId?: string; diagram?: StudyResult['diagram']; createdAt?: string };
export type StudyReviewSession = ReturnType<typeof planExam>['sessions'][number] & {
    reminderMinutes?: number | null;
    activity?: string;
};
export type StoredStudyExam = { id: string; title: string; examAt: string; timeZone: string; sessions: StudyReviewSession[]; warnings: string[]; conflicts?: StudyAgendaConflict[]; guidance?: string };
export interface StudyState {
    version: 1;
    fields: FolderFields;
    planOrigin?: StudyPlanOrigin;
    materials: StudyMaterial[];
    conversations: StoredStudyConversation[];
    creations: StoredStudyCreation[];
    practices: StoredStudyPractice[];
    exams: StoredStudyExam[];
    memory: Record<string, unknown> & {preferences?: StudyPreferences};
    receipts: Record<string, {
        hash: string;
        result: unknown;
        pendingAt?: string;
    }>;
}
export type StudyReviewWindow = { id:string; startAt:string; endAt:string };
export type StudyAgendaConflict = { sessionId:string; occurrenceId:string; title:string };
export interface FolderRow {
    id: string;
    owner_id: string;
    status: StudyFolder['status'];
    revision: bigint;
    state: StudyState;
    created_at: Date;
    updated_at: Date;
}
export function projectFolder(r: FolderRow): StudyFolder { return { id: r.id, ownerId: r.owner_id, status: r.status, revision: String(r.revision), ...projectFields(r.state.fields, r.status === 'DRAFT'), ...(r.state.planOrigin ? { planOrigin: r.state.planOrigin } : {}), materials: r.state.materials, createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString() }; }
