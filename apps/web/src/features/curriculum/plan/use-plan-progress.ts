import { useEffect, useRef, useState } from 'react';
import { useAvisosSiHay } from '../../../../../shared-ui/rediseno/index.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';

export type TopicStatus = 'PENDING' | 'NEXT' | 'TAUGHT';

/**
 * Marcar un tema como dado o pendiente, deshacer y volver a cargar el aula. Lo usan el plan anterior y el recorrido.
 * Sólo el docente de un aula activa escribe; una operación a la vez; si el avance se guardó pero el aula no se pudo
 * volver a leer, no se ofrece deshacer ni otro marcado hasta actualizar sin reenviar el cambio.
 * Dentro del armazón, la confirmación y «Deshacer» van en un aviso emergente; sin él, quedan en la página.
 */
export function usePlanProgress(api: ClassroomClient, room: Detail, reload: () => Promise<void>) {
  const avisar = useAvisosSiHay();
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [aviso, setNotice] = useState('');
  const notice = avisar ? '' : aviso;
  const [undo, setUndo] = useState<{ id: string; name: string; previous: TopicStatus } | null>(null);
  const operationLock = useRef(false);
  const ultimo = useRef<(target: { id: string; name: string; previous: TopicStatus }) => Promise<void>>(async () => {});
  const [reloadNeeded, setReloadNeeded] = useState(false);
  const writable = room.role === 'teacher' && !room.archived;
  async function run(task: () => Promise<void>) {
    if (operationLock.current) return;
    operationLock.current = true;
    setBusy(true); setError(''); setNotice('');
    try { await task(); } catch (e) { setError((e as Error).message); } finally { operationLock.current = false; setBusy(false); }
  }
  async function change(operation: Record<string, unknown>) {
    await api.call(`/${room.id}/plan`, 'POST', { revision: room.revision, operation });
    try { await reload(); setReloadNeeded(false); setNotice('Plan actualizado.'); }
    catch { setReloadNeeded(true); throw new Error('El avance se guardó. No pudimos actualizar el Plan; reintentá la actualización.'); }
  }
  async function setTopicState(id: string, status: TopicStatus) {
    if (!writable || reloadNeeded) return;
    const topic = room.units.flatMap(unit => unit.topics).find(item => item.id === id);
    if (!topic) return;
    const previous = topic.status === 'NEXT' ? 'NEXT' : topic.status === 'TAUGHT' ? 'TAUGHT' : 'PENDING';
    await run(async () => {
      setUndo(null); await change({ action: 'setTopicState', id, status });
      const titulo = status === 'TAUGHT' ? 'Tema marcado como dado.' : 'El tema volvió a pendientes.';
      if (avisar) avisar({ tipo: 'ok', titulo, texto: topic.name, accion: { label: 'Deshacer', fn: () => void ultimo.current({ id, name: topic.name, previous }) } });
      else { setUndo({ id, name: topic.name, previous }); setNotice(titulo); }
    });
  }
  const revert = (target: { id: string; name: string; previous: TopicStatus }) => run(async () => {
    await change({ action: 'setTopicState', id: target.id, status: target.previous }); setUndo(null);
    if (avisar) avisar({ tipo: 'info', titulo: 'Cambio deshecho.', texto: target.name }); else setNotice('Cambio deshecho.');
  });
  // El aviso vive más que este render: «Deshacer» usa la revisión del aula vigente, no la de cuando se marcó.
  useEffect(() => { ultimo.current = revert; });
  const undoChange = () => (undo ? revert(undo) : Promise.resolve());
  const retryReload = () => run(async () => { await reload(); setReloadNeeded(false); if (avisar) avisar({ tipo: 'ok', titulo: 'Plan actualizado.' }); else setNotice('Plan actualizado.'); });
  return { busy, error, notice, undo, reloadNeeded, writable, setTopicState: writable ? setTopicState : undefined, undoChange, retryReload };
}
