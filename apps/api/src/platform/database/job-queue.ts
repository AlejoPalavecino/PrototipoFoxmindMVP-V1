import { randomUUID } from 'node:crypto';
import type { SqlTransaction } from '../../../../../src/core/contracts/sql.ts';
import { sqlFragment, sqlIdentifier, sqlJoin, type SqlFragment } from './sql.ts';

/**
 * Shared primitive of the durable job queues (D4). It owns the three steps every queue repeats: claim the next
 * job with `FOR UPDATE SKIP LOCKED` and give it a lease, check that a lease is still current before a write, and
 * take expired leases for recovery. Everything else (admission, priority between queues, budget settlement,
 * final states) stays in each queue. Times come from the database clock. Works over the existing tables: no
 * migration, no schema of its own.
 *
 * Table and column names, and the `where`/`columns` fragments, must be constants written in code: they are
 * interpolated into SQL. Names are checked against an identifier pattern; values always travel as parameters.
 */
export interface JobQueueTable {
  readonly table: string;
  readonly id?: string;
  readonly state?: string;
  readonly queued?: string;
  readonly running?: string;
  /** Column holding the earliest time a queued job may run; null when the queue has none. */
  readonly availableAt?: string | null;
  readonly leaseNonce?: string;
  readonly leaseUntil?: string;
  readonly updatedAt?: string;
  /** Claim order, oldest first. */
  readonly order?: readonly string[];
}

interface ResolvedTable {
  table: SqlFragment; id: SqlFragment; state: SqlFragment; queued: SqlFragment; running: SqlFragment; availableAt: SqlFragment | null;
  leaseNonce: SqlFragment; leaseUntil: SqlFragment; updatedAt: SqlFragment; order: readonly SqlFragment[];
}

const stateValue = /^[A-Z][A-Z0-9_]{0,62}$/u;
function name(value: string, label: string): SqlFragment {
  try { return sqlIdentifier(value); } catch { throw new TypeError(`Invalid job queue ${label}: ${value}`); }
}
/** A validated upper-case state, interpolated as a quoted literal. */
function state(value: string, label: string): SqlFragment {
  if (!stateValue.test(value)) throw new TypeError(`Invalid job queue ${label}: ${value}`);
  return value as SqlFragment;
}

/** Validates and completes a table description once, so queues can keep it as a module constant. */
export function jobQueueTable(input: JobQueueTable): Readonly<ResolvedTable> {
  const queued = state(input.queued ?? 'QUEUED', 'queued state'), running = state(input.running ?? 'RUNNING', 'running state');
  const order = input.order ?? ['created_at', 'id'];
  if (!order.length) throw new TypeError('Invalid job queue order: empty');
  return Object.freeze({
    table: name(input.table, 'table'), id: name(input.id ?? 'id', 'id column'), state: name(input.state ?? 'state', 'state column'),
    queued, running, availableAt: input.availableAt === null ? null : name(input.availableAt ?? 'next_attempt_at', 'availability column'),
    leaseNonce: name(input.leaseNonce ?? 'lease_nonce', 'lease nonce column'), leaseUntil: name(input.leaseUntil ?? 'lease_until', 'lease column'),
    updatedAt: name(input.updatedAt ?? 'updated_at', 'update column'), order: Object.freeze(order.map(column => name(column, 'order column'))),
  });
}

export interface ClaimOptions<T> {
  /** Lease length from the database clock, in milliseconds; a function receives the chosen row before the claim. */
  readonly leaseMs: number | ((candidate: T) => number);
  /** Extra eligibility, as SQL over alias `q` (a code constant); its parameters start at $1. */
  readonly where?: SqlFragment;
  readonly params?: readonly unknown[];
}

function leaseMs(value: number): number {
  if (!Number.isSafeInteger(value) || value <= 0) throw new TypeError(`Invalid job lease: ${value}`);
  return value;
}

/**
 * Picks the oldest eligible queued job, skipping rows other workers hold, and moves it to the running state with
 * a fresh lease nonce. Returns null when nothing is eligible. Runs inside the caller's transaction.
 */
