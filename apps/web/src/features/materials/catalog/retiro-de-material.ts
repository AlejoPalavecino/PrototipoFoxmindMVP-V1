'use client';
import { useEffect, useRef, useState } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import { useAvisosSiHay } from '../../../../../shared-ui/rediseno/index.ts';
import type { MaterialsOperations } from '../model/materials-operations.ts';

const codigo = (problema: unknown) => (problema as { code?: string })?.code ?? '';
const esperar = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const ERROR_ACTUALIZAR = 'Retiramos el material, pero no pudimos actualizar la Biblioteca.';

/** Por qué no se pudo retirar: un conflicto puede ser un vínculo con actividades o un aula que cambió. */
export function motivoDelRetiro(problema: unknown, material: Material): string {
  if (codigo(problema) === 'CONFLICT') return material.linked || material.activityIds?.length
    ? 'Está vinculado a una actividad, así que no se puede retirar. Sigue en la biblioteca.'
    : 'El aula cambió o el material ya no se puede retirar. Sigue en la biblioteca: actualizala y probá de nuevo.';
  return (problema as Error)?.message || 'No pudimos retirarlo. Sigue en la biblioteca.';
}

/**
 * «Retirar» un material de la biblioteca con «Deshacer» (terminación, DO-3b), sin cambiar el contrato: el material sale de la
 * lista enseguida y el pedido de borrado se envía recién cuando el aviso se cierra sin deshacer, como el descarte de Mi estudio.
 * Sin proveedor de avisos queda la confirmación anterior. Cada borrado avanza la revisión del aula: salen de a uno y cada uno
 * lleva la revisión vigente al salir, no la del clic. Uno que falla o está vinculado vuelve a la lista con el motivo.
 */
export function useRetiroDeMaterial({ api, room, reload, alRetirar, alFallar }: {
  api: MaterialsOperations; room: Detail; reload: () => Promise<void>; alRetirar: () => void; alFallar: (mensaje: string) => void;
}) {
  const avisar = useAvisosSiHay();
  // Un material retirado no vuelve a la lista durante esta visita, aunque la lectura nueva ya lo traiga borrado.
  const [quitados, setQuitados] = useState<string[]>([]);
  const [confirmando, setConfirmando] = useState<Material>(), [ocupado, setOcupado] = useState(false), [error, setError] = useState('');
  const pendientes = useRef(new Map<string, Material>());
  const revision = useRef(room.revision), ultima = useRef<string | null>(null), cola = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => { revision.current = room.revision; }, [room.revision]);

  async function revisionVigente(): Promise<string> {
    for (let intento = 0; intento < 30 && ultima.current !== null && revision.current === ultima.current; intento++) await esperar(50);
    return revision.current;
  }
  function enviar(material: Material): Promise<void> {
    const turno = cola.current.then(async () => {
      const usada = await revisionVigente();
      try {
        await api.change(room.id, usada, { action: 'delete', id: material.id, confirm: true });
        ultima.current = usada;
      } catch (problema) {
        setQuitados(valores => valores.filter(id => id !== material.id));
        avisar?.({ tipo: 'error', titulo: `No pudimos retirar «${material.title}»`, texto: motivoDelRetiro(problema, material) });
        return;
      }
      await reload().catch(() => alFallar(ERROR_ACTUALIZAR));
    });
    cola.current = turno;
    return turno;
  }
  const enviarActual = useRef(enviar);
  useEffect(() => { enviarActual.current = enviar; });
  // Lo que el aviso todavía podía deshacer se confirma al salir de la biblioteca.
  useEffect(() => {
    const espera = pendientes.current, ultimo = enviarActual;
    return () => { for (const material of [...espera.values()]) { espera.delete(material.id); void ultimo.current(material); } };
  }, []);

  function retirar(material: Material) {
    alRetirar();
    if (!avisar) { setError(''); setConfirmando(material); return; }
    pendientes.current.set(material.id, material);
    setQuitados(valores => [...valores, material.id]);
    avisar({ tipo: 'info', titulo: `Retiramos «${material.title}»`, texto: 'Podés deshacerlo unos segundos.',
      accion: { label: 'Deshacer', fn: () => { pendientes.current.delete(material.id); setQuitados(valores => valores.filter(id => id !== material.id)); } },
      alCerrar: () => { if (pendientes.current.delete(material.id)) void enviar(material); } });
  }
  async function confirmar() {
    const material = confirmando;
    if (!material || ocupado) return;
    setOcupado(true); setError('');
    try {
      await api.change(room.id, room.revision, { action: 'delete', id: material.id, confirm: true });
      setQuitados(valores => [...valores, material.id]);
      setConfirmando(undefined);
      await reload().catch(() => alFallar(ERROR_ACTUALIZAR));
    } catch (problema) {
      setError(motivoDelRetiro(problema, material));
    } finally { setOcupado(false); }
  }
  return { quitados, retirar, confirmando, ocupado, error, confirmar, cancelar: () => { if (!ocupado) setConfirmando(undefined); } };
}
