import { foxyMaterialBrief, foxyMaterialFormat, teacherMaterialLabels } from '../../../../../../src/core/domain/foxy/foxy-material.ts';
import { foxyQuizBrief, foxyQuizFormat, foxyQuizQuestionCount } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import { herramientaDePedido, foxyVentanas, partesPedido, resumenVentana, valoresIniciales, type FoxyVentanaId } from '../tools/foxy-ventanas.ts';
import { foxyToolBrief, foxyToolLabel, sinDetalles } from '../../../../../../src/core/domain/foxy/foxy-tool-lines.ts';

/** Las herramientas anteponen una línea para Foxy (quiz, material, plan y rúbrica); el docente ve una etiqueta y sus palabras. */
export function foxyRequestDisplay(message: string): { label: string | null; text: string } {
  const material = foxyMaterialFormat(message);
  if (material) return { label: `Material · ${teacherMaterialLabels[material]}`, text: sinDetalles(foxyMaterialBrief(message)).trim() };
  const tool = foxyToolLabel(message);
  if (tool) return { label: tool, text: foxyToolBrief(message) };
  const count = foxyQuizQuestionCount(message);
  if (count === null) return { label: null, text: message };
  const format = { CHOICE: '', TRUE_FALSE: ' · Verdadero o falso', MIXED: ' · Mixto', MULTIPLE: ' · Selección múltiple', DEVELOPMENT: ' · Desarrollo con criterios',
    ALL_FORMATS: ' · Mixto, cuatro formatos' }[foxyQuizFormat(message)];
  return { label: `Quiz · ${count} ${count === 1 ? 'pregunta' : 'preguntas'}${format}`, text: sinDetalles(foxyQuizBrief(message)).trim() };
}

/** Un pedido hecho con una herramienta: cuál es, sobre qué temas y lo elegido, para mostrarlo en un renglón. `null` si se escribió a mano. */
export function foxyPedido(message: string): { id: FoxyVentanaId; nombre: string; titulo: string; resumen: string; nota: string } | null {
  const id = herramientaDePedido(message);
  if (!id) return null;
  const { temas, nota } = partesPedido(message);
  return { id, nombre: foxyVentanas[id].nombre, titulo: temas, resumen: resumenVentana(id, valoresIniciales(id, message, [], false)), nota };
}
