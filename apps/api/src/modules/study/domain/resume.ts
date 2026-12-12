import type { StudyItem } from '../../../../../../src/core/domain/home/home.ts';
import type { FolderFields } from '../../../../../../src/core/domain/study/folders.ts';
import { studySuggestedTopic, studyTopicMap } from '../../../../../../src/core/domain/study/topic-map.ts';
import type { StoredStudyPractice } from './state.ts';
import { studyEvidencePractices } from './topic-evidence.ts';

/** Lo que Inicio lee de una carpeta: los campos y las prácticas guardadas, nada más. */
export type StudyResumeRow = { id: string; fields: Partial<FolderFields> | null; practices: StoredStudyPractice[] | null };

/**
 * Corte 4, parte 4b: «Seguí donde dejaste». Decisiones del usuario (2026-12-07): dice cuántas preguntas tuvo la última
 * práctica terminada, nunca cuántas acertó (D2: «nunca como nota»), y propone el tema que sugiere Foxy dentro de la
 * carpeta (D2), con la misma regla. No sale ninguna respuesta, puntaje ni consigna.
 */
export function studyResumeItem(row: StudyResumeRow, now = Date.now()): StudyItem {
  const fields = row.fields ?? {};
  const topics = (fields.units ?? []).flatMap(unit => unit.topics ?? []);
  const finalized = (row.practices ?? []).filter(practice => practice.status === 'FINALIZED' && practice.privatePractice);
  let last: { at: number; questions: number } | undefined;
  for (const practice of finalized) {
    const at = Date.parse(practice.finalizedAt ?? '');
    if (Number.isFinite(at) && (!last || at > last.at)) last = { at, questions: practice.privatePractice.questions.length };
  }
  const suggestion = studySuggestedTopic(studyTopicMap(topics, studyEvidencePractices(finalized), now));
  const topic = suggestion && topics.find(entry => entry.id === suggestion.topicId);
  return {
    id: row.id, title: fields.name ?? 'Carpeta de estudio', target: { kind: 'study-folder', folderId: row.id },
    subject: fields.subject ?? '', bannerKey: fields.bannerKey ?? '',
    lastPractice: last ? { finalizedAt: new Date(last.at).toISOString(), questions: last.questions } : null,
    suggestedTopic: suggestion && topic ? { id: topic.id, title: topic.title, state: suggestion.state } : null,
  };
}
