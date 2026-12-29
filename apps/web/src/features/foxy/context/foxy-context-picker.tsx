import { useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { learningCover } from '../../../../../shared-ui/covers';
import { Dialogo, EstadoCarga, Nota } from '../../../../../shared-ui/rediseno/index.ts';

export type FoxyContextPreview = {
  units: { id?: string; name: string; topics: { id?: string; name: string }[] }[];
  materials: { id: string; title: string; kind?: string }[];
  activities: { id: string; title: string; kind?: string }[];
};
export type FoxyContextClassroom = { id: string; name: string; archived?: boolean; coverKey?: string; division?: string };

/**
 * Con qué trabaja Foxy, en una lista de un toque como la maqueta: el contexto general o un aula propia. Elegir aplica el
 * cambio; lo que lee de cada aula se ve después en «Fuentes de Foxy».
 */
export function FoxyContextPicker({ classrooms, current, conMensajes = false, busy, applyError, onApply, onClose }: {
  classrooms: FoxyContextClassroom[];
  current: string;
  /** La conversación ya tiene mensajes: cambiar de contexto abre otra. */
  conMensajes?: boolean;
  busy?: boolean;
  applyError?: string;
  onApply: (value: string) => void;
  onClose: () => void;
}) {
  const [elegido, setElegido] = useState(current);
  const opciones = [
    { id: 'GENERAL', nombre: 'Contexto general', desc: 'Ideas generales y los archivos que adjuntes. Sin plan de aula.', portada: null },
    ...classrooms.filter(aula => !aula.archived).map(aula => ({ id: aula.id, nombre: aula.name,
      desc: [aula.division, 'su plan, materiales y actividades.'].filter(Boolean).join(' · '), portada: learningCover(aula.coverKey) })),
  ];
  // Mientras se aplica, queda marcado lo que se tocó; si falla, se puede volver a tocar.
  const marcado = busy ? elegido : current;
  return <Dialogo titulo="¿Con qué contexto trabajamos?" sub="Es lo que Foxy lee para responderte y para armar cada herramienta." onClose={onClose}>
    {applyError && <Nota tono="error" rol="alert">{applyError}</Nota>}
    <div className="fmr-foxy-ctx" role="group" aria-label="Contexto de Foxy">
      {opciones.map(opcion => <button key={opcion.id} type="button" data-contexto={opcion.id} aria-pressed={opcion.id === marcado} disabled={busy}
        onClick={() => { setElegido(opcion.id); onApply(opcion.id); }}>
        {opcion.portada ? <img src={opcion.portada} alt="" /> : <span className="fmr-foxy-ctx-ic" aria-hidden="true"><FoxmindIcon name="book" /></span>}
        <span><strong>{opcion.nombre}</strong><small>{opcion.desc}</small></span>
        <FoxmindIcon name="check" />
      </button>)}
    </div>
    {opciones.length === 1 && <p className="fmr-ayuda">No tenés aulas activas. Podés seguir con tus materiales propios.</p>}
    {busy && <EstadoCarga texto="Conservando tus archivos" />}
    {conMensajes && <Nota tono="info">Esta conversación ya tiene mensajes: cambiar de contexto abre otro chat. Este queda en el historial.</Nota>}
  </Dialogo>;
}
