import type { StudyCollection, StudyFolderSummary } from '../model/study-contracts.ts';
import { steps } from './wizard/study-folder-steps.ts';

type Aula = StudyCollection['classrooms'][number];

const DIA = 86_400_000;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const medianoche = (fecha: Date) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime();

/** «Hoy», «Ayer», «Hace N días», «Hace N semanas» o la fecha corta. Sin fecha válida, nada: la tarjeta no inventa actividad. */
export function cuandoFue(iso: string | undefined, ahora = new Date()): string {
  const fecha = iso ? new Date(iso) : null;
  if (!fecha || Number.isNaN(fecha.getTime())) return '';
  const dias = Math.round((medianoche(ahora) - medianoche(fecha)) / DIA);
  if (dias <= 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  if (dias < 7) return `Hace ${dias} días`;
  if (dias < 28) { const semanas = Math.floor(dias / 7); return semanas === 1 ? 'Hace una semana' : `Hace ${semanas} semanas`; }
  return `${fecha.getDate()} ${MESES[fecha.getMonth()]}${fecha.getFullYear() === ahora.getFullYear() ? '' : ` ${fecha.getFullYear()}`}`;
}

/** «Borrador · quedaste en el paso N, «rótulo» · guardado ayer», con los rótulos del asistente. Un paso fuera de rango, sólo «Borrador». */
export function pasoCarpeta(carpeta: StudyFolderSummary, ahora = new Date()): string {
  const paso = carpeta.wizardStep ?? 0, guardado = cuandoFue(carpeta.updatedAt, ahora).toLocaleLowerCase('es');
  const base = steps[paso] ? `Borrador · quedaste en el paso ${paso + 1}, «${steps[paso].label}»` : 'Borrador';
  return guardado ? `${base} · guardado ${guardado}` : base;
}

/** Las secciones de la colección: carpetas activas, a medio crear y archivadas, cada una en el orden de la API (último cambio primero). */
export function seccionesColeccion(items: StudyFolderSummary[], busqueda = '') {
  const texto = busqueda.normalize('NFKC').toLocaleLowerCase('es').trim();
  const visibles = texto ? items.filter(item => [item.name, item.subject].some(valor => valor?.normalize('NFKC').toLocaleLowerCase('es').includes(texto))) : items;
  return {
    activas: visibles.filter(item => item.status === 'ACTIVE'),
    borradores: visibles.filter(item => item.status === 'DRAFT'),
    archivadas: visibles.filter(item => item.status === 'ARCHIVED'),
  };
}

/** «Aulas que todavía no estudiás acá»: aulas vigentes sin una carpeta activa ni a medio crear vinculada. */
export function aulasSinCarpeta(catalog: StudyCollection): Aula[] {
  const vinculadas = new Set(catalog.items.filter(item => item.status === 'ACTIVE' || item.status === 'DRAFT').map(item => item.linkedClassroomId));
  return catalog.classrooms.filter(aula => !aula.archived && !vinculadas.has(aula.id));
}

export const temasDelPlan = (cantidad: number | undefined) =>
  cantidad === undefined ? '' : cantidad === 0 ? 'El plan del aula todavía no tiene temas' : `${cantidad} ${cantidad === 1 ? 'tema' : 'temas'} en el plan del aula`;

/** Avance de la tarjeta: sólo temas con práctica registrada, nunca como nota (D2). */
export function avanceCarpeta(progreso: StudyFolderSummary['progress']) {
  if (!progreso?.topics) return null;
  const porcentaje = Math.round((100 * progreso.practicedTopics) / progreso.topics);
  return { porcentaje, texto: `${progreso.practicedTopics} de ${progreso.topics} ${progreso.topics === 1 ? 'tema practicado' : 'temas practicados'}` };
}
