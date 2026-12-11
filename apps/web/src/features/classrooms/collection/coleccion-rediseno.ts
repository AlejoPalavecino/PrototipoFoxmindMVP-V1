import type { Classroom, Draft } from '../../../../../../src/core/contracts/classrooms.ts';

/** Los pasos del asistente de aula, con los mismos nombres que `ClassroomWizard` (lo comprueba una prueba). */
export const PASOS_AULA = ['Tu aula', 'El programa', 'El recorrido', 'Todo listo'] as const;

const plural = (cantidad: number, uno: string, varios: string) => `${cantidad} ${cantidad === 1 ? uno : varios}`;

/** Resumen de la cabecera de Mis aulas. Los estudiantes se suman sólo si se conoce la cantidad de cada aula activa. */
export function resumenColeccion(rol: 'teacher' | 'student', aulas: Classroom[]): string {
  const activas = aulas.filter(aula => !aula.archived);
  if (rol === 'student') return activas.length ? `Estás en ${plural(activas.length, 'aula', 'aulas')}` : 'Entrá con el código que te pasa tu docente';
  const resumen = plural(activas.length, 'aula activa', 'aulas activas');
  if (!activas.length || activas.some(aula => aula.studentCount === undefined)) return resumen;
  return `${resumen} · ${plural(activas.reduce((total, aula) => total + (aula.studentCount ?? 0), 0), 'estudiante', 'estudiantes')}`;
}

/** «Borrador · quedaste en el paso N, «paso»». Sin paso guardado es el primero, como lo abre el asistente; uno fuera de rango, sólo «Borrador». */
export function pasoBorrador(borrador: Draft): string {
  const paso = borrador.payload.wizardStep ?? 0;
  if (!PASOS_AULA[paso]) return 'Borrador';
  return `Borrador · quedaste en el paso ${paso + 1}, «${PASOS_AULA[paso]}»`;
}
