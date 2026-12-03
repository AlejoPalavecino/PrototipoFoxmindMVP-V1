import type { FoxyDiagram } from './visual.ts';
import { diagramTypeOf } from './diagram-catalog.ts';

/**
 * F4 (D1): «Ponete a prueba». Se ocultan algunos casilleros del esquema y el estudiante
 * los completa eligiendo de un banco. La elección es determinista para un mismo esquema y
 * ronda: no depende del azar ni del reloj, así una ronda se puede repetir igual.
 */
export type PracticeSlot = { answer: string; node?: number; row?: number; column?: number };
export type DiagramPractice = { slots: PracticeSlot[]; bank: string[] };
export type PracticeResult = { correct: boolean[]; score: number; complete: boolean };

function hash(value: string): number {
  let result = 0x811c9dc5;
  for (const char of value) result = Math.imul(result ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  return result;
}
const normal = (value: string) => value.normalize('NFC').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('es');
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Cuántos casilleros oculta una ronda: cerca de un tercio de los nodos, entre 1 y 4. */
export function practiceSize(diagram: FoxyDiagram): number {
  if (diagramTypeOf(diagram) === 'COMPARISON') {
    const cells = (diagram.criteria ?? []).length * diagram.nodes.length;
    return cells ? clamp(Math.ceil(cells / 4), 1, 6) : 0;
  }
  return clamp(Math.round(diagram.nodes.length / 3), 1, 4);
}

export function diagramPractice(diagram: FoxyDiagram, round = 0): DiagramPractice {
  const seed = `${round}:${diagram.title}`;
  const candidates: PracticeSlot[] = diagramTypeOf(diagram) === 'COMPARISON'
    ? (diagram.criteria ?? []).flatMap((criterion, row) => criterion.values.map((answer, column) => ({ answer, row, column })))
    : diagram.nodes.map((node, index) => ({ answer: node.label, node: index }));
  const key = (slot: PracticeSlot) => `${seed}:${slot.node ?? ''}:${slot.row ?? ''}:${slot.column ?? ''}:${slot.answer}`;
  const order = (slot: PracticeSlot) => slot.node ?? (slot.row! * 100 + slot.column!);
  const slots = [...candidates].sort((a, b) => hash(key(a)) - hash(key(b)) || order(a) - order(b))
    .slice(0, practiceSize(diagram)).sort((a, b) => order(a) - order(b));
  const bank = [...new Map(slots.map(slot => [normal(slot.answer), slot.answer])).values()]
    .sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
  return { slots, bank };
}

/** Compara por texto: dos casilleros con la misma respuesta aceptan cualquiera de las dos copias. */
export function checkPractice(practice: DiagramPractice, picks: readonly (string | undefined)[]): PracticeResult {
  const correct = practice.slots.map((slot, index) => picks[index] !== undefined && normal(picks[index]!) === normal(slot.answer));
  return { correct, score: correct.filter(Boolean).length, complete: practice.slots.every((_, index) => Boolean(picks[index])) };
}
