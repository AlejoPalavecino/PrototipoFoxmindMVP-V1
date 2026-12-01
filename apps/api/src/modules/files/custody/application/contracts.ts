import type { FilePurpose } from '../../domain/policy.ts';
import type { SqlDatabase, SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export type FileTransaction = SqlTransaction;
export type FileDatabase = SqlDatabase;
export type FileScope = { kind: 'classroom' | 'draft'; id: string };
export type FileAction = 'upload' | 'read' | 'status' | 'usage';
export interface FileTarget { scope: FileScope; purpose: FilePurpose; targetId: string | null; fileId?: string }
/** Required trusted adapters, supplied by the integrating application. There is no allow-by-default adapter. */
export interface FileAccess {
  // Must enforce the actual session and Origin/CSRF for writes. Repeatable, with no admission-counter side effects.
  // The integrating application's admission middleware accounts once per HTTP request before this handler.
  // Called again after the user lock; revocation must serialize with that same user lock.
  authenticate(tx: FileTransaction, request: RequestContext, action: FileAction): Promise<string>;
  // Must resolve target/record permission and current attempt eligibility/editor/deadline where applicable.
  // Called under user -> scope locks, including at finalization after external I/O.
  authorize(tx: FileTransaction, userId: string, target: FileTarget, action: FileAction, request: RequestContext): Promise<void>;
}
