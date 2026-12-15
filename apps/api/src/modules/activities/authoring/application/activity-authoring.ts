import type { AuthoringRepository } from './authoring-repository.ts';
import type { AuthoringOperations } from './authoring-operations.ts';
import type { RevisionPort, AcademicFeatureContext } from '../../../classrooms/public.ts';
import type { ClassroomFileOperations } from '../../../materials/public.ts';
import { isVerifiedRead, isClassroomTeacher } from '../../../classrooms/public.ts';
import { revision } from '../../../classrooms/public.ts';
import { fail, object, text, uuid } from '../../../classrooms/public.ts';
import { cutListPage, readListPosition, type ListCursorCodec, type ListPageQuery } from '../../../../../../../src/core/domain/shared/page.ts';
import { activityOperation, activityPayload, activityType, exactActivityObject, gradingMode, type ActivityPayload, type ActivityType } from '../../domain/activity-policy.ts';
import { relatedTopicList } from '../../domain/topic-selection.ts';
import { deadlineChoices, resolveDeadline } from '../../domain/activity-time.ts';
import { requireReady } from '../../../files/public.ts';
import type { Transaction } from '../../../classrooms/public.ts';
import { activityTopics } from '../../domain/topic-selection.ts';
import type { ActivityRow } from './authoring-records.ts';
export type { ActivityRow } from './authoring-records.ts';
import { studentActivityState } from '../../domain/activity-list-state.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';

type Room = Awaited<ReturnType<AcademicFeatureContext['classroom']>>;

/** All authoring and future attempt-start operations serialize on the existing classroom lock. */
export class ActivityAuthoringService {
  private readonly run: AcademicFeatureContext['run'];
  private readonly classroom: AcademicFeatureContext['classroom'];
  private readonly ports: AcademicFeatureContext['ports'];
  private readonly readyClassroomFile: ClassroomFileOperations['readyClassroomFile'];
  private readonly advanceRevision: RevisionPort;
  private readonly cursors?: ListCursorCodec;
  private readonly studentActivityView: (tx: Transaction, row: ActivityRow, zone: string, studentId: string, archived?: boolean) => ReturnType<ActivityAuthoringService['activityView']>;
  constructor(context: Pick<AcademicFeatureContext, 'run' | 'classroom' | 'ports'>, dependencies: Pick<ClassroomFileOperations, 'readyClassroomFile'> & { advanceRevision: RevisionPort; studentActivityView: ActivityAuthoringService['studentActivityView'];
    /** P4: signs the cursor of `?limit&cursor`; without it the list cannot be paged. */
    cursors?: ListCursorCodec }, private readonly repository: AuthoringRepository, private readonly operations: AuthoringOperations) {
    this.run = context.run.bind(context); this.classroom = context.classroom.bind(context); this.ports = context.ports;
    this.readyClassroomFile = dependencies.readyClassroomFile; this.advanceRevision = dependencies.advanceRevision;
    this.studentActivityView = dependencies.studentActivityView; this.cursors = dependencies.cursors;
  }
  async activity(tx: Transaction, classroomId: string, id: string): Promise<ActivityRow> {
    if (!uuid(id)) return fail('FORBIDDEN');
    const [row] = await this.repository.findActivity(tx, { activityId: id, classroomId, lock: isVerifiedRead(tx) ? 'share' : 'update' });
    if (!row) return fail('FORBIDDEN');
    return row;
  }

  /** Without `page` every activity, as always; with it one page and its `nextCursor` (P4). */
  listActivities(request: RequestContext, classroomId: string, page: ListPageQuery | null = null) {
    return this.run(request, false, async (tx, actor) => {
      const room = await this.classroom(tx, actor, classroomId);
      const teacher = isClassroomTeacher(room, actor.id);
      const cursors = this.cursors, scope = [actor.id, classroomId, teacher], invalid = (): never => fail('INVALID_INPUT');
      if (page && !cursors) return invalid();
      const after = page?.cursor ? readListPosition(cursors!, page.cursor, scope, invalid) : null;
      const read = await this.repository.listActivities(tx, { classroomId, includeDrafts: teacher, ...(page ? { page: { limit: page.limit + 1, after } } : {}) });
      const cut = page ? cutListPage(cursors!, scope, read, page.limit) : { rows: read, nextCursor: null }, rows = cut.rows;
      const pending = teacher ? await this.repository.listPendingReviews(tx, { classroomId }) : [];
      const pendingByActivity = new Map(pending.map(item => [item.activity_id,item.count]));
      const own = teacher ? [] : await this.repository.listStudentActivityStates(tx, { classroomId, studentId: actor.id });
      const ownByActivity=new Map(own.map(item=>[item.activity_id,item]));
      const result = { revision: room.revision.toString(), activities: await Promise.all(rows.map(async row => ({ ...this.activitySummary(row, room.timezone),
        ...(teacher ? {pendingReviewCount:pendingByActivity.get(row.id) ?? 0} : {}),
        ...(!teacher ? {studentState:studentActivityState(row,ownByActivity.get(row.id),actor.now)} : {}),
        ...await this.operations.readActivityTopicScope(tx, row.id, row.unit_id, row.topic_id) }))) };
      return page ? { ...result, nextCursor: cut.nextCursor } : result;
    });
  }

