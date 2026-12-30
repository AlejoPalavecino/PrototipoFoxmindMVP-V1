import type { SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import { IDENTITY_POLICY } from '../../domain/session-policy.ts';

/**
 * Account erasure once the 14-day grace ends (S8, C; TASK-002 of odd/tasks/audit-closure.md). One account per
 * transaction, chosen with `FOR UPDATE SKIP LOCKED`; a failing account is skipped for the rest of the pass. Each module
 * contributes a step that only touches rows in the database (bytes are removed later by the cleaners, never inside
 * this transaction); identity runs last and anonymizes the row every other table keeps pointing at.
 */
/** `email` is the canonical (normalized) address the account had before erasure. */
export interface ErasedAccount { readonly id: string; readonly role: 'teacher' | 'student'; readonly email: string }
export interface AccountErasureStep {
  readonly name: string;
  /** 'BLOCKED' leaves the account pending (rolled back) and is retried on the next pass. */
  run(tx: SqlTransaction, account: ErasedAccount): Promise<'DONE' | 'BLOCKED'>;
}
type Transaction = <T>(work: (tx: SqlTransaction) => Promise<T>) => Promise<T>;
class Blocked extends Error {}

export const ERASED_ACCOUNT = Object.freeze({ firstName: 'Cuenta', lastName: 'eliminada' });
/** Anonymous address: never deliverable (RFC 6761 `.invalid`) and unique per account, so the original is free again. */
export const erasedEmail = (id: string) => `eliminada+${id}@invalid`;

/** Identity's own step: credentials, pending account mail and the person's own row. Always last. */
export const identityErasureStep: AccountErasureStep = {
  name: 'identity',
  async run(tx, account) {
    await tx.query(`UPDATE background_jobs SET status='FAILED',payload='{}'::jsonb,claimed_until=NULL,claim_token=NULL,completed_at=NULL,
      last_error_code='TOKEN_CANCELLED',updated_at=clock_timestamp()
      WHERE type='ACCOUNT_MAIL_V1' AND status IN ('PENDING','RUNNING') AND payload->>'userId'=$1`, account.id);
    await tx.query('DELETE FROM sessions WHERE user_id=$1::uuid', account.id);
    await tx.query('DELETE FROM account_tokens WHERE user_id=$1::uuid', account.id);
    await tx.query(`UPDATE users SET email=$2,email_normalized=$2,first_name=$3,last_name=$4,password_hash='!erased',
      avatar_key='initials',accessibility=NULL,email_verified_at=NULL,deleted_at=clock_timestamp(),updated_at=clock_timestamp()
      WHERE id=$1::uuid AND deleted_at IS NULL`, account.id, erasedEmail(account.id), ERASED_ACCOUNT.firstName, ERASED_ACCOUNT.lastName);
    return 'DONE';
  },
};

/** Erases up to `limit` accounts whose grace ended. Returns how many were erased. */
export async function eraseDueAccounts(transaction: Transaction, steps: readonly AccountErasureStep[], limit: number): Promise<number> {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('INVALID_RETENTION_LIMIT');
  const skipped: string[] = [];
  let erased = 0;
  while (erased + skipped.length < limit) {
    let current: string | null = null;
    try {
      const done = await transaction(async tx => {
        const [account] = await tx.query<ErasedAccount>(`SELECT id,account_role AS role,email_normalized AS email FROM users
          WHERE deletion_requested_at <= clock_timestamp() - $2::int * interval '1 second' AND deleted_at IS NULL
            AND NOT (id = ANY($1::uuid[])) ORDER BY deletion_requested_at,id LIMIT 1 FOR UPDATE SKIP LOCKED`,
          skipped, IDENTITY_POLICY.accountDeletionGraceSeconds);
        if (!account) return false;
        current = account.id;
        for (const step of [...steps, identityErasureStep]) if (await step.run(tx, account) === 'BLOCKED') throw new Blocked(step.name);
        return true;
      });
      if (!done) break;
      erased++;
    } catch {
      if (current === null) break;
      skipped.push(current);
    }
  }
  return erased;
}
