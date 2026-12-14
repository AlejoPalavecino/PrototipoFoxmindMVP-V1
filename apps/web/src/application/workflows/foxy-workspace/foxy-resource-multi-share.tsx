import type { ComponentProps } from 'react';
import { FoxyMultiSharePanel } from '../../../features/foxy/index.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

/** F3 (D3): aulas activas del docente donde hay una versión compartida de la creación, sin repetir. */
export function sharedClassroomIds(classrooms: readonly { id: string; role?: string; archived?: boolean }[], ids: readonly (string | null | undefined)[]) {
  const wanted = new Set(ids.filter((id): id is string => !!id).map(id => id.toLowerCase()));
  return classrooms.filter(room => room.role === 'teacher' && !room.archived && wanted.has(room.id.toLowerCase())).map(room => room.id);
}

export const roomCount = (count: number) => `Esta creación está en ${count} ${count === 1 ? 'aula' : 'aulas'}.`;

/** Aviso de versiones: editar no cambia lo compartido; actualizar pide una confirmación nueva por aula. */
export function SharedRoomsNote({ rooms, canUpdate, disabled, onUpdate }: { rooms: readonly string[]; canUpdate: boolean; disabled: boolean; onUpdate: () => void }) {
  return (
    <>
      <p>{rooms.length ? `${roomCount(rooms.length)} ` : ''}Editar esta creación no modifica lo que ya compartiste.</p>
      {rooms.length > 0 && canUpdate && (
        <button type="button" className={claseBoton()} disabled={disabled} onClick={onUpdate}>
          Actualizar en {rooms.length === 1 ? 'esa aula' : 'esas aulas'}
        </button>
      )}
    </>
  );
}

type PanelProps = ComponentProps<typeof FoxyMultiSharePanel>;
/** Compartir en varias aulas; al actualizar se abre con las aulas donde ya está. */
export function ResourceMultiShare({ updateRooms, ...panel }: Omit<PanelProps, 'initialClassroomIds'> & { updateRooms: string[] | null }) {
  return (
    <details className="fmr-foxy-multi-abrir" open={updateRooms ? true : undefined}>
      <summary>{updateRooms ? 'Actualizar en las aulas donde está' : 'Compartir en varias aulas a la vez'}</summary>
      {updateRooms && <p>Se comparte la versión actual como una versión nueva. Revisá cada aula antes de confirmar.</p>}
      <FoxyMultiSharePanel key={updateRooms?.join(',') ?? 'new'} initialClassroomIds={updateRooms ?? []} {...panel} />
    </details>
  );
}
