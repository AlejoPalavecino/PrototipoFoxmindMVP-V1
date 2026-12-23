import type { ActivitySummary } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { rotuloUnidad } from '../../../../../shared-ui/rediseno/texto.ts';
import { selectedActivityTopics } from '../../../features/activity-authoring/index.ts';

type Alcance = Pick<ActivitySummary, 'unitId' | 'topicId' | 'topicIds'>;

/** Las unidades y los temas de la actividad, en el orden en que el docente eligió los temas. */
export function alcanceActividad(room: Pick<Detail, 'units'> | undefined, activity: Alcance) {
  const units = room?.units ?? [];
  const topicIds = activity.topicIds ?? (activity.topicId ? [activity.topicId] : []);
  const topicOrder = new Map(topicIds.map((id, index) => [id, index]));
  const position = (id?: string) => topicOrder.get(id ?? '') ?? Number.MAX_SAFE_INTEGER;
  const selected = selectedActivityTopics(units, { unitIds: [], topicIds });
  for (const unit of selected) unit.topics.sort((left, right) => position(left.id) - position(right.id));
  selected.sort((left, right) => position(left.topics[0]?.id) - position(right.topics[0]?.id));
  if (!selected.length) selected.push(...units.filter(unit => unit.id === activity.unitId).map(unit => ({ ...unit, topics: [] })));
  return selected.map(unit => ({ id: unit.id, nombre: unit.name, numero: units.findIndex(item => item.id === unit.id) + 1, temas: unit.topics.map(topic => topic.name) }));
}

/** «Unidad 1: Fundamentos» en el encabezado; con más de una, «Unidades 1 y 3». */
export function unidadesActividad(room: Pick<Detail, 'units'> | undefined, activity: Alcance) {
  const unidades = alcanceActividad(room, activity);
  if (!unidades.length) return null;
  if (unidades.length === 1) return rotuloUnidad(unidades[0]!.numero, unidades[0]!.nombre);
  return `Unidades ${new Intl.ListFormat('es').format(unidades.map(unidad => String(unidad.numero)))}`;
}

/** Los temas que entran, como fichas, con la unidad de cada grupo. */
export function ActivityCurriculum({ room, activity }: { room?: Pick<Detail, 'units'>; activity: Alcance }) {
  const unidades = alcanceActividad(room, activity).filter(unidad => unidad.temas.length);
  if (!unidades.length) return null;
  return <section className="fmr-act-tarjeta fmr-act-temas" aria-label="Temas que entran">
    <h3>Temas que entran</h3>
    {unidades.map(unidad => <div key={unidad.id}>
      <p>{unidad.nombre}</p>
      <ul>{unidad.temas.map((tema, posicion) => <li key={posicion} className="fmr-act-etq">{tema}</li>)}</ul>
    </div>)}
  </section>;
}
