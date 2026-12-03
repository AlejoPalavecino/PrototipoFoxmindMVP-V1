export { STUDY_PROGRESS_SHARING_CONSENT_VERSION, STUDY_PROGRESS_SHARING_MIN_AGE, sharedStudyLabels, studyProgressSharingConsent }
  from '../domain/study/progress-sharing.ts';
export type { PutStudyProgressSharing, SharedStudyTopic, SharedStudyProgress, SharedStudyEntry, SharedStudySignal, SharedStudyGroup }
  from '../domain/study/progress-sharing.ts';

/** D5: el consentimiento vigente de una carpeta, tal como lo ve su dueño. */
export interface StudyProgressSharing {
  classroomId: string;
  consentVersion: string;
  consentedAt: string;
}

export interface StudyProgressSharingView {
  sharing: StudyProgressSharing | null;
}
