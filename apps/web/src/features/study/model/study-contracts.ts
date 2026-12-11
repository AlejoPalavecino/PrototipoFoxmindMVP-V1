import type { AiBudgetRejectionCode, AiMonthlyQuotaRejection } from '../../../../../../src/core/contracts/ai-quota.ts';
import type { FoxyDiagram } from '../../../../../../src/core/domain/foxy/visual.ts';

export interface StudyTopic {
  id: string;
  title: string;
}
export interface StudyUnit {
  id: string;
  title: string;
  topics: StudyTopic[];
}
export interface StudyFolder {
  id: string;
  name: string;
  subject?: string;
  wizardStep?: number;
  academicYear: number;
  bannerKey: string;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED' | 'DELETED';
  revision: string;
  linkedClassroomId: string | null;
  planFileId: string | null;
  planOrigin?: {
    classroomId: string;
    classroomRevision: string;
  };
  materials?: {
    id: string;
    title: string;
    fileId: string;
    topicIds: string[];
  }[];
  units: StudyUnit[];
}
export interface StudySource {
  kind?: 'PLAN' | 'MATERIAL';
  id: string;
  version: string;
  title: string;
  origin: 'OWN' | 'CLASSROOM';
  fileId: string;
  available: boolean;
  readable?: boolean;
  extension?: string;
}
export interface StudyGeneration {
  requestId: string;
  kind: 'EXPLANATION' | 'NOTE' | 'OUTLINE' | 'IMAGE' | 'QUIZ' | 'EXERCISE' | 'MOCK_EXAM' | 'REVIEW_PLAN';
  review?: import('../../../../../../src/core/domain/study/review.ts').StudyReviewRequest;
  topicIds: string[];
  sourceIds?: string[];
  questionCount: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'ADAPTIVE';
  questionTypes?: string[];
  correctionMode?: 'IMMEDIATE' | 'END';
  diagramType?: string;
  /** ES-9: cómo pidió el estudiante que se le explique. */
  explanationStyle?: 'EXAMPLE' | 'STEPS' | 'ANALOGY';
  status: 'PENDING' | 'COMPLETE' | 'FAILED' | 'CANCELLED' | 'INSUFFICIENT';
  reason?: 'INTERRUPTED';
  errorCode?: AiBudgetRejectionCode;
  quota?: AiMonthlyQuotaRejection;
  missingInformation?: string[];
}
export interface StudyTurn {
  id?: string;
  role: string;
  content?: string;
  text?: string;
  /** 11k: en las respuestas, la página o sección y el pasaje exacto en que se apoyó, si se conocen. */
  sourceRefs?: {
    id: string;
    version: string;
    locator?: string;
    quote?: string;
  }[];
  generation?: StudyGeneration;
  generationRequestId?: string;
  creationId?: string;
  /** ES-10 (11l): el apunte guardado desde esta respuesta. */
  noteId?: string;
  practiceId?: string;
  examId?: string;
  /** 11f: cuándo se guardó; falta en lo anterior al corte 11. */
  createdAt?: string;
}
export interface StudyConversation {
  id: string;
  title: string;
  sourceUnavailable?: boolean;
  messages?: StudyTurn[];
  turns?: StudyTurn[];
}
export interface StudyCreation {
  id: string;
  title: string;
  markdown: string;
  body?: string;
  kind: string;
  conversationId?: string;
  diagram?: FoxyDiagram;
  sourceRefs?: StudyTurn['sourceRefs'];
  sourceUnavailable?: boolean;
  /** 11f: cuándo se creó; falta en lo anterior al corte 11. */
  createdAt?: string;
}
export interface StudyQuestion {
  id: string;
  prompt: string;
  type: string;
  options?: {
    id: string;
    text: string;
    label?: string;
  }[];
  explanation?: string;
  correctOptionIds?: string[];
  optionFeedback?: { optionId: string; text: string }[];
  scoringRule?: 'EXACT' | 'PARTIAL';
  sourceRefs?: { id: string; version: string }[];
  topicId?: string;
  /** F1: extensión del desarrollo y criterios de corrección, visibles al finalizar. */
  length?: 'SHORT' | 'LONG';
  criteria?: string[];
}
/** F1: configuración con la que se generó la práctica. */
export interface StudyPracticeSettings {
  difficulty: string;
  questionTypes?: string[];
  correctionMode: 'IMMEDIATE' | 'END';
}
export interface StudyPractice {
  id: string;
  previousPracticeId?: string;
  confirmedQuestionIds?: string[];
  attemptNumber?: number;
  kind?: string;
  title?: string;
  status: string;
  questions: StudyQuestion[];
  answers?: Record<string, string | string[]>;
  settings?: StudyPracticeSettings;
  justifications?: Record<string, string>;
  unsureQuestionIds?: string[];
  /** Fecha de cierre del intento; el Mapa de temas la usa para saber cuándo se practicó (F2). */
  finalizedAt?: string;
  result?: unknown;
  feedback?: unknown;
}
export interface StudyExam {
  id: string;
  title?: string;
  examAt?: string;
  timeZone: string;
  sessions: {
    id: string;
    topicId: string;
    startAt: string;
    endAt: string;
    topicIds: string[];
    title: string;
    minutes: number;
    reminderMinutes: number | null;
    activity?: string;
  }[];
  warnings?: string[];
  guidance?: string;
  conflicts?: {
    sessionId: string;
    occurrenceId: string;
    title: string;
  }[];
}
export interface StudyDetail {
  folder: StudyFolder;
  imageGenerationAvailable?: boolean;
  sources: StudySource[];
  conversations: StudyConversation[];
  creations: StudyCreation[];
  practices: StudyPractice[];
  exams: StudyExam[];
  scheduledReviewSessions?: { sessionId: string; eventId: string }[];
  memory: unknown;
}
/** Collection card data: topics with scored practice, the weakest one, and the next review already in the Agenda. */
export type StudyFolderSummary = Omit<StudyFolder, 'units' | 'materials'> & {
  progress?: { topics: number; practicedTopics: number; weakestTopic?: { id: string; title: string } };
  nextReview?: { startAt: string; endAt: string; title: string; timeZone: string };
  /** 11a: «Compartida con tu docente» o «Sólo vos» (falta en respuestas anteriores: se lee como no compartida). */
  progressShared?: boolean;
  /** Último cambio de la carpeta, que la API ya envía: «Ayer», «Hace 5 días» en la tarjeta. */
  updatedAt?: string;
};
/** 11c (ES-11): el plan de un aula antes de crear la carpeta; sólo lectura. */
export interface StudyClassroomPlanPreview {
  classroom: { id: string; name: string; subject: string; bannerKey: string };
  units: StudyUnit[];
}
export interface StudyCollection {
  items: StudyFolderSummary[];
  classrooms: {
    id: string;
    name: string;
    academicYear: number;
    archived?: boolean;
    /** 11b: materia, portada y cantidad de temas del plan (faltan en respuestas anteriores). */
    subject?: string;
    bannerKey?: string;
    topicCount?: number;
  }[];
  covers: {
    key: string;
    label: string;
    color?: string;
  }[];
}
