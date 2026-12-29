import type { IconKey } from '../../../../../shared-ui/index.ts';
import type { FoxyDibujoId } from './foxy-dibujos.tsx';
import { foxyVentanas, type FoxyTono, type FoxyVentanaId } from './foxy-ventanas.ts';

/** Una herramienta docente, como se ve en la bienvenida y en el menú Herramientas. */
export type FoxyToolId = FoxyVentanaId | 'DIAGRAM' | 'CHAT';
export type FoxyToolItem = { value: FoxyToolId; label: string; hint: string; icon: IconKey; tono: FoxyTono; dibujo: FoxyDibujoId };

/** What the server can draw today. */
export type FoxyVisualTools = { diagram: boolean; image: boolean };
/** The visual tool says only what it can do: schemes, pictures or both. */
export const nombreVisual = ({ diagram, image }: FoxyVisualTools) => diagram && !image ? 'Crear un esquema' : image && !diagram ? 'Crear una imagen' : 'Imágenes y esquemas';

const item = (id: FoxyVentanaId): FoxyToolItem => ({ value: id, label: foxyVentanas[id].nombre, hint: foxyVentanas[id].sub, icon: foxyVentanas[id].icono, tono: foxyVentanas[id].tono,
  dibujo: `h.${id}` });

/**
 * Las herramientas en dos grupos de cuatro. La octava es la visual, si el servidor la tiene; si no, preguntarle a Foxy.
 */
export function foxyToolGroups(visuals: FoxyVisualTools): { id: 'class' | 'evaluate'; label: string; items: FoxyToolItem[] }[] {
  const visual = visuals.diagram || visuals.image;
  return [
    { id: 'class', label: 'Preparar la clase', items: [item('PLAN'), item('MATERIALS'), item('NOTE'), item('ADAPT')] },
    { id: 'evaluate', label: visual ? 'Practicar, evaluar y mostrar' : 'Practicar y evaluar', items: [item('ACTIVITY'), item('QUIZ'), item('RUBRIC'), visual
      ? { value: 'DIAGRAM', label: nombreVisual(visuals), hint: visuals.diagram ? 'Un tema de un vistazo, para explorar y proyectar' : 'Una explicación que se pueda ver',
        icon: visuals.diagram ? 'route' : 'image', tono: 'brasa', dibujo: 'h.DIAGRAM' }
      : { value: 'CHAT', label: 'Preguntarle a Foxy', hint: 'Una duda, un ejemplo o una idea', icon: 'chat', tono: 'corteza', dibujo: 'h.CHAT' }] },
  ];
}
