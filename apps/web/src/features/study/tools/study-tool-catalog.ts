import type { IconKey } from '../../../../../shared-ui/foxmind-assets.ts';
import type { FoxyTono, GrupoHerramientas, HerramientaItem } from '../../../../../shared-ui/rediseno/herramientas/index.ts';
import { esVentanaEstudio, studyVentanas, type StudyVentanaId } from './study-ventanas.ts';

/** Las herramientas de la carpeta: las siete que abren ventana y «Organizar mi repaso», que tiene su propia pantalla. */
export type StudyToolId = StudyVentanaId | 'PLAN';
type Ficha = { nombre: string; corto: string; icono: IconKey; tono: FoxyTono };
const plan: Ficha = { nombre: 'Organizar mi repaso', corto: 'Plan de repaso', icono: 'calendar', tono: 'lago' };
/** Cómo se nombra y se pinta cada herramienta y lo que prepara, en cualquier lugar donde aparezca. */
export const fichaEstudio = (kind: string): Ficha | undefined => (esVentanaEstudio(kind) ? studyVentanas[kind] : ['PLAN', 'REVIEW_PLAN'].includes(kind) ? plan : undefined);

const item = (value: StudyToolId, hint: string): HerramientaItem<StudyToolId> => {
  const { nombre, icono, tono } = fichaEstudio(value)!;
  return { value, label: nombre, hint, icon: icono, tono, dibujo: `e.${value}` };
};

/** Las mismas en la bienvenida y en el menú Herramientas; la imagen, sólo si el servidor la ofrece. */
export function studyToolGroups(imageGenerationAvailable?: boolean): GrupoHerramientas<StudyToolId>[] {
  return [
    { id: 'entender', label: 'Entender el tema', items: [item('EXPLANATION', 'Con un ejemplo, paso a paso o con una analogía'),
      item('NOTE', 'Lo esencial, para leer y editar a tu manera'), item('OUTLINE', 'Un esquema para explorar y ponerte a prueba'),
      ...(imageGenerationAvailable ? [item('IMAGE', 'Un dibujo para recordar una idea')] : [])] },
    { id: 'practicar', label: 'Practicar y prepararte', items: [item('QUIZ', 'Preguntas con el porqué de cada respuesta'), item('EXERCISE', 'Para resolver escribiendo tus pasos'),
      item('MOCK_EXAM', 'Un simulacro como en clase, sin nota'), item('PLAN', 'Las sesiones repartidas hasta tu evaluación')] },
  ];
}
