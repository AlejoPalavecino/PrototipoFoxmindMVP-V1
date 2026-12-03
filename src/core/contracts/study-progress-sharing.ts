export { STUDY_PROGRESS_SHARING_CONSENT_VERSION, STUDY_PROGRESS_SHARING_MIN_AGE, studyProgressSharingConsent }
  from '../domain/study/progress-sharing.ts';
export type { PutStudyProgressSharing } from '../domain/study/progress-sharing.ts';

/** D5: el consentimiento vigente de una carpeta, tal como lo ve su dueño. */
export interface StudyProgressSharing {
  classroomId: string;
  consentVersion: string;
  consentedAt: string;
}

export interface StudyProgressSharingView {
  sharing: StudyProgressSharing | null;
}

/** D5: lo que ve el docente. Nunca incluye chats, respuestas, archivos ni creaciones. */
export interface SharedStudyTopic {
  title: string;
  state: 'UNPRACTICED' | 'ON_TRACK' | 'MASTERED' | 'TO_REVIEW' | 'STRUGGLING';
  errorTypes: ('CONCEPT' | 'PROCEDURE' | 'PROMPT_READING' | 'VOCABULARY' | 'INCOMPLETE')[];
  /** D5.1: el tema sigue costando en prácticas separadas por siete días o más. */
  persistent: boolean;
  strugglingSince?: string;
}

export interface SharedStudyProgress {
  folderName: string;
  topics: SharedStudyTopic[];
  practices: number;
  lastPracticeAt?: string;
  sharedAt: string;
}
