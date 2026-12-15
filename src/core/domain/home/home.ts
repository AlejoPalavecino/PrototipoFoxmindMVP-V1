import type { EventColor, EventKind } from '../agenda/types.ts';
import { CodedError } from '../shared/coded-error.ts';
import type { Page } from '../shared/page.ts';

export type Participation = 'study' | 'teach' | 'mixed' | 'none';
export const HOME_MODULES = ['pending', 'review', 'feedback', 'agenda', 'queries', 'materials', 'classrooms', 'drafts', 'submitted', 'study'] as const;
export type HomeModuleName = typeof HOME_MODULES[number];
export type HomeRole = 'teacher' | 'student';
export type HomeActivityType = 'ASSIGNMENT' | 'QUESTIONNAIRE' | 'EVALUATION';
export interface HomeRoom {
  id: string; name: string; division: string; subject: string;
  role: HomeRole; coverKey: string; archived: boolean; timeZone: string;
}
export type HomeTarget =
  | { kind: 'classroom'; classroomId: string; section: 'plan' | 'library' | 'progress' | 'wall' | 'members'; topicId?: string }
  | { kind: 'activity'; classroomId: string; activityId: string; mode?:'respond' }
  | { kind: 'submissions'; classroomId: string; activityId: string; attemptId?: string; filter: 'unpublished' }
  | { kind: 'grade'; classroomId: string; activityId: string; attemptId: string; gradeId: string }
  | { kind: 'wall'; classroomId: string; postId: string }
  | { kind: 'material'; classroomId: string; materialId: string }
  /** `mode: 'foxy'` abre «Crear con Foxy» en Actividades (corte 9, FX-2); sin él, se elige el camino. */
  | { kind: 'create-activity'; classroomId: string; mode?: 'foxy' }
  | { kind: 'upload-material' | 'publish-notice'; classroomId: string }
  | { kind: 'private-event'; eventId: string; occurrenceId: string; date: string }
  | { kind: 'study-folder'; folderId: string };
export interface HomeItem { id: string; title: string; target: HomeTarget }
export interface PendingItem extends HomeItem {
  classroom: HomeRoom; activityType: HomeActivityType;
  state: 'first-submission' | 'resubmission'; attemptId: string | null;
  deadlineAt: string | null; reception: 'open' | 'closed'; late: boolean;
  questionProgress?:{answered:number;total:number}|null;
}
export interface ReviewItem extends HomeItem {
  classroom: HomeRoom; activityType: HomeActivityType;
  needsReview: number; readyToPublish: number; oldestSubmittedAt: string;
  studentName?: string; attemptNumber?: number;
}
export interface FeedbackItem extends HomeItem {
  classroom: HomeRoom; activityType: HomeActivityType; attemptNumber: number;
  /** Nulo en una devolución sin nota (AT-12). */
  finalGrade: string | null; publishedAt: string; changedAt: string; availability: 'available';
  overallFeedback?:string|null;
}
export interface QueryItem extends HomeItem { classroom: HomeRoom; updatedAt: string; authorName?: string }
export interface MaterialItem extends HomeItem { classroom: HomeRoom; publishedAt: string; extension: string }
export interface AgendaItem extends HomeItem {
  source: 'PRIVATE_EVENT' | 'ACADEMIC_DEADLINE'; startAt: string | null;
  date: string; timeZone: string; allDay: boolean; classroom: HomeRoom | null;
  endAt?: string | null; color?: EventColor; category?: EventKind;
}
export interface DraftItem extends HomeItem { classroom: HomeRoom; activityType: HomeActivityType; updatedAt: string }
export interface SubmittedItem extends HomeItem { classroom: HomeRoom; activityType: HomeActivityType; attemptNumber: number; submittedAt: string }
export interface ClassroomItem extends HomeItem {
  classroom: HomeRoom;
  planProgress?: { taught: number; total: number };
  nextTopic?: { unitId: string; unitName: string; topicId: string; topicName: string } | null;
}
/** «Seguí donde dejaste»: una carpeta de Mi estudio, sin aula. Cuenta preguntas, nunca aciertos (D2). */
export interface StudyItem extends HomeItem {
  target: { kind: 'study-folder'; folderId: string };
  subject: string; bannerKey: string;
  lastPractice: { finalizedAt: string; questions: number } | null;
  suggestedTopic: { id: string; title: string; state: 'STRUGGLING' | 'TO_REVIEW' } | null;
}
export type HomePage<T> =
  | ({ status: 'ready'; totalItems: number | null } & Page<T>)
  | { status: 'error'; code: 'SERVICE_UNAVAILABLE'; retryable: true }
  | { status: 'not-applicable' };
export interface HomeModules {
  pending: HomePage<PendingItem>;
  drafts: HomePage<DraftItem>; submitted: HomePage<SubmittedItem>;
  review: HomePage<ReviewItem> & { totals?: { attempts: number; needsReview: number; readyToPublish: number } };
  feedback: HomePage<FeedbackItem>; agenda: HomePage<AgendaItem> & {preview?:{personal:AgendaItem[];deadline:AgendaItem|null}}; queries: HomePage<QueryItem>;
  materials: HomePage<MaterialItem>; classrooms: HomePage<ClassroomItem>; study: HomePage<StudyItem>;
}
export interface HomeResponse {
  version: 1; subjectId: string; generatedAt: string; timeZone: string; participation: Participation;
  memberships: { study: number; teach: number; archived: number };
  setup: { drafts: number; invitations: number }; modules: HomeModules;
}
export interface HomeQuery { timeZone: string }
export interface HomePageQuery extends HomeQuery { module: HomeModuleName; cursor: string | null; order?: 'asc' | 'desc' }
export interface HomeModuleResponse<M extends HomeModuleName = HomeModuleName> {
  subjectId: string; generatedAt: string; module: M; page: HomeModules[M];
}
export class HomeError extends CodedError<'INVALID_INPUT' | 'FORBIDDEN' | 'SERVICE_UNAVAILABLE'> {}
