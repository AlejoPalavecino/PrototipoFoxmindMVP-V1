import { useState } from 'react';
import type { StudyGenerationInput } from '../model/study-generation.ts';
import { studyInitialPreferences } from '../model/study-discovery.ts';
import type { BorradorVentana } from './study-ventana.tsx';
import { deEleccion, esVentanaEstudio, lista, resuelveEstudio, valoresDelPedido, valoresEstudio, type EleccionPractica, type StudyVentanaId } from './study-ventanas.ts';

type Pedido = Partial<StudyGenerationInput> & { message: string };
type Guardado = BorradorVentana & { /** Los temas de la carpeta cuando se guardó: si cambian, mandan los nuevos. */ base: string };
const clave = (ids: readonly string[]) => [...ids].sort().join();

/**
 * Qué herramienta de Mi estudio está abierta y con qué empieza. Cada una recuerda lo suyo mientras la carpeta está a la vista:
 * cerrarla no pierde lo escrito, y un pedido que falla no se mezcla con otra herramienta.
 */
export function useStudyVentana({ memoria, elegidos, todos }: {
  /** `detail.memory`: la última práctica que se pidió. */ memoria: unknown;
  /** Los temas con los que trabaja Foxy y todos los de la carpeta. */ elegidos: readonly string[]; todos: readonly string[];
}) {
  const [abierta, setAbierta] = useState<{ id: StudyVentanaId; turno: number; pedido?: Pedido } | null>(null);
  const [guardados, setGuardados] = useState<Partial<Record<StudyVentanaId, Guardado>>>(() => {
    const previa = studyInitialPreferences(memoria, [...todos]), id = previa.lastTool;
    return esVentanaEstudio(id) && resuelveEstudio(id) ? { [id]: { valores: valoresEstudio(id, previa as EleccionPractica), cambios: {}, base: '' } } : {};
  });
  function abrir(kind: string, pedido?: Pedido) {
    if (esVentanaEstudio(kind)) setAbierta(actual => ({ id: kind, turno: (actual?.turno ?? 0) + 1, pedido }));
  }
  /** Los temas con que arranca: los de la carpeta. Con toda la carpeta, una práctica los toma a todos y lo demás empieza sin tema. */
  const temasDe = (id: StudyVentanaId) => (id === 'IMAGE' || (!resuelveEstudio(id) && elegidos.length === todos.length) ? [] : [...elegidos]);
  function inicial(): BorradorVentana {
    const { id, pedido } = abierta!;
    if (pedido) { const valores = valoresDelPedido(id, pedido); return { valores: { ...valores, temas: lista(valores.temas).filter(tema => todos.includes(tema)) }, cambios: {} }; }
    const guardado = guardados[id];
    if (guardado?.base === clave(elegidos)) return guardado;
    return { valores: { ...(guardado?.valores ?? valoresEstudio(id)), temas: temasDe(id) }, cambios: guardado?.cambios ?? {} };
  }
  /** `enviado`: los temas del pedido pasan a ser los de la carpeta. */
  function cerrar(borrador: BorradorVentana, enviado?: readonly string[]) {
    if (abierta) setGuardados(actual => ({ ...actual, [abierta.id]: { ...borrador, base: clave(enviado?.length ? enviado : elegidos) } }));
    setAbierta(null);
  }
  /** El pedido salió bien: la próxima vez conserva lo elegido, pero la nota arranca vacía. */
  const olvidarNota = (id: StudyVentanaId) => setGuardados(actual => (actual[id] ? { ...actual, [id]: { ...actual[id], valores: { ...actual[id].valores, nota: '' } } } : actual));
  /** Una práctica nueva con la configuración de otra. */
  const preferir = (id: StudyVentanaId, eleccion: EleccionPractica) => setGuardados(actual => ({ ...actual,
    [id]: { cambios: {}, base: '', ...actual[id], valores: { ...(actual[id]?.valores ?? valoresEstudio(id)), ...deEleccion(id, eleccion) } } }));
  return { abierta, abrir, inicial, cerrar, olvidarNota, preferir };
}
