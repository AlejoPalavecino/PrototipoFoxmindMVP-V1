import type { SharedStudyGroup } from './study-progress-sharing.ts';
import type { ActivityType } from './activities.ts';

export type { GradingQuestion, GradingData, GradeCorrectionsData, PublishedResultData } from '../domain/grading/grading-types.ts';

export interface CompletionProgress {
  expected: number; delivered: number; pending: number; onTime: number; late: number; pendingResubmissions: number;
  percentage: string | null; emptyLabel: string | null;
}

export interface ProgressActivity {
  id: string; title: string; type: ActivityType; expected: boolean;
  firstSubmission: { id: string; number: number; submittedAt: string; appliedDeadlineAt: string | null; late: boolean } | null;
  pendingResubmission: boolean;
  /** Nula sin corrección publicada y en una devolución sin nota (AT-12), que nunca entra en promedios. */
  grade: string | null;
  gradingMode?: import('./activities.ts').GradingMode;
  /** Attempt that produced the effective published grade; null without a published result. */
  publishedAttemptId?: string | null;
  /** Teacher-only status of the latest confirmed submission. Never a private grade. */
  review?: { attemptId: string; state: 'pending' | 'saved' | 'published' } | null;
}

export interface StudentProgress {
  studentId: string; firstName: string; lastName: string; currentMember: boolean;
  completion: CompletionProgress; performance: { graded: number; average: string | null }; activities: ProgressActivity[];
}

export type ProgressData = { revision: string; archived: boolean; plan: { total: number; taught: number; percentage: string | null;
  units?: { id: string; name: string; total: number; taught: number }[] } } & (
  { scope: 'classroom'; studentCount: number; students: StudentProgress[]; completion: CompletionProgress;
    performance: { gradedStudents: number; average: string | null };
    /** D5: «Temas que le cuestan al grupo»; nulo con menos de tres estudiantes que comparten. */
    studyGroup?: SharedStudyGroup | null }
  | ({ scope: 'member' } & StudentProgress)
  | ({ scope: 'self';
    /** AU-14: de sus notas publicadas, por tema del plan: promedio 8 o más («Lo que mejor te sale») y menos de 6 («Para reforzar»). */
    topics: { best: TopicResult[]; reinforce: TopicResult[] } } & StudentProgress)
);
export interface TopicResult { topicId: string; name: string; average: string; graded: number }

export interface Summary {
  firstName: string; lastName: string; email?: string; division?: string; progress?: boolean;
  attempts: { id: string; activityId?: string; title: string; submittedAt: string; number: number; grade: string | null; published: boolean | null }[];
}
