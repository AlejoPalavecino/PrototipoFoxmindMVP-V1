import { studyTopicMap, type StudyTopicState } from '../../../../../../../src/core/domain/study/topic-map.ts';
import type { StudyPractice } from '../../model/study-contracts.ts';

export type CambioTema = { topicId: string; title: string; antes: StudyTopicState; despues: StudyTopicState };

/** Cómo quedó cada tema de la práctica: el estado del Mapa de temas antes y después de terminarla, con la misma cuenta que usa la carpeta. */
export function cambiosDeTemas(practice: StudyPractice, practices: readonly StudyPractice[], topics: readonly { id: string; title: string }[]): CambioTema[] {
  const fecha = (item: StudyPractice) => Date.parse(item.finalizedAt ?? ''), cuando = Number.isFinite(fecha(practice)) ? fecha(practice) : Date.now();
  const previas = practices.filter(item => item.id !== practice.id && item.status === 'FINALIZED' && !(fecha(item) > cuando));
  const suyos = topics.filter(topic => practice.questions.some(question => question.topicId === topic.id));
  const antes = studyTopicMap(suyos, previas, cuando).topics, despues = studyTopicMap(suyos, [...previas, practice], cuando).topics;
  return suyos.map((topic, i) => ({ topicId: topic.id, title: topic.title, antes: antes[i]!.state, despues: despues[i]!.state }));
}
