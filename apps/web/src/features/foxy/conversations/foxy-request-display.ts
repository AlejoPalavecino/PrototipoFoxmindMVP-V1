import { foxyMaterialBrief, foxyMaterialFormat, teacherMaterialLabels } from '../../../../../../src/core/domain/foxy/foxy-material.ts';
import { foxyQuizBrief, foxyQuizFormat, foxyQuizQuestionCount } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';

/** The quiz and material tools prefix an instruction for Foxy; the teacher sees a label and their own words. */
export function foxyRequestDisplay(message: string): { label: string | null; text: string } {
  const material = foxyMaterialFormat(message);
  if (material) return { label: `Material · ${teacherMaterialLabels[material]}`, text: foxyMaterialBrief(message) };
  const count = foxyQuizQuestionCount(message);
  if (count === null) return { label: null, text: message };
  const format = { CHOICE: '', TRUE_FALSE: ' · Verdadero o falso', MIXED: ' · Mixto', MULTIPLE: ' · Selección múltiple', DEVELOPMENT: ' · Desarrollo con criterios' }[foxyQuizFormat(message)];
  return { label: `Quiz · ${count} ${count === 1 ? 'pregunta' : 'preguntas'}${format}`, text: foxyQuizBrief(message) };
}
