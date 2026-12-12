import type { StoredStudyCreation, StoredStudyTurn } from '../../domain/state.ts';

/** ES-10 (11l): de qué respuesta sale el apunte y con qué título. */
export type TurnNote = Pick<StoredStudyCreation, 'title' | 'markdown' | 'sourceRefs'>;

const titleMax = 80;

/** El título del apunte: la primera línea con texto, sin marcas de Markdown, cortada en una palabra. */
export function noteTitle(markdown: string): string {
  const line = markdown.split('\n').map(item => item.replace(/^\s*(?:#{1,6}\s+|[-*+>]\s+|\d+[.)]\s+)*/u, '').replace(/[*_`]/gu, '').trim())
    .find(item => /\p{L}/u.test(item));
  if (!line) return 'Apunte del chat';
  if ([...line].length <= titleMax) return line;
  const cut = [...line].slice(0, titleMax - 1).join('');
  return `${cut.slice(0, cut.lastIndexOf(' ') > 40 ? cut.lastIndexOf(' ') : cut.length).trimEnd()}…`;
}

/**
 * Sólo una respuesta de Foxy con texto (el chat) o una explicación se guarda como apunte; las prácticas, los planes,
 * los esquemas y las imágenes ya son creaciones propias. El apunte conserva las fuentes, con su página y su pasaje (11k).
 */
export function noteFromTurn(turn: StoredStudyTurn, creations: readonly StoredStudyCreation[]): TurnNote | undefined {
  if (turn.role !== 'assistant' || turn.practiceId || turn.examId) return undefined;
  if (turn.creationId) {
    const explanation = creations.find(item => item.id === turn.creationId && item.kind === 'EXPLANATION');
    return explanation?.markdown.trim() ? { title: explanation.title, markdown: explanation.markdown, sourceRefs: explanation.sourceRefs } : undefined;
  }
  const text = turn.text?.trim();
  return text ? { title: noteTitle(text), markdown: text, sourceRefs: turn.sourceRefs ?? [] } : undefined;
}
