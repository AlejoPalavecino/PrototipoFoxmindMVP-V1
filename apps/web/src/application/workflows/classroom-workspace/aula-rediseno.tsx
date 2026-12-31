import type { RefObject } from 'react';
import Head from 'next/head';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { Boton, EstadoCarga, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { CabeceraAula, PestanasAula, classroomSections, type CarpetaDelAula } from '../../../features/classrooms/index.ts';

/** Aviso de que el aula no se pudo leer, con «Actualizar aula» como hasta ahora. */
function ErrorAula({ error, onReload }: { error: string; onReload: () => void }) {
  return <Nota tono="error">{error} <Boton tamano="ch" onClick={onReload}>Actualizar aula</Boton></Nota>;
}

/** Mientras el aula no llegó: su error o la carga. Un error sin mensaje no muestra nada, como antes. */
export function AulaSinDatos({ error, fallo, onReload }: { error?: string; fallo: boolean; onReload: () => void }) {
  if (error) return <ErrorAula error={error} onReload={onReload} />;
  return fallo ? null : <EstadoCarga texto="Estamos abriendo tu aula" />;
}

/** Lo de arriba del aula con el rediseño (parte 5c.1): cabecera, avisos del aula y pestañas. */
export function EncabezadoAula({ room, error, notice, pendingCount, tab, tabsRef, carpeta, onExit, onInvite, onSelect, onReload, onLeave }: {
  room: Detail; error?: string; notice: string; pendingCount?: number; tab: string; tabsRef: RefObject<HTMLElement | null>; carpeta?: CarpetaDelAula;
  onExit: () => void; onInvite: () => void; onSelect: (tab: string) => void; onReload: () => void; onLeave?: () => void;
}) {
  const seccion = classroomSections(room.role === 'teacher').find(({ key }) => key === tab)?.label;
  return <>
    <Head><title>{`${[seccion, room.name].filter(Boolean).join(' · ')} · FoxMind`}</title></Head>
    <CabeceraAula room={room} pendingCount={pendingCount} onExit={onExit} onInvite={onInvite} carpeta={carpeta} onLeave={onLeave} />
    {error ? <ErrorAula error={error} onReload={onReload} /> : null}
    {room.archived ? <Nota>Aula archivada · Podés consultar el contenido. No se pueden publicar ni editar materiales o actividades.</Nota> : null}
    {notice ? <Nota tono="ok">{notice}</Nota> : null}
    <PestanasAula teacher={room.role === 'teacher'} selected={tab} onSelect={onSelect} tabsRef={tabsRef} />
  </>;
}
