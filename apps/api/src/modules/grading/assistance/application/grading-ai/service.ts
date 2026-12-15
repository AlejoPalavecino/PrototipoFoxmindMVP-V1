
import { proposalRubricMarks, validateGradingAiProposal, type GradingAiProposal } from '../../../../../../../../src/core/domain/grading/grading-ai.ts';
import type { EvaluationRubric } from '../../../../../../../../src/core/domain/grading/evaluation-rubric.ts';
import type { AcademicFeatureContext } from '../../../../classrooms/public.ts';
import type { GradingService } from '../../../review/public.ts';

import { privateGradingInput } from '../../../domain/grading-policy.ts';
import { revision } from '../../../../classrooms/public.ts';
import { fail, object, uuid } from '../../../../classrooms/public.ts';
import type { Transaction } from '../../../../classrooms/public.ts';
import type { GradingAiSpec } from '../../../../../../../../src/core/domain/grading/grading-ai.ts';
import type { RequestContext } from '../../../../../../../../src/core/contracts/request-context.ts';
import type { AiMonthlyQuotaExhausted } from '../../../../../../../../src/core/contracts/ai-quota.ts';

type GradingContext = Awaited<ReturnType<GradingService['gradingContext']>>;
interface Job {
  id: string; owner_id: string; classroom_id: string; activity_id: string; attempt_id: string;
  epoch: bigint; state: string; snapshot_hash: string | null; proposal: unknown; error_code: string | null;
  apply_request_id: string | null; apply_input_hash: string | null;
}
async function jobById(repository: GradingAiRepository, tx: Transaction, classroomId: string, attemptId: string, jobId?: string): Promise<Job | null> {
  const rows = await repository.job(tx, { classroomId: classroomId, attemptId: attemptId, jobId: jobId ?? null });
  return rows[0] ?? null;
}
function parseApply(input: unknown) {
  const body = object(input, ['requestId', 'revision', 'snapshotHash', 'proposal']);
  // The proposal envelope is checked with the rest of the shape; its content needs the job snapshot (below).
  if (Object.keys(body).length !== 4 || !uuid(body.requestId) || typeof body.snapshotHash !== 'string'
    || !/^[a-f0-9]{64}$/.test(body.snapshotHash) || !body.proposal || typeof body.proposal !== 'object'
    || Array.isArray(body.proposal)) return fail('INVALID_INPUT');
  return { requestId: body.requestId, revision: revision(body.revision), snapshotHash: body.snapshotHash, proposal: body.proposal };
}
/** Pedir y descartar llevan sólo `{requestId, revision}`. */
function parseRequest(input: unknown) {
  const body = object(input, ['requestId', 'revision']);
  if (Object.keys(body).length !== 2 || !uuid(body.requestId)) return fail('INVALID_INPUT');
  return { requestId: body.requestId, revision: revision(body.revision) };
}