export async function claimNextJob<T>(tx: SqlTransaction, table: Readonly<ResolvedTable>, options: ClaimOptions<T>): Promise<T | null> {
  const t = table;
  if (typeof options.leaseMs === 'number') leaseMs(options.leaseMs);
  const conditions = [sqlFragment(`q.${t.state}='${t.queued}'`)];
  if (t.availableAt) conditions.push(sqlFragment(`q.${t.availableAt}<=clock_timestamp()`));
  if (options.where) conditions.push(sqlFragment(`(${options.where})`));
  const order = sqlJoin(t.order.map(column => sqlFragment(`q.${column}`)), ',');
  const [next] = await tx.query<T>(`SELECT q.* FROM ${t.table} q WHERE ${sqlJoin(conditions, ' AND ')}
    ORDER BY ${order} LIMIT 1 FOR UPDATE SKIP LOCKED`, ...(options.params ?? []));
  if (!next) return null;
  const lease = leaseMs(typeof options.leaseMs === 'number' ? options.leaseMs : options.leaseMs(next));
  const [row] = await tx.query<T>(`UPDATE ${t.table} SET ${t.state}='${t.running}',${t.leaseNonce}=$2::uuid,
    ${t.leaseUntil}=clock_timestamp()+$3::bigint*interval '1 millisecond',${t.updatedAt}=clock_timestamp()
    WHERE ${t.id}=$1 RETURNING *`, (next as Record<string, unknown>)[t.id], randomUUID(), lease);
  return row ?? null;
}

export interface LeaseOptions {
  /** Lock the row for the rest of the transaction (default), as a write after the check needs. */
  readonly lock?: boolean;
  /** Extra selected expressions (code constants), with parameters that start after the id and nonce ($3...). */
  readonly columns?: SqlFragment;
  readonly params?: readonly unknown[];
}

/**
 * Returns the job only while `nonce` still holds an unexpired lease on it; otherwise null (always null for a null nonce). A worker calls it
 * before every write, so a job whose lease expired and was recovered is never written by its old holder.
 */
export async function currentLease<T>(tx: SqlTransaction, table: Readonly<ResolvedTable>, id: string, nonce: string | null,
  options: LeaseOptions = {}): Promise<T | null> {
  const t = table;
  const extra = options.columns ? sqlFragment(`,${options.columns}`) : '';
  const [row] = await tx.query<T>(`SELECT *${extra} FROM ${t.table}
    WHERE ${t.id}=$1 AND ${t.leaseNonce}=$2::uuid AND ${t.state}='${t.running}' AND ${t.leaseUntil}>clock_timestamp()
    ${options.lock === false ? '' : 'FOR UPDATE'}`, id, nonce, ...(options.params ?? []));
  return row ?? null;
}

/** Moves the expiry of a current lease; false when the lease is no longer held. */
export async function extendLease(tx: SqlTransaction, table: Readonly<ResolvedTable>, id: string, nonce: string | null, ms: number): Promise<boolean> {
  const t = table;
  const rows = await tx.query(`UPDATE ${t.table} SET ${t.leaseUntil}=clock_timestamp()+$3::bigint*interval '1 millisecond',
    ${t.updatedAt}=clock_timestamp() WHERE ${t.id}=$1 AND ${t.leaseNonce}=$2::uuid AND ${t.state}='${t.running}'
    AND ${t.leaseUntil}>clock_timestamp() RETURNING ${t.id}`, id, nonce, leaseMs(ms));
  return rows.length === 1;
}

/**
 * Locks up to `limit` running jobs whose lease expired, oldest expiry first, skipping rows other workers hold.
 * The queue decides what each becomes (requeue, fail, settle a budget) and clears the lease itself.
 */
export async function expiredLeases<T>(tx: SqlTransaction, table: Readonly<ResolvedTable>, limit: number, columns: SqlFragment = sqlFragment('*')): Promise<T[]> {
  if (!Number.isSafeInteger(limit) || limit <= 0) throw new TypeError(`Invalid job recovery batch: ${limit}`);
  const t = table;
  return tx.query<T>(`SELECT ${columns} FROM ${t.table} WHERE ${t.state}='${t.running}' AND ${t.leaseUntil}<=clock_timestamp()
    ORDER BY ${t.leaseUntil},${t.id} LIMIT $1 FOR UPDATE SKIP LOCKED`, limit);
}
