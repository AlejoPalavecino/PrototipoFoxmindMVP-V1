import { rotuloUnidad, type TemaLista } from '../../../../../shared-ui/rediseno/index.ts';
import type { StudyTopic, StudyUnit } from '../model/study-contracts.ts';

/** Los temas de la carpeta en su orden, cada uno con el rótulo de su unidad. */
export const temasConUnidad = (units: readonly Pick<StudyUnit, 'title' | 'topics'>[]): (StudyTopic & { unidad: string })[] =>
  units.flatMap((unit, index) => unit.topics.map(topic => ({ ...topic, unidad: rotuloUnidad(index + 1, unit.title) })));

/** Los mismos temas como opciones de una lista para elegir. */
export const opcionesCarpeta = (units: readonly Pick<StudyUnit, 'title' | 'topics'>[]): TemaLista[] =>
  temasConUnidad(units).map(topic => ({ valor: topic.id, label: topic.title, grupo: topic.unidad }));
