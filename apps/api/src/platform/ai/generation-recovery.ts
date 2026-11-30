import type { SqlTransaction as Transaction } from '../../../../../src/core/contracts/sql.ts';
import { settleAiTextBudget as settle } from './text-budget.ts';
import { expiredLeases, jobQueueTable } from '../database/job-queue.ts';
import { sqlFragment } from '../database/sql.ts';

const batchPerQueue = 25;
const tables = ['classroom_curriculum_extractions', 'activity_ai_generations'] as const;
type GenerationTable = typeof tables[number];
const queues = { classroom_curriculum_extractions: jobQueueTable({ table: tables[0] }), activity_ai_generations: jobQueueTable({ table: tables[1] }) };

/** Called under the shared admission lock. Each queue gets its own bounded share of the pass. */
export async function recoverGenerationBatch(tx: Transaction, configuration: Parameters<typeof settle>[2],
  first: GenerationTable): Promise<void> {
  const second = first === tables[0] ? tables[1] : tables[0];
  for (const table of [first, second]) {
    const rows = await expiredLeases<{ id: string; owner_id: string; dispatch_started_at: Date | null }>(
      tx, queues[table], batchPerQueue, sqlFragment('id,owner_id,dispatch_started_at'));
    for (const row of rows) {
      await settle(tx, row, configuration, undefined, table);
      await tx.query(`UPDATE ${table} SET state=$2,error_code=$3,lease_nonce=NULL,
        lease_until=NULL,updated_at=clock_timestamp() WHERE id=$1::uuid RETURNING id`, row.id,
      row.dispatch_started_at ? 'FAILED' : 'QUEUED', row.dispatch_started_at ? 'PROVIDER_OUTCOME_UNKNOWN' : null);
    }
  }
}