  activityDetail(request: RequestContext, classroomId: string, id: string, preview = false) {
    return this.run(request, false, async (tx, actor) => {
      const room = await this.classroom(tx, actor, classroomId, false, preview);
      const row = await this.activity(tx, classroomId, id), teacher = isClassroomTeacher(room, actor.id);
      if (!teacher && row.status !== 'PUBLISHED') return fail('FORBIDDEN');
      return { revision: room.revision.toString(), preview: teacher, activity: teacher
        ? await this.activityView(tx, row, room.timezone, true)
        : await this.studentActivityView(tx, row, room.timezone, actor.id, room.archived_at !== null) };
    });
  }

  activityDeadlineChoices(request: RequestContext, classroomId: string, input: unknown) {
    const body = exactActivityObject(input, ['local']);
    return this.run(request, false, async (tx, actor) => {
      const room = await this.classroom(tx, actor, classroomId, false, true);
      return deadlineChoices(room.timezone, body.local);
    });
  }

  /**
   * AU-5 desde el plan (5d.3): deja relacionadas con el tema exactamente estas actividades, de cualquier unidad. Relacionar
   * suma el tema al final de los temas de la actividad; quitar lo saca. El tema donde nace (el primero) no se toca.
   */
  private relateTopic(request: RequestContext, classroomId: string, expected: string, topicId: string, activityIds: string[]) {
    const id = topicId.toLowerCase(), picked = new Set(activityIds.map(item => item.toLowerCase()));
    return this.run(request, true, async (tx, actor) => {
      const room = await this.classroom(tx, actor, classroomId, true, true);
      if (room.revision.toString() !== expected) return fail('CONFLICT');
      await this.operations.resolveActivityTopics(tx, classroomId, { unitId: null, unitIds: [], topicIds: [id] }, true);
      const rows = await this.repository.lockTopicActivities(tx, { classroomId, topicId: id, activityIds: [...picked] });
      if (rows.filter(row => picked.has(row.id)).length !== picked.size) return fail('FORBIDDEN');
      for (const row of rows) {
        const topics = (await this.operations.readActivityTopicScope(tx, row.id, row.unit_id, row.topic_id)).topicIds;
        const next = relatedTopicList(topics, id, picked.has(row.id));
        if (!next) continue;
        const scope = await this.operations.resolveActivityTopics(tx, classroomId, { unitId: null, unitIds: [], topicIds: next }, false);
        if (!topics.length) await this.repository.updateMetadata(tx, { activityId: row.id, title: row.title, unitId: scope.unitId, topicId: id, now: actor.now });
        await this.operations.replaceActivityTopics(tx, row.id, classroomId, scope.topics);
      }
      return this.advanceRevision(tx, classroomId, room.revision);
    });
  }

  changeActivities(request: RequestContext, classroomId: string, input: unknown) {
    const body = exactActivityObject(input, ['revision', 'operation']), expected = revision(body.revision);
    const op = activityOperation(body.operation);
    if (op.action === 'relateTopic') return this.relateTopic(request, classroomId, expected, op.topicId as string, op.activityIds as string[]);
    return this.run(request, true, async (tx, actor) => {
      const room = await this.classroom(tx, actor, classroomId, true, true);
      if (room.revision.toString() !== expected) return fail('CONFLICT');
      let id: string;
      if (op.action === 'create') {
        id = this.operations.randomUUID();
        await this.repository.createDraft(tx, { activityId: id, now: actor.now, classroomId, type: activityType(op.type),
          gradingMode: Object.hasOwn(op, 'gradingMode') ? gradingMode(op.gradingMode) : 'GRADE' });
      } else {
        id = op.id;
        const row = await this.activity(tx, classroomId, id);
        if (op.action === 'metadata') {
          const title = text(op.title, 200, row.status === 'PUBLISHED') || null;
          const selection = activityTopics(op, row.status === 'PUBLISHED');
          const scope = await this.operations.resolveActivityTopics(tx, classroomId, selection, row.status === 'PUBLISHED');
          await this.repository.updateMetadata(tx, { activityId: id, title, unitId: scope.unitId, topicId: scope.topics[0]?.id ?? null, now: actor.now });
          await this.operations.replaceActivityTopics(tx, id, classroomId, scope.topics);
        } else if (op.action === 'deadline') {
          if (typeof op.allowLate !== 'boolean') return fail('INVALID_INPUT');
          const deadline = resolveDeadline(room.timezone, op.deadline);
          this.checkDeadlineChange(row, deadline, op.allowLate);
          await this.repository.updateDeadline(tx, { activityId: id, deadline, allowLate: op.allowLate, now: actor.now });
          if (row.status === 'PUBLISHED' && this.operations.deadlineChanged(row.deadline_at, deadline, row.allow_late_submissions, op.allowLate))
            await this.operations.activityEvent(tx, classroomId, id, 'ACTIVITY_DEADLINE_CHANGED');
        } else if (op.action === 'save') await this.saveContent(tx, request, room, row, op.payload, actor.now);
        else if (op.action === 'publish') await this.publish(tx, request, room, row, actor.now);
        else if (op.action === 'gradingMode') await this.changeGradingMode(tx, row, op.gradingMode, actor.now);
        else if (op.action === 'withdraw') {
          if (row.first_started_at || row.status !== 'PUBLISHED') return fail('CONFLICT');
          await this.repository.withdrawActivity(tx, { activityId: id, now: actor.now });
        } else return fail('INVALID_INPUT');
      }
      return { ...await this.advanceRevision(tx, classroomId, room.revision), id };
    });
  }

