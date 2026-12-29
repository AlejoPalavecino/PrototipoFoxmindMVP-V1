import type { StudyPractice } from '../../model/study-contracts.ts';
import type { PracticeReport } from './study-practice-report.ts';

export function formatModelFeedback(markdown: string): string {
  // Older model output can contain a serialized break or a stray marker on a feedback label.
  // Match structural breaks and labels outside code so examples can keep their literal notation.
  return markdown.split(/(`+[^`]*`+)/u).map((part, index) => index % 2 ? part : part
    .replace(/(?<!\\)(?:(?:\\r)?\\n){2,}[ \t]*/gu, '\n\n')
    .replace(/(?<!\\)(?:\\r)?\\n[ \t]*(?=\**(?:aciertos?|mejoras?(?: prioritarias?)?|próximo paso):)/giu, '\n\n')
    .replace(/(?<!\\)(?:\\r)?\\n[ \t]*(?=#{1,6} |[-+*] |\d+[.)] )/gu, '\n')
    .replace(/^([ \t]*(?:aciertos?|mejoras?(?: prioritarias?)?|próximo paso):)\*(?=[ \t]|$)/gimu, '$1')
  ).join('');
}

/** La devolución en un solo texto de las prácticas anteriores a las evaluaciones por pregunta (F1); con ellas, cada pregunta trae la suya. */
export function textoDeDevolucion(practice: StudyPractice, informe: PracticeReport): string {
  if (informe.items.some(item => item.evaluation)) return '';
  const { feedback } = practice, texto = typeof feedback === 'string' ? feedback : feedback && typeof feedback === 'object' && 'markdown' in feedback ? feedback.markdown : '';
  return typeof texto === 'string' ? formatModelFeedback(texto) : '';
}
