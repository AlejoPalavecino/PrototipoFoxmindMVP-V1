import type { IconKey } from '../../../../../shared-ui/index.ts';
import type { TonoIcono } from '../../../../../shared-ui/rediseno/index.ts';
import type { ToolMode } from './foxy-tool-options.ts';

/** A teacher tool as shown in the welcome and the Herramientas menu. Quiz opens the activity form in quiz mode. */
export type FoxyToolId = ToolMode | 'QUIZ';
export type FoxyToolItem = { value: FoxyToolId; label: string; hint: string; icon: IconKey; tono: TonoIcono };

/** What the server can draw today. */
export type FoxyVisualTools = { diagram: boolean; image: boolean };
/** The visual tool says only what it can do: schemes, pictures or both. */
export const nombreVisual = ({ diagram, image }: FoxyVisualTools) => diagram && !image ? 'Crear un esquema' : image && !diagram ? 'Crear una imagen' : 'Imágenes y esquemas';

/** Tools grouped by intent: what goes to the classroom, and what helps explain. Esquemas need the visual capability. */
export function foxyToolGroups(visuals: FoxyVisualTools): { id: 'class' | 'explain'; label: string; items: FoxyToolItem[] }[] {
  return [
    { id: 'class', label: 'Para tu clase', items: [
      { value: 'PLAN', label: 'Planificar una clase', hint: 'Inicio, desarrollo y cierre.', icon: 'calendar', tono: 'lago' },
      { value: 'ACTIVITY', label: 'Crear una actividad', hint: 'Consignas para trabajar en el aula.', icon: 'pencil', tono: 'brasa' },
      { value: 'QUIZ', label: 'Crear un quiz', hint: 'Preguntas con distractores y devolución.', icon: 'list-checks', tono: 'pino' },
      { value: 'RUBRIC', label: 'Pensar una rúbrica', hint: 'Criterios para acompañar.', icon: 'scale', tono: 'corteza' },
    ] },
    { id: 'explain', label: 'Para explicar', items: [
      { value: 'NOTE', label: 'Preparar un apunte', hint: 'Ideas claras para tu grupo.', icon: 'notebook-text', tono: 'cielo' },
      ...(visuals.diagram || visuals.image ? [{ value: 'DIAGRAM' as const, label: nombreVisual(visuals),
        hint: visuals.diagram ? 'Un tema de un vistazo, para explorar y proyectar.' : 'Una explicación que se pueda ver.',
        icon: visuals.diagram ? 'route' as const : 'image' as const, tono: 'sol' as const }] : []),
    ] },
  ];
}
