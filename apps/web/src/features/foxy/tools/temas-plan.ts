import { rotuloUnidad, type OpcionCampo } from '../../../../../shared-ui/rediseno/index.ts';

/** Un tema del plan con el rótulo de su unidad, para elegirlo agrupado. */
export type TemaPlan = { id: string; name: string; unidad?: string };

/** Los temas del plan en su orden, cada uno con su unidad. Los que todavía no se guardaron no se pueden elegir. */
export const temasDelPlan = (units: readonly { name: string; topics: readonly { id?: string; name: string }[] }[] = []): TemaPlan[] =>
  units.flatMap((unit, index) => unit.topics.flatMap(topic => topic.id ? [{ id: topic.id, name: topic.name, unidad: rotuloUnidad(index + 1, unit.name) }] : []));

/** Los temas como opciones de la ventana de una herramienta. */
export const opcionesTemas = (temas: readonly TemaPlan[]): OpcionCampo[] => temas.map(tema => ({ valor: tema.id, label: tema.name, grupo: tema.unidad }));
