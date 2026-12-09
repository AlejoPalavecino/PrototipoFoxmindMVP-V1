import type { ActivitySummary } from '../../../../../../src/core/contracts/activities.ts';
import type { Topic, Unit } from '../../../../../../src/core/contracts/curriculum.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';

/** Lo que la aplicación le presta al plan para mostrar recursos: qué se puede previsualizar y el nombre de cada tipo de actividad. */
export interface ResourcePresentation {
  canPreviewMaterial: (material: Pick<Material, 'extension' | 'ready' | 'deleted'>) => boolean;
  activityTypeLabels: Record<ActivitySummary['type'], string>;
}

/**
 * El plan como recorrido (odd/tasks/rediseno-aulas.md, parte 5c.2): reglas puras, sin pantalla.
 * Los filtros de materiales y actividades son los del plan anterior (PlanWorkspace), portados tal cual.
 */

export type EstadoTema = 'dado' | 'ahora' | 'proximo';
export type EstadoUnidad = 'terminada' | 'en-curso' | 'sin-empezar' | 'vacia';
export type Actual = { unit: Unit; topic: Topic } | null;

export const dado = (topic: Topic) => topic.status === 'TAUGHT';

/**
 * «Estamos acá» se deriva en el cliente (D6): el tema que quedó como siguiente (NEXT) y, si no hay ninguno, el primero sin
 * dar en el orden del plan. Sin temas pendientes, el plan está completo y no hay tema actual.
 */
export function temaActual(units: Unit[]): Actual {
  for (const unit of units) for (const topic of unit.topics) if (topic.status === 'NEXT') return { unit, topic };
  for (const unit of units) for (const topic of unit.topics) if (!dado(topic)) return { unit, topic };
  return null;
}

export function estadoTema(topic: Topic, actual: Actual): EstadoTema {
  return dado(topic) ? 'dado' : actual?.topic === topic ? 'ahora' : 'proximo';
}

/** Una unidad sin temas no está terminada ni en curso: se dice que todavía no tiene temas. */
export function estadoUnidad(unit: Unit, actual: Actual): EstadoUnidad {
  if (!unit.topics.length) return 'vacia';
  if (unit.topics.every(dado)) return 'terminada';
  return actual?.unit === unit ? 'en-curso' : 'sin-empezar';
}

export const textoEstadoUnidad: Record<EstadoUnidad, string> = {
  terminada: 'Terminada', 'en-curso': 'En curso', 'sin-empezar': 'Todavía no empezó', vacia: 'Sin temas todavía',
};
export const textoEstadoTema: Record<EstadoTema, string> = { dado: 'Dado', ahora: 'Estamos acá', proximo: 'Próximo' };

/** Proporción dada de una unidad, sin dividir por cero. */
export const avance = (unit: Unit) => (unit.topics.length ? unit.topics.filter(dado).length / unit.topics.length : 0);

/**
 * Lo que va con un tema. Materiales: listos, sin borrar, sin reemplazo, del tema, de su unidad sin tema o relacionados con él (AU-5).
 * Actividades: las que nombran el tema entre sus temas (también las de otra unidad).
 */
export function recursosDelTema(data: { materials: Material[]; activities: ActivitySummary[] }, unit: Unit | undefined, topic: Topic) {
  const materials = data.materials.filter(item => item.ready && !item.deleted && !item.supersededBy
    && (item.topicId === topic.id || (!item.topicId && item.unitId === unit?.id) || Boolean(topic.id && item.relatedTopicIds?.includes(topic.id))));
  const activities = data.activities.filter(item => (item.topicIds ?? [item.topicId]).includes(topic.id ?? ''));
  return { materials, activities };
}

/** Peso de un archivo para leer, como en el plan anterior. */
export function pesoArchivo(bytes: string) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return '';
  const scale = size >= 1048576 ? 1048576 : size >= 1024 ? 1024 : 1;
  return `${(size / scale).toLocaleString('es-AR', { maximumFractionDigits: 1 })} ${scale === 1048576 ? 'MB' : scale === 1024 ? 'KB' : 'B'}`;
}

/** Resumen de un paso cerrado. Mientras los recursos cargan no se dice nada: «Sin recursos todavía» sería falso. */
export function resumenRecursos(cantidad: { materials: number; activities: number } | undefined) {
  if (!cantidad) return '';
  const { materials, activities } = cantidad;
  if (!materials && !activities) return 'Sin recursos todavía';
  return [materials ? `${materials} ${materials === 1 ? 'material' : 'materiales'}` : '',
    activities ? `${activities} ${activities === 1 ? 'actividad' : 'actividades'}` : ''].filter(Boolean).join(' · ');
}
