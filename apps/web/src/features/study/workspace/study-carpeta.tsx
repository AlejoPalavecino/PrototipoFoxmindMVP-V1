import { useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Boton } from '../../../../../shared-ui/rediseno/index.ts';

// La carpeta con el chat común: la cabecera, tomada de design/foxmind-rediseno/js/estudio.js, y la sugerencia, de design/estudio-herramientas.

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

/** D2: la sugerencia de Foxy al abrir la carpeta: el tema, si cuesta o conviene repasarlo, y qué hacer al aceptarla. */
export type StudyWelcomeSuggestion = { topicTitle: string; state: 'STRUGGLING' | 'TO_REVIEW'; onAccept: () => void };

/** D2: la sugerencia de Foxy al abrir la carpeta (`.sugiere`). Se puede ignorar y nunca muestra una nota. */
export function SugerenciaEstudio({ sugerencia, deshabilitado }: { sugerencia: StudyWelcomeSuggestion; deshabilitado: boolean }) {
  const [descartada, setDescartada] = useState(false);
  if (descartada) return null;
  const cuesta = sugerencia.state === 'STRUGGLING';
  return <section className="fmr-es-sugiere" aria-label="Sugerencia de Foxy">
    <div>
      <h3>{sugerencia.topicTitle}</h3>
      <p>{cuesta ? 'La última vez te costó. ¿Lo vemos de nuevo, despacio?' : 'Hace un tiempo que no lo practicás. ¿Lo comprobamos con unas preguntas?'}</p>
    </div>
    <div>
      <Boton variante="primario" disabled={deshabilitado} onClick={sugerencia.onAccept}>{cuesta ? 'Ver este tema' : 'Comprobar este tema'}</Boton>
      <Boton onClick={() => setDescartada(true)}>Ahora no</Boton>
    </div>
  </section>;
}
