import {createHash} from 'node:crypto';
import {isVerifiedRead} from '../../../../classrooms/public.ts';
import {gradingAiSnapshotFromSql} from './snapshot-sql.ts';
import {readAiMonthlyBudget} from '../../../../../platform/ai/monthly-budget.ts';
import type {GradingAiRepository} from '../../application/grading-ai/service.ts';
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
function bodyHash(body: unknown) { return createHash('sha256').update(canonical(body)).digest('hex'); }

export const repository:GradingAiRepository={
 bodyHash,currentSnapshot: gradingAiSnapshotFromSql,
job(tx, input){return tx.query<Awaited<ReturnType<GradingAiRepository['job']>>[number]>(`SELECT * FROM grading_ai_jobs WHERE classroom_id=$1::uuid AND attempt_id=$2::uuid
    AND ($3::uuid IS NULL OR id=$3::uuid) ORDER BY created_at DESC,id DESC LIMIT 1 FOR ${isVerifiedRead(tx) ? 'SHARE' : 'UPDATE'}`, input.classroomId, input.attemptId, input.jobId)},
jobByRequest(tx, input){return tx.query<Awaited<ReturnType<GradingAiRepository['jobByRequest']>>[number]>(`SELECT * FROM grading_ai_jobs
    WHERE owner_id=$1::uuid AND request_id=$2::uuid FOR UPDATE`, input.ownerId, input.requestId)},
async hasMonthlyBudget(tx, ownerId){const quota = await readAiMonthlyBudget(tx, ownerId); return !!quota && quota.remainingMicrousd > 0;},
// AU-1: el docente pide la propuesta. El trabajo nace con la rúbrica y el epoch vigentes del aula, como el automático;
// 14b: congela además la rúbrica por criterios de una actividad «con rúbrica».
request(tx, input){return tx.query<Awaited<ReturnType<GradingAiRepository['request']>>[number]>(`INSERT INTO grading_ai_jobs
    (id,classroom_id,activity_id,attempt_id,owner_id,origin,request_id,rubric_snapshot,criteria_snapshot,epoch,execution_profile)
    SELECT gen_random_uuid(),c.id,a.id,t.id,$4::uuid,'MANUAL',$5::uuid,a.ai_grading_rubric,
      CASE WHEN a.grading_mode='RUBRIC' AND jsonb_array_length(a.evaluation_rubric)>0 THEN a.evaluation_rubric END,c.ai_grading_epoch,
      (SELECT active_profiles->'grading' FROM ai_execution_policy WHERE singleton)
    FROM classrooms c JOIN activities a ON a.classroom_id=c.id JOIN attempts t ON t.activity_id=a.id
    WHERE c.id=$1::uuid AND a.id=$2::uuid AND t.id=$3::uuid RETURNING *`, input.classroomId, input.activityId, input.attemptId,
  input.ownerId, input.requestId)},
apply(tx, input){return tx.query<Awaited<ReturnType<GradingAiRepository['apply']>>[number]>(`UPDATE grading_ai_jobs SET state='APPLIED',apply_request_id=$2::uuid,apply_input_hash=$3,
        updated_at=clock_timestamp() WHERE id=$1::uuid AND state='READY' RETURNING id`, input.jobId, input.requestId, input.inputHash)},
discard(tx, input){return tx.query<Awaited<ReturnType<GradingAiRepository['discard']>>[number]>(`UPDATE grading_ai_jobs SET state='DISCARDED',proposal=NULL,apply_request_id=$2::uuid,
        apply_input_hash=$3,updated_at=clock_timestamp() WHERE id=$1::uuid RETURNING id`, input.jobId, input.requestId, input.inputHash)},
};