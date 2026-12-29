import type { DeadlineResolution, GradingMode } from '../../../../../../../src/core/contracts/activities.ts';
import type { FoxyActivityDraftInput, FoxyActivityDraftReceipt, FoxyActivityPayload } from '../../../../../../../src/core/domain/foxy/foxy-activity-draft.ts';

/** El contenido de la actividad, igual para todas las aulas; la unidad y los temas son de cada una. */
export type ActivityContent = Omit<FoxyActivityPayload, 'unitId' | 'topicIds'>;

/**
 * «Llevar al aula» como actividad: por aula se crea el borrador, se elige cómo se corrige, se pone la fecha y se publica.
 * Son pedidos separados: si uno falla, esa aula queda como borrador y el reintento sigue desde ahí, sin duplicarla.
 */
export type AulaDestino = { id: string; nombre: string; revision: string; unitId: string; topicIds: string[]; fecha: string };
export type EstadoEnvio = 'ESPERA' | 'ENVIANDO' | 'LISTA' | 'BORRADOR' | 'FALLO';
export type FilaEnvio = { aula: AulaDestino; requestId: string; estado: EstadoEnvio; activityId: string | null; error: string | null };
export type OpcionesEnvio = { contenido: ActivityContent; modo: GradingMode | null; publicar: boolean; recurso: { id: string; revision: string } };
type Revision = { revision: string };
export type PuertosEnvio = {
  crear(resourceId: string, input: FoxyActivityDraftInput, signal: AbortSignal): Promise<FoxyActivityDraftReceipt>;
  /** La revisión actual del aula y si esa actividad ya está publicada, para reintentar sin repetir. */
  estado(aulaId: string, activityId: string, signal: AbortSignal): Promise<Revision & { publicada: boolean }>;
  corregir(aulaId: string, revision: string, activityId: string, modo: GradingMode, signal: AbortSignal): Promise<Revision>;
  resolverFecha(aulaId: string, local: string, signal: AbortSignal): Promise<DeadlineResolution>;
  fechar(aulaId: string, revision: string, activityId: string, fecha: { local: string; offsetMinutes?: number }, signal: AbortSignal): Promise<Revision>;
  publicar(aulaId: string, revision: string, activityId: string, signal: AbortSignal): Promise<Revision>;
};

export const filasEnvio = (aulas: readonly AulaDestino[], uuid: () => string = () => crypto.randomUUID()): FilaEnvio[] =>
  aulas.map(aula => ({ aula, requestId: uuid(), estado: 'ESPERA', activityId: null, error: null }));

const cambiaron = ['CONFLICT', 'NOT_FOUND', 'FORBIDDEN', 'INVALID_INPUT'];
const codigo = (error: unknown) => (error as { code?: string } | null)?.code ?? '';

async function completar(fila: FilaEnvio & { activityId: string }, revisionCreada: string | null, { modo, publicar }: OpcionesEnvio, puertos: PuertosEnvio, signal: AbortSignal) {
  const { aula, activityId } = fila;
  let revision = revisionCreada;
  if (!revision) {
    const actual = await puertos.estado(aula.id, activityId, signal);
    if (actual.publicada) return;
    revision = actual.revision;
  }
  if (modo) revision = (await puertos.corregir(aula.id, revision, activityId, modo, signal)).revision;
  if (aula.fecha) {
    const local = `${aula.fecha}T23:59`, resuelta = await puertos.resolverFecha(aula.id, local, signal), ultima = resuelta.choices.at(-1);
    revision = (await puertos.fechar(aula.id, revision, activityId, { local, ...(resuelta.reason === 'AMBIGUOUS' && ultima ? { offsetMinutes: ultima.offsetMinutes } : {}) }, signal)).revision;
  }
  if (publicar) await puertos.publicar(aula.id, revision, activityId, signal);
}

/** Envía las aulas que faltan, de a una: comparten la creación y así un error se atribuye a su aula. */
export async function enviarActividad(filas: readonly FilaEnvio[], opciones: OpcionesEnvio, puertos: PuertosEnvio, signal: AbortSignal,
  alCambiar: (fila: FilaEnvio) => void, uuid: () => string = () => crypto.randomUUID()): Promise<FilaEnvio[]> {
  const listas: FilaEnvio[] = [];
  for (const original of filas) {
    let fila = original;
    const poner = (cambio: Partial<FilaEnvio>) => { fila = { ...fila, ...cambio }; alCambiar(fila); };
    if (fila.estado === 'LISTA') { listas.push(fila); continue; }
    poner({ estado: 'ENVIANDO', error: null });
    try {
      let revision: string | null = null;
      if (!fila.activityId) {
        const { aula } = fila, recibo = await puertos.crear(opciones.recurso.id, { requestId: fila.requestId, resourceRevision: opciones.recurso.revision,
          classroomId: aula.id, classroomRevision: aula.revision, payload: { ...opciones.contenido, unitId: aula.unitId, topicIds: aula.topicIds } }, signal);
        revision = recibo.revision;
        poner({ activityId: recibo.activityId });
      }
      await completar(fila as FilaEnvio & { activityId: string }, revision, opciones, puertos, signal);
      poner({ estado: 'LISTA' });
    } catch (error) {
      if (signal.aborted) throw error;
      if (fila.activityId) poner({ estado: 'BORRADOR', error: 'Quedó como borrador en Actividades. Reintentá para terminar de asignarla.' });
      // Sin respuesta conocida se repite el mismo pedido: el servidor devuelve el borrador que ya creó.
      else if (cambiaron.includes(codigo(error))) poner({ estado: 'FALLO', requestId: uuid(), error: 'El aula cambió mientras la preparabas. Reintentá.' });
      else poner({ estado: 'FALLO', error: 'No pudimos llegar a esta aula. Reintentá: no se va a duplicar.' });
    }
    listas.push(fila);
  }
  return listas;
}
