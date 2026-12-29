import { useEffect, useMemo, useRef, useState } from 'react';
import type { ActivitySummary } from '../../../../../../../src/core/contracts/activities.ts';
import type { ClassroomClient } from '../../../../../../../src/core/contracts/academic-client.ts';
import { createActivityAuthoringApi } from '../../../../features/activity-authoring/api.ts';
import { confirmShareRows, prepareShareRows, shareRows, temasDelPlan, textSharePorts, type createFoxyWorkspaceRuntime, type Detail, type ShareRow } from '../../../../features/foxy/index.ts';
import { entregasDe, fechaDe, contenidoActividad, modoDe, temasDelAula, type AulaCargada, type Creacion, type Llevar } from './llevar-modelo.ts';
import { enviarActividad, filasEnvio, type FilaEnvio, type PuertosEnvio } from './llevar-envio.ts';

type Compartir = ReturnType<typeof createFoxyWorkspaceRuntime>['multiShare'];
type Transporte = Pick<ClassroomClient, 'call'>;
const conRevision = (detalle: Detail) => detalle.revision;

function puertosDe(transporte: Transporte, compartir: Compartir): PuertosEnvio {
  const api = (aula: string) => createActivityAuthoringApi(transporte, aula);
  return {
    crear: compartir.prepareActivity,
    estado: async (aula, actividad, signal) => {
      const [detalle, lista] = await Promise.all([compartir.loadClassroom(aula, signal), transporte.call<{ activities: ActivitySummary[] }>(`/${aula}/activities`, 'GET', undefined, signal)]);
      return { revision: conRevision(detalle), publicada: lista.activities.find(item => item.id === actividad)?.status === 'PUBLISHED' };
    },
    corregir: (aula, revision, id, modo, signal) => api(aula).updateGradingMode(revision, id, modo, signal),
    resolverFecha: (aula, local, signal) => api(aula).resolveDeadline(local, signal),
    fechar: (aula, revision, id, fecha, signal) => api(aula).updateDeadline(revision, id, fecha, false, signal),
    publicar: (aula, revision, id, signal) => api(aula).publish(revision, id, signal),
  };
}

export type Envio = { que: 'act'; borrador: boolean; filas: FilaEnvio[] } | { que: 'mat'; borrador: false; filas: ShareRow[] };

/** Los pedidos de «Llevar al aula»: los temas y las entregas de cada aula, la actividad o el material, y los reintentos. */
export function useLlevarEnvio({ creacion, transporte, compartir }: { creacion: Creacion; transporte: Transporte; compartir: Compartir }) {
  const [cargadas, setCargadas] = useState<Record<string, AulaCargada>>({}), [errores, setErrores] = useState<Record<string, string>>({});
  const [envio, setEnvio] = useState<Envio | null>(null), [ocupado, setOcupado] = useState<'preparando' | 'enviando' | null>(null);
  const abort = useRef<AbortController | null>(null), pedidas = useRef(new Set<string>());
  const puertos = useMemo(() => puertosDe(transporte, compartir), [transporte, compartir]);
  const material = useMemo(() => textSharePorts(compartir, { id: creacion.id, revision: creacion.revision }), [compartir, creacion.id, creacion.revision]);
  useEffect(() => { const control = new AbortController(); abort.current = control; const vistas = pedidas.current; return () => { control.abort(); vistas.clear(); }; }, []);

  async function cargar(id: string, otraVez = false) {
    const signal = abort.current?.signal;
    if (!signal || (pedidas.current.has(id) && !otraVez)) return;
    pedidas.current.add(id);
    setErrores(({ [id]: _, ...resto }) => resto);
    try {
      const [detalle, lista] = await Promise.all([compartir.loadClassroom(id, signal), transporte.call<{ activities: ActivitySummary[] }>(`/${id}/activities`, 'GET', undefined, signal)]);
      setCargadas(actual => ({ ...actual, [id]: { detalle, entregas: entregasDe(lista.activities) } }));
    } catch {
      if (signal.aborted) return;
      pedidas.current.delete(id);
      setErrores(actual => ({ ...actual, [id]: 'No pudimos traer los temas de esta aula. Desmarcala y volvé a elegirla.' }));
    }
  }
  const cambiarFila = (fila: FilaEnvio) => setEnvio(actual => (actual?.que === 'act' ? { ...actual, filas: actual.filas.map(item => (item.aula.id === fila.aula.id ? fila : item)) } : actual));
  const cambiarMaterial = (fila: ShareRow) => setEnvio(actual => (actual?.que === 'mat' ? { ...actual,
    filas: actual.filas.map(item => (item.classroomId === fila.classroomId ? fila : item)) } : actual));
  async function conSenal(fase: 'preparando' | 'enviando', tarea: (signal: AbortSignal) => Promise<unknown>) {
    const signal = abort.current?.signal;
    if (!signal || ocupado) return;
    setOcupado(fase);
    try { await tarea(signal); } catch { /* Sólo se corta al cerrar la ventana: cada fila guarda su propio error. */ } finally { if (!signal.aborted) setOcupado(null); }
  }
  function asignar(l: Llevar, publicar: boolean, previas?: FilaEnvio[]) {
    const nuevas = () => filasEnvio(l.aulas.map(id => {
      const { detalle } = cargadas[id]!, temas = temasDelAula(detalle).filter(tema => l.temas[id]!.includes(tema.id));
      return { id, nombre: detalle.name, revision: detalle.revision, unitId: temas[0]!.unitId, topicIds: temas.map(tema => tema.id), fecha: fechaDe(l, id) };
    }));
    return conSenal('enviando', async signal => {
      let filas = previas ?? nuevas();
      // Un aula que cambió necesita su revisión nueva; las que ya tienen borrador la buscan solas.
      if (previas) filas = await Promise.all(previas.map(async fila => (fila.estado === 'FALLO' && !fila.activityId
        ? { ...fila, aula: { ...fila.aula, revision: conRevision(await compartir.loadClassroom(fila.aula.id, signal).catch(() => ({ revision: fila.aula.revision }) as Detail)) } } : fila)));
      setEnvio({ que: 'act', borrador: !publicar, filas });
      await enviarActividad(filas, { contenido: contenidoActividad(l, creacion), modo: creacion.quiz ? null : modoDe[l.corr], publicar, recurso: creacion }, puertos, signal, cambiarFila);
    });
  }
  /** El material se prepara antes de confirmar, para poder ver el PDF (FX-6). */
  function preparar(l: Llevar, previas?: ShareRow[]) {
    const filas = previas ?? shareRows(l.aulas.map(id => {
      const { detalle } = cargadas[id]!, tema = temasDelPlan(detalle.units).find(item => l.temas[id]?.includes(item.id));
      const unidad = tema && detalle.units.find(item => item.topics.some(otro => otro.id === tema.id));
      return { classroomId: id, classroomName: detalle.name, title: l.tituloMaterial.trim(), unitId: unidad?.id ?? null, unitName: unidad?.name ?? null, topicId: tema?.id ?? null,
        topicName: tema?.name ?? null };
    }));
    return conSenal('preparando', async signal => { setEnvio({ que: 'mat', borrador: false, filas }); await prepareShareRows(filas, material, signal, cambiarMaterial); });
  }
  const publicar = (filas: ShareRow[]) => conSenal('enviando', signal => confirmShareRows(filas, material, signal, cambiarMaterial));
  return { cargadas, errores, cargar, envio, ocupado, asignar, preparar, publicar, olvidar: () => setEnvio(null) };
}
