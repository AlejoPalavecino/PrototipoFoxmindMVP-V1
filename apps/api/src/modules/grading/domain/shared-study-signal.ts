import type { SharedStudyEntry, SharedStudyGroup, SharedStudyProgress, SharedStudySignal }
  from '../../../../../../src/core/domain/study/progress-sharing.ts';

/** D5: la vista del grupo sólo aparece con al menos tres estudiantes que comparten, para no identificar a nadie por descarte. */
export const SHARED_STUDY_GROUP_MINIMUM = 3;
const GROUP_TOPIC_LIMIT = 5;

/**
 * D5.1: lo compartido cuenta sólo si un tema sigue en «Te está costando» en dos prácticas separadas por siete días
 * o más. Mide persistencia, no cantidad: practicar mucho nunca suma, y cuando el tema mejora la señal se retira sola.
 */
export function sharedStudySignal(folders: readonly SharedStudyProgress[]): SharedStudySignal | null {
  const topics = new Map<string, string | null>();
  for (const folder of folders) {
    for (const topic of folder.topics) {
      if (topic.state !== 'STRUGGLING' || !topic.persistent) continue;
      const since = topic.strugglingSince ?? null, known = topics.get(topic.title);
      if (!topics.has(topic.title) || (since && (!known || since < known))) topics.set(topic.title, since);
    }
  }
  return topics.size ? { topics: [...topics].map(([title, since]) => ({ title, since })) } : null;
}

/** Agrupa lo compartido por estudiante dentro de cada aula. */
export function sharedStudyByStudent(entries: readonly SharedStudyEntry[]) {
  const byStudent = new Map<string, SharedStudyProgress[]>();
  for (const entry of entries) {
    const key = `${entry.classroomId}:${entry.studentId}`;
    byStudent.set(key, [...byStudent.get(key) ?? [], entry.progress]);
  }
  return (classroomId: string, studentId: string) => byStudent.get(`${classroomId}:${studentId}`) ?? [];
}

/**
 * «Temas que le cuestan al grupo»: cuántos estudiantes que comparten tienen cada tema en «Te está costando».
 * Sin nombres, y nulo por debajo del mínimo.
 */
export function sharedStudyGroup(entries: readonly SharedStudyEntry[]): SharedStudyGroup | null {
  const students = new Set(entries.map(entry => entry.studentId));
  if (students.size < SHARED_STUDY_GROUP_MINIMUM) return null;
  const struggling = new Map<string, Set<string>>();
  for (const entry of entries) {
    for (const topic of entry.progress.topics) {
      if (topic.state !== 'STRUGGLING') continue;
      struggling.set(topic.title, (struggling.get(topic.title) ?? new Set()).add(entry.studentId));
    }
  }
  const topics = [...struggling].map(([title, who]) => ({ title, students: who.size }))
    .sort((left, right) => right.students - left.students || left.title.localeCompare(right.title, 'es'))
    .slice(0, GROUP_TOPIC_LIMIT);
  return { sharingStudents: students.size, topics };
}
