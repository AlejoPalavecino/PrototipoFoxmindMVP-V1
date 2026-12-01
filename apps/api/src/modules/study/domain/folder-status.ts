import { studyFail } from '../../../../../../src/core/domain/study/folders.ts';

/**
 * The study folder's state machine, in one place (D8 of the 2026-11-26 audit):
 *
 * - DRAFT → ACTIVE (a patch, or CONFIRM_FOLDER) and DRAFT → ARCHIVED;
 * - ACTIVE → ARCHIVED; ACTIVE never goes back to DRAFT;
 * - ARCHIVED → ACTIVE (a patch, or REACTIVATE) and only REACTIVATE or DELETE are accepted while archived;
 * - any state → DELETED only through the DELETE command, never through a patch.
 *
 * A new folder starts as DRAFT or ACTIVE. Writes (generation, uploads) never run on an archived folder; the classroom
 * plan import also needs a DRAFT.
 */
export type FolderStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED' | 'DELETED';
const STATUSES: readonly string[] = ['DRAFT', 'ACTIVE', 'ARCHIVED', 'DELETED'];

/** The status a new folder starts in; `requested` undefined means DRAFT. */
export function createdFolderStatus(requested: unknown): 'DRAFT' | 'ACTIVE' {
  const status = requested ?? 'DRAFT';
  if (!['DRAFT', 'ACTIVE'].includes(String(status))) studyFail('INVALID_INPUT');
  return status as 'DRAFT' | 'ACTIVE';
}
/** The status a PATCH leaves; `requested` undefined keeps the current one. */
export function patchedFolderStatus(current: FolderStatus, requested: unknown): FolderStatus {
  const status = requested ?? current;
  if ((current === 'ACTIVE' && status === 'DRAFT') || !STATUSES.includes(String(status)) || (current === 'ARCHIVED' && status !== 'ACTIVE'))
    studyFail('CONFLICT');
  if (status === 'DELETED') studyFail('INVALID_INPUT');
  return status as FolderStatus;
}
/** While archived, a folder only accepts REACTIVATE or DELETE. */
export function folderAcceptsCommand(current: FolderStatus, action: unknown): boolean {
  return current !== 'ARCHIVED' || ['REACTIVATE', 'DELETE'].includes(String(action));
}
/** The status a lifecycle command leaves. */
export function commandedFolderStatus(action: 'CONFIRM_FOLDER' | 'ARCHIVE' | 'DELETE' | 'REACTIVATE'): FolderStatus {
  return action === 'DELETE' ? 'DELETED' : action === 'ARCHIVE' ? 'ARCHIVED' : 'ACTIVE';
}
export const folderIsWritable = (current: FolderStatus): boolean => current !== 'ARCHIVED';
export const folderAcceptsPlanImport = (current: FolderStatus): boolean => current === 'DRAFT';
