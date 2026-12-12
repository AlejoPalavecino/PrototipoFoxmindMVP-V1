import { fail, uuid } from '../../../../../../src/core/domain/classrooms/policy.ts';
export interface ActivityTopicSelection { unitId: string | null; unitIds?: string[]; topicIds: string[] }
export interface ResolvedActivityScope { unitId: string | null; topics: { id: string; name: string; unit_id: string }[] }
// Postgres compares uuid values without case, so ids that differ only in case are the same row.
const distinct = (ids: string[]) => new Set(ids.map(id => id.toLowerCase())).size === ids.length;
export function activityTopics(input: Record<string, unknown>, required: boolean) {
  if (Object.hasOwn(input, 'unitIds')) {
    const { unitIds, topicIds } = input;
    if (!Array.isArray(unitIds) || unitIds.length > 100 || !unitIds.every(uuid) || !distinct(unitIds)
      || !Array.isArray(topicIds) || topicIds.length > 100 || !topicIds.every(uuid) || !distinct(topicIds)
      || (required && !unitIds.length && !topicIds.length)
      || (input.unitId !== undefined && input.unitId !== null && !uuid(input.unitId))
      || (Object.hasOwn(input, 'topicId') && input.topicId !== (topicIds[0] ?? null))) return fail('INVALID_INPUT');
    return { unitIds: unitIds as string[], unitId: null, topicIds: topicIds as string[], topicId: topicIds[0] as string | undefined ?? null };
  }
  const hasList = Object.hasOwn(input, 'topicIds'), hasLegacy = Object.hasOwn(input, 'topicId');
  if (!hasList && !hasLegacy) return fail('INVALID_INPUT');
  const topicIds: unknown = hasList ? input.topicIds : input.topicId === null ? [] : [input.topicId];
  if (!Array.isArray(topicIds) || topicIds.length > 100 || !topicIds.every(uuid)
    || !distinct(topicIds)) return fail('INVALID_INPUT');
  const topicId = topicIds[0] ?? null;
  if (hasLegacy && input.topicId !== topicId) return fail('INVALID_INPUT');
  if ((input.unitId !== null && !uuid(input.unitId)) || (topicIds.length > 0 && input.unitId === null)
    || (required && (input.unitId === null || topicIds.length === 0))) return fail('INVALID_INPUT');
  return { unitId: input.unitId as string | null, topicId: topicId as string | null, topicIds: topicIds as string[] };
}

/**
 * Los temas de una actividad después de relacionarla con un tema desde el plan, o null si no cambian (AU-5, 5d.3). Relacionar
 * suma el tema al final; quitar lo saca. El primero es donde nace: no se relaciona ni se quita así.
 */
export function relatedTopicList(topics: string[], topicId: string, picked: boolean): string[] | null {
  const current = topics.map(id => id.toLowerCase()), index = current.indexOf(topicId);
  if (!picked) return index > 0 ? current.filter(id => id !== topicId) : null;
  if (index === 0) return fail('INVALID_INPUT');
  if (index > 0) return null;
  if (current.length >= 100) return fail('INVALID_INPUT');
  return [...current, topicId];
}
