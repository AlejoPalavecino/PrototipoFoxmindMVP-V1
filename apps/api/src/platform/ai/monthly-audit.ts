import type { SqlTransaction } from '../../../../../src/core/contracts/sql.ts';

/** One integrity snapshot per UTC day, regardless of the number of API replicas. */
export async function runMonthlyIntegrityAudit(tx: SqlTransaction) {
  const [due] = await tx.query<{ due: boolean }>(`SELECT NOT EXISTS (
      SELECT 1 FROM ai_monthly_integrity_checks WHERE day=(statement_timestamp() AT TIME ZONE 'UTC')::date
    ) AND pg_try_advisory_xact_lock(78123004) AS due`);
  if (!due?.due) return null;
  // NS2: an expired reservation is FoxMind's cost (the user keeps the balance); record what expired in the last 24 hours.
  const [check] = await tx.query<{ day: string; discrepancies: number; expired_operations: number; expired_exposure_microusd: string }>(
    `INSERT INTO ai_monthly_integrity_checks(day,discrepancies,expired_operations,expired_exposure_microusd)
    SELECT (statement_timestamp() AT TIME ZONE 'UTC')::date, (SELECT count(*)::int FROM ai_monthly_operation_discrepancies),
      count(*)::int, coalesce(sum(platform_delta_microusd),0)::bigint
    FROM ai_monthly_budget_movements WHERE event='EXPIRED' AND occurred_at > statement_timestamp() - interval '24 hours'
    ON CONFLICT (day) DO NOTHING RETURNING day::text,discrepancies,expired_operations,expired_exposure_microusd::text`);
  return check ?? null;
}
