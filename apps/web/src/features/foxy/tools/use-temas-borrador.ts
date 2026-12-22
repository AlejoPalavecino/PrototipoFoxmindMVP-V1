import { useEffect, useEffectEvent, useState } from 'react';
import type { FoxyContextPreview } from '../context/foxy-context-picker';

export type TemaPlan = { id: string; name: string };

/**
 * Los temas del plan para una conversación que todavía no se creó: las herramientas los ofrecen igual que en una abierta.
 * Se leen al elegir el aula, sin IA. `undefined` mientras se consultan; vacío si no hay plan o no se pudo leer (el tema se escribe).
 */
export function useTemasBorrador(aulaId: string | null, leer?: (id: string, signal: AbortSignal) => Promise<FoxyContextPreview>): readonly TemaPlan[] | undefined {
  const [leidos, setLeidos] = useState<{ aulaId: string; temas: TemaPlan[] }>(), hay = !!leer;
  const consultar = useEffectEvent((id: string, signal: AbortSignal) => leer!(id, signal));
  useEffect(() => {
    if (!aulaId || !hay) return;
    const abort = new AbortController();
    const listo = (temas: TemaPlan[]) => { if (!abort.signal.aborted) setLeidos({ aulaId, temas }); };
    void consultar(aulaId, abort.signal).then(plan => listo(plan.units.flatMap(unit => unit.topics)
      .filter((tema): tema is TemaPlan => typeof tema.id === 'string')), () => listo([]));
    return () => abort.abort();
  }, [aulaId, hay]);
  if (!aulaId || !hay) return [];
  return leidos?.aulaId === aulaId ? leidos.temas : undefined;
}
