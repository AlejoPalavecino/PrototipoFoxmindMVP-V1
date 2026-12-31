import { AccionesMensaje, AccionesRespuesta, Boton, FuentesChat, siHaySaldo, type FuenteChat } from '../../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import type { StudySource, StudyTurn } from '../../model/study-contracts.ts';
import type { StudyRun } from '../../model/study-commands.ts';
import { studyGenerationRetryData, type StudyGenerationInput, type StudyGenerationRequest } from '../../model/study-generation.ts';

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

/** Los dos envíos que «Otra versión» puede repetir. */
export type PedirOtraVersion = { preguntar: (texto: string) => void; generar: (data: StudyGenerationInput) => void };

/** Con el saldo agotado, «Otra versión» muestra cuándo se renueva y no envía nada. */
export const repetirConSaldo = (saldo: Parameters<typeof siHaySaldo>[0], preguntar: (texto: string) => unknown, generar: (data: StudyGenerationInput) => unknown): PedirOtraVersion => ({
  preguntar: texto => siHaySaldo(saldo, () => void preguntar(texto)),
  generar: data => siHaySaldo(saldo, () => void generar(data)),
});

/**
 * «Otra versión» de una respuesta: la misma pregunta con los temas elegidos ahora, o el mismo pedido de herramienta con sus
 * opciones, temas y fuentes. Es un envío nuevo, así que usa saldo. Sin la pregunta original no hay qué repetir.
 */
export function otraVersion(turn: StudyTurn, messages: readonly StudyTurn[], requests: readonly StudyGenerationRequest[],
  pedir: PedirOtraVersion): (() => void) | undefined {
  if (turn.role === 'user' || turn.practiceId || turn.examId) return undefined;
  if (turn.creationId) {
    const pedido = requests.find(item => item.requestId === turn.generationRequestId);
    return pedido && (() => pedir.generar(studyGenerationRetryData(pedido)));
  }
  const pregunta = messages.slice(0, messages.indexOf(turn)).findLast(item => item.role === 'user');
  const texto = pregunta?.generation ? '' : (pregunta?.content ?? pregunta?.text ?? '').trim();
  return texto ? () => pedir.preguntar(texto) : undefined;
}

/** Debajo de una respuesta de Foxy: sus fuentes, «Copiar», «Otra versión» y «Guardar como apunte» (`SAVE_TURN_AS_NOTE`). */
export function AccionesTurno({ turn, explicacion = false, texto = '', esquema = false, nombres, onSources, onGuardar, onOtra, deshabilitado }: {
  turn: StudyTurn;
  /** El turno trae una explicación (`EXPLANATION`). */
  explicacion?: boolean;
  /** Lo que se lee en el hilo, para «Copiar». Sin texto (una práctica, un esquema) no hay acciones de respuesta. */
  texto?: string;
  /** El turno trae un esquema a la vista: no se copia, pero se puede escuchar como lista. */
  esquema?: boolean;
  nombres?: NombresFuentes;
  onSources: (refs: Ref[]) => void;
  /** Sin él (carpeta archivada o ajena) no se ofrece guardar. */
  onGuardar?: (turnId: string) => void;
  onOtra?: () => void;
  deshabilitado: boolean;
}) {
  const refs = turn.role !== 'user' ? turn.sourceRefs ?? [] : [];
  const citas = nombres ? citasTurno(refs, nombres) : null;
  const guardar = onGuardar && turnoGuardable(turn, explicacion);
  if (!refs.length && !guardar && !texto && !esquema) return null;
  const apunte = !guardar ? null : turn.noteId ? <span className="fmr-estudio-guardado"><FoxmindIcon name="check" />Guardado como apunte</span>
    : <Boton tamano="ch" variante="plano" disabled={deshabilitado} onClick={() => onGuardar(turn.id!)}>
      <FoxmindIcon name="notebook-pen" />Guardar como apunte</Boton>;
  return <div className="fmr-estudio-acciones">
    {citas ? <FuentesChat fuentes={citas} /> : refs.length ? <div className="fmr-fuentes">
      <button type="button" className="fmr-cita" aria-haspopup="dialog" onClick={() => onSources(refs)}>{`Fuentes consultadas (${refs.length})`}</button>
    </div> : null}
    {texto ? <AccionesRespuesta texto={texto} onOtra={onOtra} otraDeshabilitada={deshabilitado}>{apunte}</AccionesRespuesta>
      : (apunte || esquema) && <AccionesMensaje escuchar={esquema}>{apunte}</AccionesMensaje>}
  </div>;
}
