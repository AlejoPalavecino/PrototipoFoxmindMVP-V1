import { useEffect, useEffectEvent } from 'react';
import type { FileState } from '../../../../../../src/core/contracts/materials.ts';
import type { MaterialsOperations } from '../model/materials-operations.ts';

/** La revisión de seguridad rechazó el archivo: no se va a poder publicar. */
export const archivoRechazado = (file: FileState) =>
  Boolean(file.rejectionCode || file.validation === 'REJECTED' || ['ERROR', 'REJECTED'].includes(file.scan));

/** Vuelve a consultar un archivo en revisión, cada vez más espaciado (1,5 a 10 s), hasta que se aprueba o se rechaza. */
export function useRevisionArchivo({ api, file, activa, onEstado, onFalla }: {
  api: MaterialsOperations; file: FileState | null | undefined; activa: boolean; onEstado: (file: FileState) => void; onFalla: () => void;
}) {
  const informar = useEffectEvent(onEstado), fallar = useEffectEvent(onFalla);
  const pendiente = file && !file.ready && !archivoRechazado(file) ? file.id : null;
  useEffect(() => {
    if (typeof document === 'undefined' || !activa || !pendiente) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>, demora = 1500;
    const consultar = async () => {
      if (document.hidden) { timer = setTimeout(consultar, demora); return; }
      try {
        const next = await api.fileStatus(pendiente, controller.signal);
        if (controller.signal.aborted || next.id !== pendiente) return;
        if (next.ready || archivoRechazado(next)) return informar(next);
        demora = Math.min(demora * 2, 10000);
        timer = setTimeout(consultar, demora);
      } catch {
        if (!controller.signal.aborted) fallar();
      }
    };
    timer = setTimeout(consultar, demora);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [api, activa, pendiente]);
}
