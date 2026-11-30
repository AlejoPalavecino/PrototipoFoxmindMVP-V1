import { activeAiOwnersSql, lockAiAdmission, noAiWorkForOwner } from '../../../../../platform/ai/admission.ts';
import { claimNextJob, currentLease, jobQueueTable } from '../../../../../platform/database/job-queue.ts';
import { transaction } from './database.ts';
import { recoverGenerationBatch } from '../../../../../platform/ai/generation-recovery.ts';
import type { ActivityAiOptions, JobRow } from './contracts.ts';
import type { Transaction } from '../../../../classrooms/public.ts';
import { configurationForJob } from '../../../../../platform/ai/execution-snapshot.ts';
import { sqlFragment } from '../../../../../platform/database/sql.ts';

const jobs = jobQueueTable({ table: 'activity_ai_generations' });

export function claim(options: ActivityAiOptions): Promise<JobRow | null> {
  return transaction(options, async tx => {
    await lockAiAdmission(tx);
    await recoverGenerationBatch(tx, options.configuration, 'activity_ai_generations');
    const [active] = await tx.query<{ count: number }>(`SELECT count(*)::int AS count
      FROM (${activeAiOwnersSql}) running`);
    if (active!.count >= options.configuration.maxConcurrency) return null;
    // Older eligible jobs of the other generation queue go first.
    return claimNextJob<JobRow>(tx, jobs, {
      where: sqlFragment(`${noAiWorkForOwner('q', 'generation')}
        AND NOT EXISTS(SELECT 1 FROM classroom_curriculum_extractions a WHERE a.state='QUEUED' AND a.next_attempt_at<=clock_timestamp()
          AND (a.created_at,a.id)<(q.created_at,q.id)
          AND ${noAiWorkForOwner('a', 'generation-priority')})`),
      leaseMs: next => {
        let deadlineMs = options.configuration.deadlineMs;
        try { deadlineMs = configurationForJob(options.configuration, next.execution_profile, 'activities').deadlineMs; }
        catch { /* Claim invalid metadata only so the worker can close it without dispatch. */ }
        return deadlineMs + 10000;
      },
    });
  });
}
export async function fenced(tx: Transaction, row: JobRow, maximumAge: number, lock = true): Promise<JobRow | null> {
  return currentLease<JobRow>(tx, jobs, row.id, row.lease_nonce, { lock, params: [maximumAge],
    columns: sqlFragment(`created_at+$3::bigint*interval '1 millisecond'<=clock_timestamp() AS expired`) });
}
