export interface SqlTransaction {
  query<T = Record<string, unknown>>(sql: string, ...values: unknown[]): Promise<T[]>;
}
export interface SqlDatabase {
  $transaction<T>(operation: (tx: { $queryRawUnsafe<T>(sql: string, ...values: unknown[]): Promise<T> }) => Promise<T>,
    options: { maxWait: number; timeout: number }): Promise<T>;
}
/** A Prisma-style raw client: the transaction handed to `$transaction`, or the client itself. */
export interface RawQueryClient {
  $queryRawUnsafe<T = unknown>(sql: string, ...values: unknown[]): Promise<T>;
}
/** The one adapter from a raw client to `SqlTransaction` (D14 of the 2026-11-26 audit). */
export function sqlTransaction(raw: RawQueryClient): SqlTransaction {
  return { query: <T>(sql: string, ...values: unknown[]) => raw.$queryRawUnsafe<T[]>(sql, ...values) };
}