  private async saveContent(tx: Transaction, request: RequestContext, room: Room, row: ActivityRow, input: unknown, now: Date) {
    const id = row.id, classroomId = row.classroom_id, body = input as Record<string, unknown>;
    // Reject all content saves after participation, even an apparently identical payload.
    // Metadata and deadline have separate, narrower commands and never rebuild question identities.
    if (row.first_started_at) return fail('CONFLICT');
    const payload = activityPayload(body, row.type, row.status === 'PUBLISHED');
    const rubric = Object.hasOwn(body, 'evaluationRubric') ? payload.evaluationRubric ?? [] : row.evaluation_rubric ?? [];
    if (row.status === 'PUBLISHED' && (payload.gradingMode ?? row.grading_mode) === 'RUBRIC' && !rubric.length) return fail('INVALID_INPUT');
    const deadline = resolveDeadline(room.timezone, payload.deadline);
    const scope = await this.operations.resolveActivityTopics(tx, classroomId, payload, row.status === 'PUBLISHED');
    await this.validateLinks(tx, request, row, payload);
    await this.repository.saveContent(tx, { activityId: id, title: payload.title, unitId: scope.unitId, topicId: scope.topics[0]?.id ?? null,
      instructions: payload.instructions, attachmentRequired: payload.attachmentRequired, deadline, allowLate: payload.allowLate, now: now,
      aiGradingRubric: Object.hasOwn(body, 'aiGradingRubric') ? payload.aiGradingRubric : null,
      evaluationRubric: Object.hasOwn(body, 'evaluationRubric') ? JSON.stringify(payload.evaluationRubric) : null,
      hasObjective: Object.hasOwn(body, 'objective'), objective: payload.objective ?? null,
      hasTeacherComment: Object.hasOwn(body, 'teacherComment'), teacherComment: payload.teacherComment ?? null,
      hasTeacherBrief: Object.hasOwn(body, 'teacherBrief'), teacherBrief: payload.teacherBrief ?? null,
      gradingMode: payload.gradingMode ?? null });
    await this.operations.replaceActivityTopics(tx, id, classroomId, scope.topics);
    await this.operations.replaceActivityContent(tx, row, payload);
    if (row.status === 'PUBLISHED' && this.operations.deadlineChanged(row.deadline_at, deadline, row.allow_late_submissions, payload.allowLate))
      await this.operations.activityEvent(tx, classroomId, id, 'ACTIVITY_DEADLINE_CHANGED');
  }

  private async publish(tx: Transaction, request: RequestContext, room: Room, row: ActivityRow, now: Date) {
    const id = row.id, classroomId = row.classroom_id;
    if (row.first_started_at || row.status === 'PUBLISHED') return fail('CONFLICT');
    const view = await this.activityView(tx, row, room.timezone, true);
    const payload = activityPayload({ title: view.title ?? '', unitIds: [], topicIds: view.topicIds,
      instructions: view.instructions ?? '', attachmentRequired: view.attachmentRequired,
      instructionFileIds: view.instructionFiles.map(f => f.id), materialIds: view.materials.map(m => m.id),
      questions: view.questions.map(q => ({ type: q.type, prompt: q.prompt, points: q.points, scoringRule: q.scoringRule,
        options: q.options.map(o => ({ text: o.text, correct: o.correct })) })),
      deadline: null, allowLate: view.allowLate, evaluationRubric: view.evaluationRubric }, row.type, true);
    // Con rúbrica, la rúbrica es obligatoria al publicar; con nota o sin nota, no (AT-12).
    if (row.grading_mode === 'RUBRIC' && !view.evaluationRubric.length) return fail('INVALID_INPUT');
    await this.operations.resolveActivityTopics(tx, classroomId, payload, true);
    await this.validateLinks(tx, request, row, payload);
    await this.ports.validateActivityGeneration?.(tx, request, id);
    await this.repository.publishActivity(tx, { activityId: id, now: now });
    await this.operations.recordActivityEligibility(tx, classroomId, { publication: id });
    await this.operations.activityEvent(tx, classroomId, id, 'ACTIVITY_PUBLISHED');
  }

