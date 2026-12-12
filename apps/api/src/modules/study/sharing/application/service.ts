import type { SharedStudyProgress, StudyProgressSharing, StudyProgressSharingView } from '../../../../../../../src/core/contracts/study-progress-sharing.ts';
import { studyFail, studyId } from '../../../../../../../src/core/domain/study/folders.ts';
import { parsePutStudyProgressSharing } from '../../../../../../../src/core/domain/study/progress-sharing.ts';
import { studyTopicMap } from '../../../../../../../src/core/domain/study/topic-map.ts';
import type { StudyQuery } from '../../application/contracts.ts';
import type { StudentUnitOfWork } from '../../application/ports.ts';
import type { StudyState } from '../../domain/state.ts';
import { studyEvidencePractices } from '../../domain/topic-evidence.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';

export interface SharingFolder {
  status: string;
  linkedClassroomId: string | null;
}

/** La carpeta compartida tal como la lee el docente: el estado completo, para calcular el mapa en el momento. */
export interface SharedFolderRow {
  classroomId: string;
  studentId: string;
  state: StudyState;
  consentedAt: string;
}

export interface StudyProgressSharingRepository {
  folder(tx: StudyQuery, folderId: string, owner: string, write: boolean): Promise<SharingFolder | undefined>;
  audience(tx: StudyQuery, owner: string, classroomId: string): Promise<string | undefined>;
  visibleToStudent(tx: StudyQuery, folderId: string, owner: string): Promise<StudyProgressSharing | undefined>;
  /** 11a: las carpetas del estudiante cuyo permiso vale hoy, para «Compartida / Sólo vos» del listado. */
  sharedFolderIds(tx: StudyQuery, owner: string): Promise<string[]>;
  upsert(tx: StudyQuery, input: { folderId: string; classroomId: string; periodId: string; consentVersion: string }): Promise<StudyProgressSharing>;
  withdraw(tx: StudyQuery, folderId: string): Promise<void>;
}

export function createStudyProgressSharingService(uow: StudentUnitOfWork, repository: StudyProgressSharingRepository) {
  async function ownFolder(tx: StudyQuery, folderId: string, owner: string, write: boolean) {
    return await repository.folder(tx, folderId, owner, write) ?? studyFail('FORBIDDEN');
  }
  return {
    get(request: RequestContext, inputFolderId: string): Promise<StudyProgressSharingView> {
      const folderId = studyId(inputFolderId);
      return uow.run(request, false, async (tx, owner) => {
        await ownFolder(tx, folderId, owner, false);
        return { sharing: await repository.visibleToStudent(tx, folderId, owner) ?? null };
      });
    },
    /** Activar es siempre una decisión del estudiante: por defecto no se comparte. */
    share(request: RequestContext, inputFolderId: string, input: unknown): Promise<StudyProgressSharingView> {
      const folderId = studyId(inputFolderId);
      const { classroomId, consentVersion } = parsePutStudyProgressSharing(input);
      return uow.run(request, true, async (tx, owner) => {
        const folder = await ownFolder(tx, folderId, owner, true);
        if (folder.status !== 'ACTIVE' || folder.linkedClassroomId?.toLowerCase() !== classroomId) return studyFail('FORBIDDEN');
        const periodId = await repository.audience(tx, owner, classroomId);
        if (!periodId) return studyFail('FORBIDDEN');
        return { sharing: await repository.upsert(tx, { folderId, classroomId, periodId, consentVersion }) };
      });
    },
    /** Retirar es inmediato y no deja rastro para el docente. */
    withdraw(request: RequestContext, inputFolderId: string): Promise<StudyProgressSharingView> {
      const folderId = studyId(inputFolderId);
      return uow.run(request, true, async (tx, owner) => {
        await ownFolder(tx, folderId, owner, true);
        await repository.withdraw(tx, folderId);
        return { sharing: null };
      });
    },
  };
}
export type StudyProgressSharingService = ReturnType<typeof createStudyProgressSharingService>;

/**
 * D5: lo que ve el docente, calculado en el momento desde la carpeta. Sólo los campos listados en la propuesta:
 * el estado de cada tema, los tipos de error por tema, cuántas prácticas y cuándo fue la última.
 */
export function sharedStudyProgress(row: SharedFolderRow, now = Date.now()): SharedStudyProgress {
  const topics = (row.state.fields?.units ?? []).flatMap(unit => unit.topics ?? []);
  const practices = (row.state.practices ?? []).filter(practice => practice.status === 'FINALIZED' && practice.privatePractice);
  const map = studyTopicMap(topics, studyEvidencePractices(practices), now);
  const last = practices.map(practice => Date.parse(practice.finalizedAt ?? '')).filter(Number.isFinite).sort((a, b) => b - a)[0];
  return {
    folderName: row.state.fields?.name ?? 'Carpeta de estudio',
    topics: map.topics.map(entry => ({
      title: topics.find(topic => topic.id === entry.topicId)!.title, state: entry.state,
      errorTypes: entry.errorTypes.map(error => error.type), persistent: entry.persistent,
      ...(entry.strugglingSince ? { strugglingSince: entry.strugglingSince } : {}),
    })),
    practices: practices.length,
    ...(last !== undefined ? { lastPracticeAt: new Date(last).toISOString() } : {}),
    sharedAt: row.consentedAt,
  };
}