function sameRubric(frozen: EvaluationRubric | null, current: unknown): boolean {
  if (!frozen?.length || !Array.isArray(current) || current.length !== frozen.length) return false;
  return frozen.every((criterion, index) => {
    const other = current[index] as Partial<EvaluationRubric[number]> | null;
    return !!other && other.name === criterion.name && other.description === criterion.description && other.weight === criterion.weight;
  });
}
export class GradingAiService {
  private readonly run: AcademicFeatureContext['run'];
  private readonly gradingContext: GradingService['gradingContext'];
  private readonly savePrivateGrading: GradingService['savePrivateGrading'];
  private readonly ports: AcademicFeatureContext['ports'];
  constructor(context: Pick<AcademicFeatureContext, 'run' | 'ports'>, dependencies: Pick<GradingService, 'gradingContext' | 'savePrivateGrading'>, private readonly repository: GradingAiRepository) {
    this.run = context.run.bind(context); this.ports = context.ports; this.gradingContext = dependencies.gradingContext; this.savePrivateGrading = dependencies.savePrivateGrading;
  }
  /** AU-1: sin interruptor por aula. Un trabajo sigue vigente mientras el epoch del aula no cambie y el aula esté activa. */
  private view(context: GradingContext, job: Job) {
    const current = context.room.ai_grading_epoch === job.epoch && !context.room.archived_at;
    return { id: job.id, state: current ? job.state : 'STALE', snapshotHash: current ? job.snapshot_hash : null,
      proposal: current && job.state === 'READY' ? job.proposal : null, error: job.error_code };
  }
  getGradingAi(request: RequestContext, classroomId: string, attemptId: string) {
    return this.run(request, false, async (tx, actor) => {
      const context = await this.gradingContext(tx, actor, classroomId, attemptId, false);
      const job = await jobById(this.repository, tx, classroomId, attemptId);
      if (!job || job.owner_id !== actor.id) return null;
      return this.view(context, job);
    });
  }
  /**
   * AU-1 y AT-16: «Corregir con Foxy» a pedido. Una propuesta vigente por entrega a la vez; el mismo requestId devuelve el
   * mismo trabajo. Sin saldo mensual no se crea; el costo se reserva y se liquida en la cola contra el saldo del docente.
   */
  requestGradingAi(request: RequestContext, classroomId: string, attemptId: string, input: unknown) {
    const body = parseRequest(input);
    return this.run(request, true, async (tx, actor) => {
      // Escribir bloquea la entrega: dos pedidos a la vez sobre ella se ordenan.
      const context = await this.gradingContext(tx, actor, classroomId, attemptId, true);
      const [repeated] = await this.repository.jobByRequest(tx, { ownerId: actor.id, requestId: body.requestId });
      if (repeated) return repeated.attempt_id === attemptId && repeated.classroom_id === classroomId ? this.view(context, repeated) : fail('CONFLICT');
      if (context.room.revision.toString() !== body.revision || context.grade?.is_published
        || context.activity.grading_mode === 'UNGRADED') return fail('CONFLICT');
      if (this.ports.gradingAiAvailable !== true) return fail('SERVICE_UNAVAILABLE');
      const latest = await jobById(this.repository, tx, classroomId, attemptId);
      if (latest && latest.owner_id === actor.id) {
        const shown = this.view(context, latest);
        if (['QUEUED', 'RUNNING', 'READY'].includes(shown.state)) return shown;
      }
      // P3: sin saldo no se crea el trabajo, y el FAILED trae el saldo y la renovación (no el costo, que no se conoce).
      const quota = await this.repository.exhaustedMonthlyBudget(tx, actor.id);
      if (quota) return { id: null, state: 'FAILED', snapshotHash: null, proposal: null, error: 'AI_MONTHLY_BUDGET_EXCEEDED', quota };
      const [created] = await this.repository.request(tx, { classroomId, activityId: context.activity.id, attemptId,
        ownerId: actor.id, requestId: body.requestId });
      return created ? this.view(context, created) : fail('CONFLICT');
    });
  }
  applyGradingAi(request: RequestContext, classroomId: string, attemptId: string, jobId: string, input: unknown) {
    const body = parseApply(input); if (!uuid(jobId)) return fail('INVALID_INPUT');
    return this.run(request, true, async (tx, actor) => {
      const context = await this.gradingContext(tx, actor, classroomId, attemptId, true);
      const job = await jobById(this.repository, tx, classroomId, attemptId, jobId);
      if (!job || job.owner_id !== actor.id) return fail('FORBIDDEN');
      const hash = this.repository.bodyHash(body);
      if (job.state === 'APPLIED') {
        if (job.apply_request_id !== body.requestId || job.apply_input_hash !== hash) return fail('CONFLICT');
        return { applied: true };
      }
      if (job.state !== 'READY' || context.room.ai_grading_epoch !== job.epoch
        || context.grade?.is_published || context.room.revision.toString() !== body.revision || job.snapshot_hash !== body.snapshotHash) return fail('CONFLICT');
      let snapshot: NonNullable<Awaited<ReturnType<GradingAiRepository['currentSnapshot']>>['snapshot']>;
      try { const current = await this.repository.currentSnapshot(tx, { id: job.id, ownerId: actor.id, classroomId,
        activityId: job.activity_id, attemptId, leaseNonce: '' }, {}, false, true);
        if (!current.snapshot || current.fingerprint !== job.snapshot_hash) return fail('CONFLICT'); snapshot = current.snapshot; }
      catch { return fail('CONFLICT'); }
      let proposal: GradingAiProposal;
      try { proposal = validateGradingAiProposal(body.proposal, snapshot.spec); } catch { return fail('INVALID_INPUT'); }
      // 14b: los niveles se guardan sólo si la rúbrica congelada en el pedido es la que va a usar la corrección.
      const marks = proposalRubricMarks(proposal);
      if (marks.length && !sameRubric(snapshot.criteria ?? null, context.grade?.rubric_snapshot ?? context.activity.evaluation_rubric ?? null))
        return fail('CONFLICT');
      const fields = privateGradingInput({ revision: body.revision, overallGrade: proposal.overallGrade,
        overallFeedback: proposal.overallFeedback, questions: proposal.questions.map(q => ({
          questionId: snapshot.references.questions[q.ref], points: q.points, feedback: q.feedback })),
        ...(marks.length ? { rubricMarks: marks } : {}) });
      await this.savePrivateGrading(tx, actor, classroomId, context, fields);
      const updated = await this.repository.apply(tx, { jobId: job.id, requestId: body.requestId, inputHash: hash });
      if (updated.length !== 1) return fail('CONFLICT');
      return { applied: true };
    });
  }
  discardGradingAi(request: RequestContext, classroomId: string, attemptId: string, jobId: string, input: unknown) {
    const body = parseRequest(input); if (!uuid(jobId)) return fail('INVALID_INPUT');
    return this.run(request, true, async (tx, actor) => {
      const context = await this.gradingContext(tx, actor, classroomId, attemptId, true);
      const job = await jobById(this.repository, tx, classroomId, attemptId, jobId);
      if (!job || job.owner_id !== actor.id) return fail('FORBIDDEN');
      const hash = this.repository.bodyHash(body);
      if (job.state === 'DISCARDED') {
        if (job.apply_request_id !== body.requestId || job.apply_input_hash !== hash) return fail('CONFLICT');
        return { discarded: true };
      }
      if (job.state !== 'READY' || context.room.revision.toString() !== body.revision
        || context.room.ai_grading_epoch !== job.epoch || context.grade?.is_published) return fail('CONFLICT');
      await this.repository.discard(tx, { jobId: job.id, requestId: body.requestId, inputHash: hash });
      return { discarded: true };
    });
  }
}

