import { parseFoxyActivityPayload, type FoxyActivityDraftInput, type FoxyActivityDraftReceipt, type FoxyActivityPayload } from '../../../../../../src/core/domain/foxy/foxy-activity-draft.ts';

/**
 * F3 (D3): el mismo borrador de actividad en varias aulas. Cada aula usa el traspaso de siempre (`POST /resources/:id/activity-draft`),
 * con su unidad, sus temas y su revisión. Siempre crea borradores privados; asignarlos sigue siendo una acción en Actividades.
 */
export type ActivityContent = Omit<FoxyActivityPayload, 'unitId' | 'topicIds'>;
export type ActivityRoomState = 'PENDING' | 'CREATING' | 'CREATED' | 'UNCERTAIN' | 'FAILED';
export type ActivityRoom = { classroomId: string; classroomName: string; classroomRevision: string;
  unitId: string; unitName: string; topicIds: string[]; topicNames: string[];
  requestId: string; state: ActivityRoomState; activityId: string | null; error: string | null };
export type ActivityDraftPort = (id: string, input: FoxyActivityDraftInput, signal: AbortSignal) => Promise<FoxyActivityDraftReceipt>;

const known = ['INVALID_INPUT', 'CONFLICT', 'FORBIDDEN', 'NOT_FOUND'];

/** Valida el contenido con cada destino antes de crear nada: si un aula no sirve, no se crea ninguna. */
export function activityRoomInputs(rooms: readonly ActivityRoom[], content: ActivityContent, source: { id: string; revision: string }) {
  if (!rooms.length || new Set(rooms.map(room => room.classroomId.toLowerCase())).size !== rooms.length) throw new Error('INVALID_INPUT');
  return rooms.map(room => ({ room, input: { requestId: room.requestId, resourceRevision: source.revision, classroomId: room.classroomId,
    classroomRevision: room.classroomRevision, payload: parseFoxyActivityPayload({ ...content, unitId: room.unitId, topicIds: room.topicIds }) } }));
}

export async function createActivityDrafts(rooms: readonly ActivityRoom[], content: ActivityContent, source: { id: string; revision: string },
  prepare: ActivityDraftPort, signal: AbortSignal, onRoom: (room: ActivityRoom) => void): Promise<ActivityRoom[]> {
  const result: ActivityRoom[] = [];
  for (const { room, input } of activityRoomInputs(rooms, content, source)) {
    if (room.state === 'CREATED' || room.state === 'FAILED') { result.push(room); continue; }
    onRoom({ ...room, state: 'CREATING', error: null });
    let next: ActivityRoom;
    try {
      const receipt = await prepare(source.id, input, signal);
      if (receipt.classroomId.toLowerCase() !== room.classroomId.toLowerCase()) throw new Error('INVALID_RESPONSE');
      next = { ...room, state: 'CREATED', activityId: receipt.activityId, error: null };
    } catch (error) {
      if (signal.aborted) throw error;
      const code = (error as { code?: string } | null)?.code ?? '';
      // Sin respuesta conocida se reintenta el mismo pedido; el servidor devuelve el borrador ya creado en vez de duplicarlo.
      next = known.includes(code) ? { ...room, state: 'FAILED', error: 'El aula cambió o ya no está disponible. Volvé a elegir su unidad y sus temas.' }
        : { ...room, state: 'UNCERTAIN', error: 'No pudimos confirmar esta aula. Reintentá: no se va a duplicar.' };
    }
    onRoom(next); result.push(next);
  }
  return result;
}

export const activityRoomLabels: Readonly<Record<ActivityRoomState, string>> = {
  PENDING: 'Por crear', CREATING: 'Creando…', CREATED: 'Borrador creado', UNCERTAIN: 'Sin confirmar', FAILED: 'No se pudo crear',
};
