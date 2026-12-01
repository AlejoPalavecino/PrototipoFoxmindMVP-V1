import type { SqlDatabase, SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import type { FileCustodyPort, FilePromotionPort } from '../../../files/public.ts';
import type { DiagnosticSink } from '../../../../../../../src/core/contracts/diagnostics.ts';
import type { Transaction } from './contracts.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export type { Transaction, Actor, ClassroomRow } from './contracts.ts';
export interface ClassroomPorts {
  diagnostics?: DiagnosticSink;
  validateMailbox(input: unknown): string;
  gradingAiAvailable?: boolean;
  studentAiEnabled?: boolean;
  teacherWritingEnabled?: boolean;
  validateActivityGeneration?(tx: Transaction, request: RequestContext, activityId: string): Promise<void>;
  database: SqlDatabase;
  // Actual P3 session validator; repeatable under user lock, Origin/CSRF on mutation.
  authenticate(
    tx: Transaction,
    request: RequestContext,
    write: boolean,
  ): Promise<string>;
  files: Pick<FileCustodyPort, 'load' | 'loadAuthorized'> & Pick<FilePromotionPort, 'promoteDraftPlanInTransaction'>;
  classroomQuotaBytes: bigint;
  signingKey: Buffer;
  deliveryKey: Buffer;
  /** Retired delivery keys kept only to read envelopes sealed before a rotation. */
  previousDeliveryKeys?: readonly Buffer[];
  /** Charges one queued invitation email to the teacher (S6 quota); throws `{ code: 'RATE_LIMITED', retryAfter }` when exhausted. */
  admitInvitationDelivery?(actorId: string): Promise<void>;
  codeDigestKey?: Buffer;
  webOrigin: string;
}
