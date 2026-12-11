import { AccionesMensaje, Boton, FuentesChat, type FuenteChat } from '../../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import type { StudySource, StudyTurn } from '../../model/study-contracts.ts';
import type { StudyRun } from '../../model/study-commands.ts';

type Ref = NonNullable<StudyTurn['sourceRefs']>[number];
/** Los nombres que el hilo puede mostrar: los materiales de la carpeta y los adjuntos de la conversación. */
export type NombresFuentes = { sources: Pick<StudySource, 'id' | 'version' | 'title'>[]; attachments: { id: string; name: string }[] };

/**
 * 11m: «Se apoyó en» necesita el pasaje de cada fuente (11k). Una respuesta anterior a 11k, sin pasajes,
 * sigue con «Fuentes consultadas»: por eso devuelve null si falta alguno.
 */
export function citasTurno(refs: readonly Ref[], nombres: NombresFuentes): FuenteChat[] | null {
  if (!refs.length || refs.some(ref => !ref.quote)) return null;
  return refs.map(ref => ({
    id: `${ref.id}:${ref.version}`,
    nombre: nombres.sources.find(item => item.id === ref.id && item.version === ref.version)?.title
      ?? nombres.attachments.find(item => item.id === ref.id)?.name ?? 'Fuente no disponible',
    ...(ref.locator ? { donde: ref.locator } : {}),
    extracto: ref.quote!,
  }));
}

/** Como en la API (11l): una respuesta de texto de Foxy o una explicación se guardan como apunte; una práctica, un plan u otra creación, no. */
export const turnoGuardable = (turn: StudyTurn, explicacion = false) => turn.role !== 'user' && Boolean(turn.id) && !turn.practiceId && !turn.examId
  && (turn.creationId ? explicacion : !turn.generation && Boolean((turn.content ?? turn.text ?? '').trim()));

/** «Guardar como apunte» de la conversación abierta: envía `SAVE_TURN_AS_NOTE` y avisa cómo salió. */
export const guardarApunte = (run: StudyRun, conversationId: string, avisar: (texto: string) => void) => (turnId: string) =>
  void run('SAVE_TURN_AS_NOTE', { conversationId, turnId })
    .then(() => avisar('Guardamos la respuesta como apunte.'), () => avisar('No pudimos guardar el apunte. Probá de nuevo.'));

/** Debajo de una respuesta de Foxy: sus fuentes y «Guardar como apunte» (`SAVE_TURN_AS_NOTE`). */
export function AccionesTurno({ turn, explicacion = false, nombres, onSources, onGuardar, deshabilitado }: {
  turn: StudyTurn;
  /** El turno trae una explicación (`EXPLANATION`). */
  explicacion?: boolean;
  nombres?: NombresFuentes;
  onSources: (refs: Ref[]) => void;
  /** Sin él (carpeta archivada o ajena) no se ofrece guardar. */
  onGuardar?: (turnId: string) => void;
  deshabilitado: boolean;
}) {
  const refs = turn.role !== 'user' ? turn.sourceRefs ?? [] : [];
  const citas = nombres ? citasTurno(refs, nombres) : null;
  const guardar = onGuardar && turnoGuardable(turn, explicacion);
  if (!refs.length && !guardar) return null;
  return <div className="fmr-estudio-acciones">
    {citas ? <FuentesChat fuentes={citas} /> : refs.length ? <div className="fmr-fuentes">
      <button type="button" className="fmr-cita" aria-haspopup="dialog" onClick={() => onSources(refs)}>{`Fuentes consultadas · ${refs.length}`}</button>
    </div> : null}
    {guardar ? <AccionesMensaje>
      {turn.noteId ? <span className="fmr-estudio-guardado"><FoxmindIcon name="check" />Guardado como apunte</span>
        : <Boton tamano="ch" variante="plano" disabled={deshabilitado} onClick={() => onGuardar(turn.id!)}>
          <FoxmindIcon name="notebook-pen" />Guardar como apunte</Boton>}
    </AccionesMensaje> : null}
  </div>;
}