  private async changeGradingMode(tx: Transaction, row: ActivityRow, value: unknown, now: Date) {
    const id = row.id;
    // «Cómo se corrige» se cambia hasta la primera entrega; después queda fijo (AT-12). Una actividad publicada
    // sólo pasa a «con rúbrica» si ya tiene rúbrica.
    if (row.status === 'WITHDRAWN') return fail('CONFLICT');
    const mode = gradingMode(value);
    const [state] = await this.repository.hasSubmission(tx, { activityId: id });
    if (state?.submitted) return fail('CONFLICT');
    if (mode === 'RUBRIC' && row.status === 'PUBLISHED' && !(row.evaluation_rubric ?? []).length) return fail('INVALID_INPUT');
    await this.repository.updateGradingMode(tx, { activityId: id, gradingMode: mode, now });
  }

  protected checkDeadlineChange(row: ActivityRow, deadline: Date | null, allowLate: boolean) {
    if (!row.first_started_at) return;
    if (row.deadline_at === null ? deadline !== null : deadline === null || deadline.getTime() < row.deadline_at.getTime()) return fail('CONFLICT');
    if (row.allow_late_submissions && !allowLate) return fail('CONFLICT');
  }

  private async validateLinks(tx: Transaction, request: RequestContext, row: ActivityRow, payload: ActivityPayload) {
    for (const id of payload.instructionFileIds) {
      const file = await this.ports.files.load(tx, id);
      if (file.classroom_id !== row.classroom_id || file.classroom_draft_id !== null || file.purpose !== 'instructions'
        || file.target_id !== row.id) return fail('FORBIDDEN');
      const current = await this.ports.files.loadAuthorized(tx, request, id, 'read');
      requireReady(current);
      if (!['pdf', 'docx'].includes(current.extension) || current.blob_deleted_at) return fail('CONFLICT');
    }
    for (const id of payload.materialIds) {
      const [material] = await this.repository.findMaterial(tx, { materialId: id, classroomId: row.classroom_id });
      if (!material) return fail('FORBIDDEN');
      if (material.deleted_at) return fail('CONFLICT');
      await this.readyClassroomFile(tx, request, row.classroom_id, material.file_id, 'material');
    }
  }

  activitySummary(row: ActivityRow, zone: string) {
    return { id: row.id, type: row.type, title: row.title, unitId: row.unit_id, topicId: row.topic_id, topicIds: row.topic_id ? [row.topic_id] : [],
      status: row.status, publishedAt: row.published_at, deadlineAt: row.deadline_at, allowLate: row.allow_late_submissions,
      locked: row.first_started_at !== null, gradingMode: row.grading_mode, zone };
  }

  async activityView(tx: Transaction, row: ActivityRow, zone: string, teacher: boolean) {
    const questions = await this.repository.listQuestions(tx, { activityId: row.id });
    const options = await this.repository.listQuestionOptions(tx, { activityId: row.id });
    const instructionFiles = await this.repository.listInstructionFiles(tx, { activityId: row.id });
    const materials = await this.repository.listMaterials(tx, { activityId: row.id });
    // Explicit DTO construction: never spread SQL rows or expose answer keys/private grade/editor state to students.
    // El docente ve si «Cómo se corrige» ya quedó fijo por una entrega (AT-12).
    const fixed = teacher ? (await this.repository.hasSubmission(tx, { activityId: row.id }))[0]?.submitted === true : false;
    return { ...this.activitySummary(row, zone), evaluationRubric: row.evaluation_rubric ?? [], ...(teacher ? { aiGradingRubric: row.ai_grading_rubric ?? '', teacherBrief: row.teacher_brief ?? null, gradingModeLocked: fixed } : {}), ...await this.operations.readActivityTopicScope(tx, row.id, row.unit_id, row.topic_id), objective: row.objective ?? null, teacherComment: row.teacher_comment ?? null, instructions: row.instructions_text, attachmentRequired: row.attachments_required,
      instructionFiles, materials, questions: questions.map(q => ({ id: q.id, type: q.type, prompt: q.prompt, points: q.points,
        ...(teacher ? { scoringRule: q.scoringRule } : {}), options: options.filter(o => o.question_id === q.id)
          .map(o => ({ id: o.id, text: o.text, ...(teacher ? { correct: o.correct } : {}) })) })) };
  }
}