export interface GradingAiRepository {
 bodyHash(body: unknown): string;
 currentSnapshot(tx: Transaction, job: {id:string;ownerId:string;classroomId:string;activityId:string;attemptId:string;leaseNonce:string}, texts: Record<string,string>, listOnly:boolean, fenceOnly:boolean): Promise<{fingerprint?:string;snapshot?:{spec:GradingAiSpec;references:{questions:Record<string,string>};criteria?:EvaluationRubric|null} | null}>;
job(tx: Transaction, input: { classroomId: string; attemptId: string; jobId: string | null }):Promise<(Job)[]>;
apply(tx: Transaction, input: { jobId: string; requestId: string; inputHash: string }):Promise<({ id: string })[]>;
discard(tx: Transaction, input: { jobId: string; requestId: string; inputHash: string }):Promise<({ id: string })[]>;
jobByRequest(tx: Transaction, input: { ownerId: string; requestId: string }): Promise<Job[]>;
/** The balance when nothing is left this month (P3), or null while some remains. */
exhaustedMonthlyBudget(tx: Transaction, ownerId: string): Promise<AiMonthlyQuotaExhausted | null>;
request(tx: Transaction, input: { classroomId: string; activityId: string; attemptId: string; ownerId: string; requestId: string }): Promise<Job[]>;
}
