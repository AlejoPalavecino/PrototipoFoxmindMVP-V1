import type { HomeTarget } from './home.ts';
import { homeObject, homeId, homeDate, homeEnum, homeInvalid } from './values.ts';
import { isRecord } from '../shared/record.ts';
const fields: Record<HomeTarget['kind'], string[]> = {
  classroom: ['classroomId', 'section'], activity: ['classroomId', 'activityId'],
  submissions: ['classroomId', 'activityId', 'filter'], grade: ['classroomId', 'activityId', 'attemptId', 'gradeId'],
  wall: ['classroomId', 'postId'], material: ['classroomId', 'materialId'],
  'create-activity': ['classroomId'], 'upload-material': ['classroomId'], 'publish-notice': ['classroomId'],
  'private-event': ['eventId', 'occurrenceId', 'date'], 'study-folder': ['folderId'],
};
export function parseHomeTarget(input: unknown): HomeTarget {
  if (!isRecord(input) || !('kind' in input)) return homeInvalid();
  const kind = homeEnum(input.kind, Object.keys(fields) as HomeTarget['kind'][]);
  const keys = [...fields[kind], ...((kind === 'activity' || kind === 'create-activity') && 'mode' in input ? ['mode']:[]), ...(kind === 'classroom' && 'topicId' in input ? ['topicId'] : []), ...(kind === 'submissions' && 'attemptId' in input ? ['attemptId'] : [])];
  const value = homeObject(input, ['kind', ...keys]);
  for (const key of keys) {
    if (key.endsWith('Id')) homeId(value[key]);
    else if (key === 'date') homeDate(value[key]);
    else if (key === 'section') homeEnum(value[key], ['plan', 'library', 'progress', 'wall', 'members']);
    else if (key === 'filter') homeEnum(value[key], ['unpublished']);
    else if (key === 'mode') homeEnum(value[key], kind === 'activity' ? ['respond'] : ['foxy']);
  }
  return { ...value } as HomeTarget;
}
