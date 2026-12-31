import { readableLine } from '../../../../../../../src/core/domain/documents/resource-markdown.ts';
import { practiceAttemptFamily } from '../../../../../../../src/core/domain/study/practice-attempts.ts';
import type { StudyPractice } from '../../model/study-contracts.ts';

const nombres: Record<string, { tipo: string; /** «de la práctica», «del simulacro». */ de: string; unidad: string; unidades: string; ninguna: string; todas: string; una: string }> = {
  QUIZ: { tipo: 'Práctica', de: 'de la práctica', unidad: 'pregunta', unidades: 'preguntas', ninguna: 'ninguna', todas: 'todas', una: 'una' },
  MOCK_EXAM: { tipo: 'Simulacro', de: 'del simulacro', unidad: 'pregunta', unidades: 'preguntas', ninguna: 'ninguna', todas: 'todas', una: 'una' },
  EXERCISE: { tipo: 'Ejercicios', de: 'de los ejercicios', unidad: 'ejercicio', unidades: 'ejercicios', ninguna: 'ninguno', todas: 'todos', una: 'uno' },
};
export const nombrePractica = (kind?: string) => nombres[kind ?? ''] ?? nombres.QUIZ!;
export const conMayuscula = (texto: string) => texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);

/** El intento más reciente de la familia: la tarjeta del chat sigue al estudiante entre intentos. */
export function ultimoIntento(practice: StudyPractice, practices: readonly StudyPractice[]) {
  return practiceAttemptFamily(practice, [...practices]).at(-1) ?? practice;
}

/** Lo que respondió, con el texto de las opciones y no sus identificadores. */
export function respuestaTexto(practice: StudyPractice, id: string, respuestas: StudyPractice['answers'] = practice.answers) {
  const valor = respuestas?.[id];
  if (Array.isArray(valor) && valor.length)
    return practice.questions.find(question => question.id === id)?.options?.filter(option => valor.includes(option.id)).map(option => readableLine(option.text)).join(', ') ?? '';
  return typeof valor === 'string' && valor.trim() ? valor : 'Todavía sin responder';
}
