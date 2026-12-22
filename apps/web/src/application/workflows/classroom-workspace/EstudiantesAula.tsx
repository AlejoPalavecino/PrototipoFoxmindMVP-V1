'use client';
import { useEffect, useMemo, useState, type ReactNode, type RefObject } from 'react';
import type { Detail, Member } from '../../../../../../src/core/contracts/classrooms.ts';
import type { ProgressData } from '../../../../../../src/core/contracts/grading.ts';
import type { TeacherSupportEntry } from '../../../../../../src/core/contracts/teacher-support.ts';
import { Boton, EstadoCarga, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { EstudiantesRediseno, type FilaEstudiante } from '../../../features/classrooms/index.ts';
import type { createGradingProgressApi } from '../../../features/grading/api.ts';

type GradingProgressOperations = ReturnType<typeof createGradingProgressApi>;
import { SupportPriority, TeacherSupportDialog, type TeacherSupportReader } from '../../../features/teacher-support/index.ts';

type Resource = { status: string; error?: string; reload: () => Promise<void> };
type FilaDatos = Omit<FilaEstudiante, 'acompanamiento'> & { prioridad?: TeacherSupportEntry['priority'] };

/** Une el plantel con el progreso del aula y el semáforo de cada estudiante (5f.3). */
export function filasEstudiantes(members: Member[], progress: ProgressData | null,
  support: Map<string, TeacherSupportEntry> | undefined): FilaDatos[] {
  const alumnos = progress?.scope === 'classroom' ? progress.students : [];
  return members.flatMap(member => {
    if (!member.studentId) return [];
    const datos = alumnos.find(alumno => alumno.studentId === member.studentId);
    return [{
      studentId: member.studentId, nombre: member.firstName, apellido: member.lastName,
      promedio: datos?.performance.average ?? null,
      entregas: datos && datos.completion.expected ? { aTermino: datos.completion.onTime, esperadas: datos.completion.expected } : null,
      prioridad: support?.get(member.studentId)?.priority,
    }];
  });
}

/** El progreso del aula para la tabla; se vuelve a pedir con el plantel. */
function useProgresoDelAula(operations: GradingProgressOperations, activo: boolean, vuelta: number) {
  const [estado, setEstado] = useState<{ data: ProgressData | null; error: string }>({ data: null, error: '' });
  const [reintento, setReintento] = useState(0);
  useEffect(() => {
    if (!activo) return;
    const controller = new AbortController();
    operations.load(undefined, controller.signal)
      .then(data => { if (!controller.signal.aborted) setEstado({ data, error: '' }); })
      .catch((error: Error) => { if (!controller.signal.aborted) setEstado(previo => ({ ...previo, error: error.message })); });
    return () => controller.abort();
  }, [operations, activo, vuelta, reintento]);
  return { ...estado, cargando: !estado.data && !estado.error,
    reintentar: () => { setEstado(previo => ({ ...previo, error: '' })); setReintento(value => value + 1); } };
}

/**
 * Estudiantes del docente con el rediseño (5f.3): la tabla o, con un estudiante en la dirección, su ficha como página.
 * En un aula archivada no hay semáforo ni ficha de acompañamiento: «Ver ficha» abre los registros de siempre.
 */
export function EstudiantesAula({ room, members, memberResource, contenedor, support, supportClient, progress, vuelta, fichaId,
  abrirFicha, codigo, onInvitar, onRegistros, onRevoked, onRemove, fichaProgreso, fichaLectura }: {
  room: Detail; members: Member[]; memberResource: Resource; contenedor?: RefObject<HTMLDivElement | null>; support: Map<string, TeacherSupportEntry> | undefined;
  supportClient: TeacherSupportReader | undefined; progress: GradingProgressOperations; vuelta: number; fichaId: string | null;
  abrirFicha: (studentId: string | null) => void; codigo?: string | null; onInvitar?: () => void; onRegistros: (member: Member) => void;
  onRevoked: () => void; onRemove: (studentId: string) => void; fichaProgreso: (studentId: string) => ReactNode;
  fichaLectura: (studentId: string) => ReactNode;
}) {
  const progreso = useProgresoDelAula(progress, !fichaId, vuelta);
  const filas = useMemo(() => filasEstudiantes(members, progreso.data, support).map(({ prioridad, ...fila }) =>
    ({ ...fila, acompanamiento: prioridad ? <SupportPriority value={prioridad} /> : undefined })), [members, progreso.data, support]);
  if (fichaId) {
    const alumno = members.find(member => member.studentId === fichaId);
    const volver = <Boton tamano="ch" className="fmr-aula-volver" onClick={() => abrirFicha(null)}>Volver a Estudiantes</Boton>;
    if (!alumno || !supportClient) {
      if (memberResource.status !== 'ready' && memberResource.status !== 'error') return <EstadoCarga texto="Estamos abriendo la ficha" />;
      return <section className="fmr-est" aria-label="Ficha no disponible">{volver}
        <Nota>{room.archived ? 'En un aula archivada la ficha se consulta desde Historial.'
          : 'Este estudiante ya no integra el aula.'}</Nota></section>;
    }
    return <div className="fmr-est">
      {volver}
      <TeacherSupportDialog key={fichaId} presentation="page" client={supportClient}
        student={{ classroomId: room.id, studentId: fichaId, firstName: alumno.firstName, lastName: alumno.lastName, division: room.division, email: alumno.email }}
        onClose={() => abrirFicha(null)} onRevoked={onRevoked} onRemove={() => onRemove(fichaId)}
        progress={fichaProgreso(fichaId)} analysis={fichaLectura(fichaId)} />
    </div>;
  }
  const cargando = memberResource.status !== 'ready' && memberResource.status !== 'error';
  return <EstudiantesRediseno aula={room.name} contenedor={contenedor} filas={cargando ? [] : filas} cargando={cargando}
    error={memberResource.error || progreso.error || undefined}
    onReintentar={() => { void memberResource.reload(); progreso.reintentar(); }}
    codigo={room.archived ? null : codigo}
    onInvitar={room.archived ? undefined : onInvitar}
    onFicha={studentId => {
      const member = members.find(item => item.studentId === studentId);
      if (supportClient) abrirFicha(studentId); else if (member) onRegistros(member);
    }} />;
}
