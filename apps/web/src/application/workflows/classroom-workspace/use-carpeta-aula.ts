import { useEffect, useState } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { StudyCollection } from '../../../../../../src/core/contracts/study.ts';
import type { CarpetaDelAula } from '../../../features/classrooms/index.ts';
import { createStudyClient } from '../../../features/study/api.ts';

/** La carpeta activa vinculada al aula; si no hay, crear una con su plan. Sin temas no hay plan para estudiar. */
export function carpetaDelAula(room: Pick<Detail, 'id' | 'units'>, items: StudyCollection['items']): CarpetaDelAula | undefined {
  const propia = items.find(item => item.linkedClassroomId === room.id && item.status === 'ACTIVE')
    ?? items.find(item => item.linkedClassroomId === room.id && item.status === 'DRAFT');
  if (propia) return { href: `/carpetas-de-estudio/${propia.id}`, existe: true };
  return room.units.some(unit => unit.topics.length > 0)
    ? { href: `/carpetas-de-estudio?crear=1&aula=${encodeURIComponent(room.id)}`, existe: false } : undefined;
}

/**
 * «Mi carpeta de estudio» de la cabecera y «Estudiar este tema con Foxy» del plan, sólo para el estudiante. Lee la
 * colección de Mi estudio una vez por aula; mientras llega no se muestra nada, y si falla queda el acceso para crearla.
 */
export function useCarpetaDelAula(room: Detail | null | undefined): CarpetaDelAula | undefined {
  const [leida, setLeida] = useState<{ aula: string; items: StudyCollection['items'] } | null>(null);
  const aula = room?.role === 'student' ? room.id : undefined;
  useEffect(() => {
    if (!aula) return;
    let vigente = true;
    createStudyClient().list().then(coleccion => coleccion.items, () => []).then(items => { if (vigente) setLeida({ aula, items }); });
    return () => { vigente = false; };
  }, [aula]);
  return room && aula && leida?.aula === aula ? carpetaDelAula(room, leida.items) : undefined;
}
