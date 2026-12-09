import { useState, type ReactNode, type RefObject } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { Boton, EstadoCarga } from '../../../../../shared-ui/rediseno/index.ts';
import { CabeceraAula, PestanasAula } from '../../../features/classrooms/index.ts';

/** Aviso de que el aula no se pudo leer, con «Actualizar aula» como hasta ahora. */
function ErrorAula({ error, onReload }: { error: string; onReload: () => void }) {
  return <p className="fmr-aula-aviso" data-tipo="error" role="alert">{error} <Boton tamano="ch" onClick={onReload}>Actualizar aula</Boton></p>;
}

/** Mientras el aula no llegó: su error o la carga. Un error sin mensaje no muestra nada, como antes. */
export function AulaSinDatos({ error, fallo, onReload }: { error?: string; fallo: boolean; onReload: () => void }) {
  if (error) return <ErrorAula error={error} onReload={onReload} />;
  return fallo ? null : <EstadoCarga texto="Estamos abriendo tu aula" />;
}

/** Lo de arriba del aula con el rediseño (parte 5c.1): cabecera, avisos del aula y pestañas. */
export function EncabezadoAula({ room, error, notice, pendingCount, tab, tabsRef, onExit, onInvite, onSelect, onReload, onLeave }: {
  room: Detail; error?: string; notice: string; pendingCount?: number; tab: string; tabsRef: RefObject<HTMLElement | null>;
  onExit: () => void; onInvite: () => void; onSelect: (tab: string) => void; onReload: () => void; onLeave?: () => void;
}) {
  return <>
    <CabeceraAula room={room} pendingCount={pendingCount} onExit={onExit} onInvite={onInvite} onNavigate={onSelect} onLeave={onLeave} />
    {error ? <ErrorAula error={error} onReload={onReload} /> : null}
    {room.archived ? <p className="fmr-aula-aviso">Aula archivada · Podés consultar el contenido. No se pueden publicar ni editar materiales o actividades.</p> : null}
    {notice ? <p className="fmr-aula-aviso" data-tipo="success" role="status">{notice}</p> : null}
    <PestanasAula teacher={room.role === 'teacher'} selected={tab} onSelect={onSelect} tabsRef={tabsRef} />
  </>;
}

/**
 * Isla del tema anterior para el contenido de cada pestaña, hasta su parte. Reproduce los ancestros que esperan sus hojas
 * (más de mil reglas cuelgan de #foxmind-product y de #classroom-main), sin su menú ni un segundo <main>.
 */
export function IslaAnterior({ clase, children }: { clase: string; children: ReactNode }) {
  return <div id="foxmind-product" className="fm3d-theme fmr-aula-isla"><div className={clase}><div id="classroom-main" className="p5-main">{children}</div></div></div>;
}

/**
 * Lugar del editor de actividades con el rediseño (corte 7, 7a.3b), fuera de la isla del tema anterior: la isla cuelga
 * más de mil reglas de #foxmind-product. Actividades dibuja ahí el editor y «Nueva actividad» con un portal.
 */
export function useLugarEditor() {
  const [lugar, setLugar] = useState<HTMLDivElement | null>(null), [abierto, setAbierto] = useState(false);
  return { lugar, setLugar, abierto, setAbierto };
}
