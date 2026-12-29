import { useEffect, useEffectEvent, useState } from 'react';
import type { FoxyContextPreview } from '../context/foxy-context-picker';
import { temasDelPlan, type TemaPlan } from './temas-plan';
export { temasDelPlan };

export type AulaBorrador = { temas: readonly TemaPlan[]; materiales: FoxyContextPreview['materials'] };
const vacia: AulaBorrador = { temas: [], materiales: [] };
/**
 * Los temas del plan y los materiales para una conversación que todavía no se creó: las herramientas los ofrecen igual que en una abierta.
 * Se leen al elegir el aula, sin IA. `undefined` mientras se consultan; vacío si no hay plan o no se pudo leer (el tema se escribe).
 */
export function useAulaBorrador(aulaId: string | null, leer?: (id: string, signal: AbortSignal) => Promise<FoxyContextPreview>): AulaBorrador | undefined {
  const [leidos, setLeidos] = useState<AulaBorrador & { aulaId: string }>(), hay = !!leer;
  const consultar = useEffectEvent((id: string, signal: AbortSignal) => leer!(id, signal));
  useEffect(() => {
    if (!aulaId || !hay) return;
    const abort = new AbortController();
    const listo = (aula: AulaBorrador) => { if (!abort.signal.aborted) setLeidos({ aulaId, ...aula }); };
    void consultar(aulaId, abort.signal).then(plan => listo({ temas: temasDelPlan(plan.units), materiales: plan.materials ?? [] }), () => listo(vacia));
    return () => abort.abort();
  }, [aulaId, hay]);
  if (!aulaId || !hay) return vacia;
  return leidos?.aulaId === aulaId ? leidos : undefined;
}
