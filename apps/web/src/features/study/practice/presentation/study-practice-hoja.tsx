import { HojaPreguntas, type EstadoPregunta, type TipoPregunta } from '../../tools/study-hoja-preguntas.tsx';
import type { StudyPractice } from '../../model/study-contracts.ts';
import { practiceStep, type PracticeStep } from './study-practice-results.ts';

type Pregunta = StudyPractice['questions'][number];
const estados: Readonly<Record<PracticeStep, EstadoPregunta>> = { correct: 'bien', partial: 'parcial', review: 'mal', answered: 'res', pending: '' };
const dichos: Readonly<Record<EstadoPregunta, string>> = { bien: 'correcta', parcial: 'parcialmente correcta', mal: 'para repasar', res: 'respondida', '': 'sin responder' };

export const tipoDePregunta = (pregunta: Pregunta): TipoPregunta =>
  (pregunta.type === 'DEVELOPMENT' ? (pregunta.length === 'LONG' ? 'DEVELOPMENT_LONG' : 'DEVELOPMENT_SHORT') : pregunta.type) as TipoPregunta;

/** Qué se marcó, por posición; en un desarrollo, los renglones que ya tienen algo. */
function marcas(pregunta: Pregunta, dada: unknown): number[] {
  if (Array.isArray(dada)) return (pregunta.options ?? []).flatMap((opcion, i) => (!dada.includes(opcion.id) ? []
    : [pregunta.type === 'TRUE_FALSE' ? (/^verdader/iu.test(opcion.text) ? 0 : 1) : Math.min(i, 2)]));
  const largo = typeof dada === 'string' ? dada.trim().length : 0;
  return largo > 240 ? [0, 1] : largo ? [0] : [];
}

export type HojaPractica = {
  practice: Pick<StudyPractice, 'questions'>; answers: Record<string, unknown>;
  /** Con la corrección después de cada una, las que ya se confirmaron. */ confirmadas?: ReadonlySet<string>; alMomento?: boolean;
};
export const estadoDePregunta = ({ practice, answers, confirmadas, alMomento = false }: HojaPractica, i: number): EstadoPregunta => {
  const pregunta = practice.questions[i]!;
  const paso = practiceStep(pregunta, answers, !!confirmadas?.has(pregunta.id), alMomento);
  // Elegida y todavía sin confirmar: en la hoja se ve como respondida.
  return estados[paso] || (marcas(pregunta, answers[pregunta.id]).length ? 'res' : '');
};

/** Cómo se nombra una pregunta: su número, cómo va y si se marcó con duda. */
export const etiquetaDePregunta = (unidad: string, i: number, estado: EstadoPregunta, duda: boolean) => `${unidad} ${i + 1}, ${dichos[estado]}${duda ? ', no estás seguro' : ''}`;

/** La hoja de la práctica con lo respondido: la misma en la tarjeta, al resolver y en el informe. */
export function HojaDePractica({ resultado, fila, ir, ...hoja }: HojaPractica & {
  /** En el informe, cómo salió cada una. */ resultado?: readonly EstadoPregunta[]; fila?: boolean;
  ir?: { actual: number; dudas: readonly string[]; unidad: string; onIr: (i: number) => void };
}) {
  const { questions } = hoja.practice, estadoDe = (i: number) => (resultado ? resultado[i]! : estadoDePregunta(hoja, i));
  return <HojaPreguntas cuantas={questions.length} tipoDe={i => tipoDePregunta(questions[i]!)} estadoDe={estadoDe} fila={fila}
    marcasDe={i => marcas(questions[i]!, hoja.answers[questions[i]!.id])}
    boton={ir && { actual: ir.actual, onIr: ir.onIr, duda: i => ir.dudas.includes(questions[i]!.id),
      etiqueta: i => etiquetaDePregunta(ir.unidad, i, estadoDe(i), ir.dudas.includes(questions[i]!.id)) }} />;
}
