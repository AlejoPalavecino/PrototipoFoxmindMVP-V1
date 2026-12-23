import { useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import type { IconKey } from '../../../../../shared-ui/foxmind-assets';
import { Boton, type GrupoHerramientas, type TonoIcono } from '../../../../../shared-ui/rediseno/index.ts';
import { availableStudyTools, studyToolGroups } from '../tools/study-tool-catalog.ts';

// La carpeta con el chat común (corte 11, parte 11g, odd/tasks/rediseno-estudio.md), tomada de design/foxmind-rediseno/js/estudio.js.

const iconos: Record<string, IconKey> = {
  EXPLANATION: 'lightbulb', QUIZ: 'pencil', MOCK_EXAM: 'list-checks', PLAN: 'calendar',
  NOTE: 'notebook-text', OUTLINE: 'route', EXERCISE: 'clipboard', IMAGE: 'image',
};
const tonos: Record<string, TonoIcono> = {
  EXPLANATION: 'sol', QUIZ: 'pino', MOCK_EXAM: 'corteza', PLAN: 'lago', NOTE: 'cielo', OUTLINE: 'sol', EXERCISE: 'brasa', IMAGE: 'pino',
};
export const iconoHerramientaEstudio = (kind: string): IconKey => iconos[kind] ?? 'file-text';

/** Las herramientas de la carpeta en los dos grupos de la maqueta; la imagen sólo si el servidor la ofrece. */
export function gruposEstudio(imageGenerationAvailable?: boolean): GrupoHerramientas[] {
  const tools = availableStudyTools(imageGenerationAvailable);
  return studyToolGroups.map(group => ({
    titulo: group.label,
    items: tools.filter(tool => tool.group === group.id).map(tool => ({ id: tool.kind, nombre: tool.title, ayuda: tool.hint, icono: iconoHerramientaEstudio(tool.kind), tono: tonos[tool.kind] })),
  }));
}

/** El contexto de Foxy: los temas elegidos o, sin elegir, toda la carpeta. */
export function textoTemas(elegidos: readonly { title: string }[]) {
  if (!elegidos.length) return 'Toda la carpeta';
  return elegidos.length === 1 ? elegidos[0]!.title : `${elegidos[0]!.title} y ${elegidos.length - 1} más`;
}

/** «Compartida» o «Sólo vos» al lado del título (ES-1): abre qué ve el docente cuando la carpeta está unida a un aula. */
export function EstadoCompartida({ compartida, onAbrir }: { compartida: boolean; onAbrir?: () => void }) {
  const contenido = <><FoxmindIcon name={compartida ? 'users' : 'lock'} /><span>{compartida ? 'Compartida' : 'Sólo vos'}</span></>;
  const clase = 'fmr-estudio-estado';
  return onAbrir
    ? <button type="button" className={clase} data-compartida={compartida || undefined} title="Quién ve tu avance en esta carpeta" aria-haspopup="dialog" onClick={onAbrir}>{contenido}</button>
    : <span className={clase} data-compartida={compartida || undefined} title="Esta carpeta no está unida a un aula: sólo la ves vos">{contenido}</span>;
}

/** «Temas 3/8»: cuántos temas ya practicaste; abre los temas de la carpeta. */
export function BotonTemas({ practicados, total, deshabilitado, onAbrir }: { practicados: number; total: number; deshabilitado?: boolean; onAbrir: (boton: HTMLButtonElement) => void }) {
  return <Boton tamano="ch" aria-haspopup="dialog" disabled={deshabilitado} aria-label={`Temas: ${practicados} de ${total} practicados`}
    onClick={event => onAbrir(event.currentTarget)}>
    <FoxmindIcon name="list-checks" /><span>Temas</span>{total > 0 && <b className="fmr-estudio-av" aria-hidden="true">{`${practicados}/${total}`}</b>}
  </Boton>;
}

/** D2: la sugerencia de Foxy al abrir la carpeta: el tema, si cuesta o conviene repasarlo, y qué hacer al aceptarla. */
export type StudyWelcomeSuggestion = { topicTitle: string; state: 'STRUGGLING' | 'TO_REVIEW'; onAccept: () => void };

/** D2: la sugerencia de Foxy al abrir la carpeta (`.cp-sigue`). Se puede ignorar y nunca muestra una nota. */
export function SugerenciaEstudio({ sugerencia, deshabilitado }: { sugerencia: StudyWelcomeSuggestion; deshabilitado: boolean }) {
  const [descartada, setDescartada] = useState(false);
  if (descartada) return null;
  const cuesta = sugerencia.state === 'STRUGGLING';
  return <section className="fmr-estudio-sigue" aria-label="Sugerencia de Foxy">
    <div>
      <p className="fmr-estudio-sigue-r">{cuesta ? 'La última vez te costó' : 'Te conviene seguir por'}</p>
      <h2>{sugerencia.topicTitle}</h2>
      <p>{cuesta ? 'Lo vemos con otra explicación y después lo practicás. ¿Arrancamos por ahí?' : 'Hace un tiempo que no lo repasás. ¿Lo comprobamos con unas preguntas?'}</p>
    </div>
    <div className="fmr-estudio-sigue-a">
      <Boton variante="primario" disabled={deshabilitado} onClick={sugerencia.onAccept}>
        {cuesta ? 'Ver este tema' : 'Comprobar este tema'}<FoxmindIcon name="arrow-right" />
      </Boton>
      <Boton variante="plano" onClick={() => setDescartada(true)}>Ahora no</Boton>
    </div>
  </section>;
}
