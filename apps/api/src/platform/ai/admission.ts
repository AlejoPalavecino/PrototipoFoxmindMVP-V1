import type { SqlTransaction } from '../../../../../src/core/contracts/sql.ts';
import { sqlFragment, sqlJoin, type SqlFragment } from '../database/sql.ts';

export async function lockAiAdmission(tx: SqlTransaction): Promise<void> {
  await tx.query('SELECT 1 FROM pg_advisory_xact_lock(78123002)');
}

// Budget work is serialized per owner (two-key form, so it never meets the single-key queue locks).
// The exact global daily cap is kept by the global ai_usage_daily row, always locked before the owner's row.
const budgetLock = '78123001,hashtext(($1::uuid)::text)';

export async function lockAiBudget(tx: SqlTransaction, ownerId: string): Promise<void> {
  await tx.query(`SELECT 1 FROM pg_advisory_xact_lock(${budgetLock})`, ownerId);
}

/** When admission is already held, defer budget work instead of blocking other queues. */
export async function tryLockAiBudget(tx: SqlTransaction, ownerId: string): Promise<boolean> {
  const [result] = await tx.query<{ acquired: boolean }>(`SELECT pg_try_advisory_xact_lock(${budgetLock}) AS acquired`, ownerId);
  return result?.acquired === true;
}

const queues = [
  ['classroom_curriculum_extractions', 'generation'],
  ['activity_ai_generations', 'generation'],
  ['student_ai_reports', 'standard'],
  ['teacher_writing_reports', 'standard'],
  ['grading_ai_jobs', 'standard'],
  ['foxy_turns', 'foxy-text'],
  ['foxy_visual_jobs', 'foxy-visual'],
  ['study_ai_dispatches', 'standard'],
] as const;

type OwnerPolicy = 'active' | 'generation' | 'generation-priority';

function runningOwners(policy: OwnerPolicy): SqlFragment {
  return sqlJoin(queues.filter(([, kind]) => policy !== 'generation-priority' || kind !== 'standard')
    .map(([table, kind]) => {
      // Foxy text keeps its slot until explicit recovery. The paired generation workers also
      // exclude owners with any RUNNING generation row, even if recovery skipped a locked row.
      const requiresLiveLease = kind !== 'foxy-text' && !(kind === 'generation' && policy !== 'active');
      return sqlFragment(`SELECT owner_id FROM ${table} WHERE state='RUNNING'${requiresLiveLease ? ' AND lease_until>clock_timestamp()' : ''}`);
    }), ' UNION ALL ');
}

export const activeAiOwnersSql = runningOwners('active');

/** The alias and policy are fixed by the claim query, never by a request. */
export function noAiWorkForOwner(alias: 'a' | 'j' | 'q' | 't', policy: OwnerPolicy = 'active'): SqlFragment {
  const owners = policy === 'active' ? activeAiOwnersSql : runningOwners(policy);
  return sqlFragment(`NOT EXISTS (SELECT 1 FROM (${owners}) active_ai WHERE active_ai.owner_id=${alias}.owner_id)`);
}
