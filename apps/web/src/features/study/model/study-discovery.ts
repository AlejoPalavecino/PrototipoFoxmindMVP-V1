import type { StudyPractice } from './study-contracts.ts';

export function canManageStudyMaterial(
  folder: { materials?: { id: string }[] },
  source: { id: string; kind?: string; origin: string },
): boolean {
  return source.origin === 'OWN' && source.kind !== 'PLAN' && !!folder.materials?.some(m => m.id === source.id);
}
export function filterStudyCreations<T extends { title?: string; kind?: string }>(
  items: T[],
  query: string,
  kind: string,
): T[] {
  const text = query.trim().toLocaleLowerCase();
  return items.filter(
    item => (item.title ?? '').toLocaleLowerCase().includes(text) && (kind === 'ALL' || item.kind === kind),
  );
}
export async function startStudyConversation(
  create: () => Promise<unknown>,
  select: (id: string) => void,
): Promise<string> {
  const result = (await create()) as { result?: { conversation?: { id?: unknown } } } | undefined;
  const id = result?.result?.conversation?.id;
  if (typeof id !== 'string' || !id)
    throw new Error('No pudimos seleccionar el nuevo chat. Actualizá la carpeta antes de enviar.');
  select(id);
  return id;
}
export function studyInitialPreferences(
  memory: unknown,
  currentTopicIds: string[],
): { difficulty: string; questionCount: number; topicIds: string[]; lastTool: string; questionTypes?: string[]; correctionMode?: 'IMMEDIATE' | 'END' } {
  const raw =
    memory && typeof memory === 'object' && !Array.isArray(memory)
      ? (memory as { preferences?: unknown }).preferences
      : undefined;
  const p = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const difficulty =
    typeof p.difficulty === 'string' && ['EASY', 'MEDIUM', 'HARD', 'ADAPTIVE'].includes(p.difficulty) ? p.difficulty : 'MEDIUM';
  const questionCount =
    typeof p.questionCount === 'number' &&
    Number.isInteger(p.questionCount) &&
    p.questionCount >= 1 &&
    p.questionCount <= 30
      ? p.questionCount
      : 5;
  const lastTool =
    typeof p.lastTool === 'string' &&
    ['EXPLANATION', 'NOTE', 'OUTLINE', 'QUIZ', 'EXERCISE', 'MOCK_EXAM'].includes(p.lastTool)
      ? p.lastTool
      : 'NOTE';
  const topicIds =
    Array.isArray(p.topicIds) && p.topicIds.every(id => typeof id === 'string')
      ? [...new Set(p.topicIds as string[])].filter(id => currentTopicIds.includes(id))
      : [...currentTopicIds];
  const kinds = ['SINGLE', 'MULTIPLE', 'TRUE_FALSE', 'DEVELOPMENT_SHORT', 'DEVELOPMENT_LONG'];
  const questionTypes = Array.isArray(p.questionTypes) && p.questionTypes.length && p.questionTypes.every(kind => kinds.includes(kind as string))
    ? kinds.filter(kind => (p.questionTypes as string[]).includes(kind)) : undefined;
  const correctionMode = p.correctionMode === 'IMMEDIATE' || p.correctionMode === 'END' ? p.correctionMode : undefined;
  return { difficulty, questionCount, topicIds, lastTool, ...(questionTypes ? { questionTypes } : {}), ...(correctionMode ? { correctionMode } : {}) };
}

export function studyPracticeFeedback(value: unknown, questions: { id: string }[], feedback?: unknown): string {
  if (!value || typeof value !== 'object' || !('questions' in value) || !Array.isArray(value.questions))
    return 'La devolución objetiva todavía no está disponible.';
  return value.questions
    .map((row: unknown) => {
      if (!row || typeof row !== 'object') return '';
      const r = row as { id: string; score: number | null; explanation?: string };
      const index = questions.findIndex(q => q.id === r.id);
      return `Pregunta ${index + 1}: ${r.score === null ? (feedback && typeof feedback === 'object' && 'status' in feedback && feedback.status === 'COMPLETE' ? 'Devolución orientativa disponible' : 'Devolución orientativa pendiente') : r.score === 1 ? 'Correcta' : r.score === 0 ? 'Para repasar' : 'Respuesta parcialmente correcta'}${r.explanation ? '\n' + r.explanation : ''}`;
    })
    .join('\n\n');
}
export function studyPracticeHandout(practice: Pick<StudyPractice, 'title' | 'questions'>): string {
  return [
    practice.title ?? 'Práctica personal',
    ...practice.questions.map((question, index) =>
      [
        `${index + 1}. ${question.prompt}`,
        ...(question.options ?? []).map((option, i) => `   ${String.fromCharCode(65 + i)}. ${option.text}`),
      ].join('\n'),
    ),
  ].join('\n\n');
}
