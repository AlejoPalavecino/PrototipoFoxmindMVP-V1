import { randomUUID, createHash } from 'node:crypto';
import { createStudyService as createApplication } from '../modules/study/folders/application/service.ts';
import { createStudentUnitOfWork } from '../modules/study/folders/infrastructure/unit-of-work.ts';
import { createFolderRepository } from '../modules/study/folders/infrastructure/folder-repository.ts';
import { linkedClassrooms, verifyLink, folderSources, importClassroomPlan, previewClassroomPlan } from '../modules/study/sources/infrastructure/sources.ts';
import type { StudyOptions } from '../modules/study/folders/application/contracts.ts';
import { createAiChatTimings } from '../platform/ai/text-metrics.ts';
import { createSharedStudyStrategyService } from '../modules/study/strategies/public.ts';
import { sharedStudyStrategyRepository } from '../modules/study/strategies/infrastructure/repository.ts';
export { readSharedStudyStrategies } from '../modules/study/strategies/infrastructure/repository.ts';
import { createStudyProgressSharingService, sharedStudyProgress } from '../modules/study/sharing/public.ts';
import { readSharedStudyFolders, studyProgressSharingRepository } from '../modules/study/sharing/infrastructure/repository.ts';
import type { StudyQuery } from '../modules/study/folders/application/contracts.ts';
import type { SharedStudyEntry } from '../../../../src/core/contracts/study-progress-sharing.ts';
/** D5: lo que ve el docente, calculado desde cada carpeta compartida; nunca la carpeta en sí. */
export async function readSharedStudy(tx: StudyQuery, audience: { teacherId: string; classroomIds: string[]; studentId?: string }, now: Date): Promise<SharedStudyEntry[]> {
 const rows = await readSharedStudyFolders(tx, audience);
 return rows.map(row => ({ classroomId: row.classroomId, studentId: row.studentId, progress: sharedStudyProgress(row, now.getTime()) }));
}
export function createStudyService(options: StudyOptions) {
 const uow = createStudentUnitOfWork(options);
 const service = createApplication({ ...options, uow, folders: createFolderRepository(), linkedClassrooms, verifyLink,
  sharedFolderIds: (tx, owner) => studyProgressSharingRepository.sharedFolderIds(tx, owner), importPlan: importClassroomPlan,
  previewPlan: previewClassroomPlan,
  createTimings: flow => createAiChatTimings('study', flow),
  sources: (tx, row, ports) => folderSources(tx, row, { ...options, ...ports }), newId: randomUUID,
  digest: text => createHash('sha256').update(text).digest('hex') });
 return { ...service, sharedStrategy: createSharedStudyStrategyService(uow, sharedStudyStrategyRepository, randomUUID),
  progressSharing: createStudyProgressSharingService(uow, studyProgressSharingRepository) };
}
