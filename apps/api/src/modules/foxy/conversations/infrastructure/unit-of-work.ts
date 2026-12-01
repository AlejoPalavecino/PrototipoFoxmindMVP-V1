import type { SqlDatabase, SqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';

import type { FoxyActor, FoxyUnitOfWork } from '../../application/ports.ts';
import { sqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
export type { FoxyActor } from '../../application/ports.ts';
type Authenticate = (tx: SqlTransaction, request: RequestContext, write: boolean) => Promise<string>;
const publicCodes = new Set(['INVALID_INPUT', 'NOT_FOUND', 'FORBIDDEN', 'CONFLICT', 'SERVICE_UNAVAILABLE',
  'AUTH_REQUIRED', 'EMAIL_VERIFICATION_REQUIRED', 'CSRF_INVALID', 'ORIGIN_NOT_ALLOWED', 'RATE_LIMITED',
  'FILE_NOT_READY', 'QUOTA_EXCEEDED', 'AI_INPUT_LIMIT', 'EMPTY_CONTENT', 'AI_UNAVAILABLE', 'AI_BUDGET_EXCEEDED',
  'AI_GLOBAL_DAILY_BUDGET_EXCEEDED', 'AI_MONTHLY_BUDGET_EXCEEDED']);
type UserRow = { id: string; account_role: string; email_verified_at: Date | null };
function forbidden(): never { throw Object.assign(new Error('FORBIDDEN'), { code: 'FORBIDDEN' }); }
function identity(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(value)) return forbidden();
  return value;
}
export function createFoxyUnitOfWork(options: { database: SqlDatabase; authenticate: Authenticate }): FoxyUnitOfWork {
  return {
    async run<T>(request: RequestContext, write: boolean, operation: (tx: SqlTransaction, actor: FoxyActor) => Promise<T>): Promise<T> {
      try { return await options.database.$transaction(async raw => {
        const tx: SqlTransaction = sqlTransaction(raw);
        const id = identity(await options.authenticate(tx, request, write));
        const [user] = await tx.query<UserRow>(`SELECT id,account_role,email_verified_at FROM users WHERE id=$1::uuid ${write ? 'FOR UPDATE' : 'FOR SHARE'}`, id);
        if (!user || user.account_role !== 'teacher' || !user.email_verified_at || user.id.toLowerCase() !== id.toLowerCase()) return forbidden();
        if (identity(await options.authenticate(tx, request, write)).toLowerCase() !== id.toLowerCase()) return forbidden();
        const result = await operation(tx, { id: user.id, accountRole: 'teacher', now: new Date() });
        if (identity(await options.authenticate(tx, request, write)).toLowerCase() !== id.toLowerCase()) return forbidden();
        return result;
      }, { maxWait: 2000, timeout: 6000 });
      } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && publicCodes.has(String(error.code))) throw error;
        throw Object.assign(new Error('SERVICE_UNAVAILABLE'), { code: 'SERVICE_UNAVAILABLE' });
      }
    },
  };
}
