import type { StoredStudyPractice } from './state.ts';
import { prioritizeStudyTopics, studyTopicMap, type StudyTopicEvidencePractice } from '../../../../../../src/core/domain/study/topic-map.ts';

/** F2: las prácticas guardadas, con las preguntas privadas, en la forma que usa el Mapa de temas. */
export function studyEvidencePractices(practices: readonly StoredStudyPractice[]): StudyTopicEvidencePractice[] {
    return practices.map(practice => ({
        id: practice.id, title: practice.title, kind: practice.kind, status: practice.status,
        ...(practice.finalizedAt ? { finalizedAt: practice.finalizedAt } : {}),
        questions: practice.privatePractice.questions, result: practice.result, feedback: practice.feedback,
        ...(practice.unsureQuestionIds ? { unsureQuestionIds: practice.unsureQuestionIds } : {}),
    }));
}

/** Repaso priorizado: los temas que cuestan y los que hay que repasar van primero. */
export function prioritizedStudyTopics<T extends { id: string }>(topics: readonly T[], practices: readonly StoredStudyPractice[], now = Date.now()): T[] {
    return prioritizeStudyTopics(topics, studyEvidencePractices(practices), now);
}

/** Estado del Mapa de temas por tema, para la evidencia que recibe Foxy. */
export function studyTopicStates(topics: readonly { id: string }[], practices: readonly StoredStudyPractice[], now = Date.now()) {
    return new Map(studyTopicMap(topics, studyEvidencePractices(practices), now).topics.map(entry => [entry.topicId, entry.state]));
}
