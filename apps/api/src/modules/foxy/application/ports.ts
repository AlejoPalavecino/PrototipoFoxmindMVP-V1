import type { SqlTransaction } from '../../../../../../src/core/contracts/sql.ts';
export interface FoxyActor {
    id: string;
    accountRole: 'teacher';
    now: Date;
}
export interface FoxyUnitOfWork {
    run<T>(request: unknown, write: boolean, operation: (tx: SqlTransaction, actor: FoxyActor) => Promise<T>): Promise<T>;
}
export interface FoxyDigest {
    (text: string): string;
}
