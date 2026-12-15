import type { StudentProgress, StudentSnapshot } from '../../student-analysis/public.ts';
import type { AcademicFeatureContext } from '../../../classrooms/public.ts';
import { completion, gradeMean, meanScore, performance, taughtProgress, topicHighlights, type TopicLink } from '../../domain/progress-calculation.ts';
import { roundHalfUp } from '../../domain/scoring.ts';
import { fail, uuid, isClassroomTeacher } from '../../../classrooms/public.ts';
import type { Transaction } from '../../../classrooms/public.ts';
import type { RequestContext } from '../../../../../../../src/core/contracts/request-context.ts';
import type { AiMonthlyQuotaExhausted } from '../../../../../../../src/core/contracts/ai-quota.ts';
import { sharedStudyGroup } from '../../domain/shared-study-signal.ts';
import type { ReadSharedStudy } from './teacher-support.ts';

interface ProgressStudent { studentId: string; firstName: string; lastName: string; currentMember: boolean }
interface ProgressActivity {
  studentId: string; id: string; title: string; type: string; gradingMode?: string; expected: boolean;
  firstSubmission: { id: string; number: number; submittedAt: string; appliedDeadlineAt: string | null; late: boolean } | null;
  pendingResubmission: boolean; grade: string | null; confirmedAttempts: number;
  publishedAttemptId?: string | null;
  review?: { attemptId: string; state: 'pending' | 'saved' | 'published' } | null;
}

/** Read persisted academic facts under the same classroom lock as their writers. GET never assigns work. */
export class ProgressService {
  private readonly run: AcademicFeatureContext['run'];
  private readonly classroom: AcademicFeatureContext['classroom'];
  private readonly ports: AcademicFeatureContext['ports'];
  constructor(context: Pick<AcademicFeatureContext, 'run' | 'classroom' | 'ports'>, private readonly repository: ProgressRepository) {
    this.run = context.run.bind(context); this.classroom = context.classroom.bind(context); this.ports = context.ports;
  }
  private async progressRows(tx: Transaction, classroomId: string, studentId: string | null) {
    return this.repository.progressRows(tx, { classroomId: classroomId, studentId: studentId });
  }

  private studentProgress(student: ProgressStudent, activities: ProgressActivity[], includeReview = false) {
    const expected = activities.filter(row => row.expected), delivered = expected.filter(row => row.firstSubmission !== null);
    return { ...student,
      completion: completion(expected.length, delivered.length, delivered.filter(row => !row.firstSubmission!.late).length,
        delivered.filter(row => row.firstSubmission!.late).length, delivered.filter(row => row.pendingResubmission).length),
      performance: performance(activities.flatMap(row => row.grade === null ? [] : [row.grade])),
      activities: activities.map(({ studentId: _studentId, review, ...row }) => includeReview ? { ...row, review: review ?? null } : row) };
  }

  async progressView(tx: Transaction, roomId: string, selected: string | null, includeReview = false) {
    const students = await this.repository.students(tx, { classroomId: roomId, studentId: selected });
    if (selected && students.length !== 1) return fail('FORBIDDEN');
    const rows = await this.progressRows(tx, roomId, selected);
    const byStudent = new Map<string, ProgressActivity[]>();
    for (const row of rows) {
      const activities = byStudent.get(row.studentId) ?? [];
      activities.push(row);
      byStudent.set(row.studentId, activities);
    }
    const topics = await this.repository.topics(tx, { classroomId: roomId });
    const units = await this.repository.units(tx, { classroomId: roomId });
    const plan = { ...taughtProgress(topics[0].total, topics[0].taught), units };
    const summaries = students.map(student => this.studentProgress(student, byStudent.get(student.studentId) ?? [], includeReview));
    if (selected) return { ...summaries[0], plan };
    const individualMeans = students.flatMap(student => {
      const mean = gradeMean((byStudent.get(student.studentId) ?? []).flatMap(row => row.grade === null ? [] : [row.grade]));
      return mean === null ? [] : [mean];
    });
    const average = meanScore(individualMeans), expected = summaries.reduce((sum, row) => sum + row.completion.expected, 0);
    const total = (field: 'delivered' | 'onTime' | 'late' | 'pendingResubmissions') => summaries.reduce((sum, row) => sum + row.completion[field], 0);
    return { studentCount: students.length, students: summaries,
      completion: completion(expected, total('delivered'), total('onTime'), total('late'), total('pendingResubmissions')),
      performance: { gradedStudents: individualMeans.length, average: average === null ? null : roundHalfUp(average) }, plan };
  }

  getProgress(request: RequestContext, classroomId: string) {
    return this.run(request, false, async (tx, actor) => {
      const room = await this.classroom(tx, actor, classroomId), teacher = isClassroomTeacher(room, actor.id);
      const view = await this.progressView(tx, classroomId, teacher ? null : actor.id, teacher);
      // D5: «Temas que le cuestan al grupo», sólo para el docente y con tres estudiantes o más que comparten.
      const studyGroup = teacher && this.repository.sharedStudy
        ? sharedStudyGroup(await this.repository.sharedStudy(tx, { teacherId: actor.id, classroomIds: [classroomId] }, new Date())) : null;
      // AU-14: el estudiante ve, de sus notas publicadas, los temas que mejor le salen y los que conviene reforzar.
      const topics = teacher ? null : topicHighlights((view as { activities: { id: string; grade: string | null }[] }).activities,
        await this.repository.activityTopics(tx, { classroomId }));
      return { scope: teacher ? 'classroom' as const : 'self' as const, revision: room.revision.toString(), archived: !!room.archived_at,
        ...view, ...(teacher ? { studyGroup } : { topics }) };
    });
  }

  getStudentProgress(request: RequestContext, classroomId: string, studentId: string) {
    if (!uuid(studentId)) return fail('FORBIDDEN');
    return this.run(request, false, async (tx, actor) => {
      const room = await this.classroom(tx, actor, classroomId, false, true);
      return { scope: 'member' as const, revision: room.revision.toString(), archived: !!room.archived_at,
        ...await this.progressView(tx, classroomId, studentId, true) };
    });
  }
  getStudentAiReport(request: RequestContext, classroomId: string, studentId: string) {
    return this.studentAiReport(request, classroomId, studentId, false);
  }
  /** AU-10: «Pedir lectura». Sólo el docente de un aula activa; con saldo, la encola y devuelve el mismo estado que la lectura. */
  requestStudentAiReport(request: RequestContext, classroomId: string, studentId: string) {
    return this.studentAiReport(request, classroomId, studentId, true);
  }
  private studentAiReport(request: RequestContext, classroomId: string, studentId: string, ask: boolean) {
    if (!uuid(studentId)) return fail('FORBIDDEN');
    return this.run(request, ask, async (tx, actor) => {
      // Pedir escribe: el aula tiene que estar activa (un aula archivada responde CONFLICT, como toda escritura).
      await this.classroom(tx, actor, classroomId, ask, true);
      const [member] = await this.repository.member(tx, { classroomId: classroomId, studentId: studentId });
      if (!member) return fail('FORBIDDEN');
      const empty = (state: string) => ({ state, report: null, generatedAt: null, evidenceHash: null, error: null });
      if (this.ports.studentAiEnabled === false) return empty('DISABLED');
      const progress = await this.progressView(tx, classroomId, studentId) as StudentProgress;
      const snapshot = this.repository.studentSnapshot(progress);
      if (!snapshot) return empty('INSUFFICIENT_EVIDENCE');
      const digest = snapshot.hash;
      if (ask) {
        // P3: sin saldo no se encola, y el FAILED trae el saldo y la renovación.
        const quota = await this.repository.requestReport(tx, { enrollmentId: member.id, classroomId, ownerId: actor.id, evidenceHash: digest,
          references: snapshot.references });
        if (quota) return { ...empty('FAILED'), evidenceHash: digest, error: 'AI_MONTHLY_BUDGET_EXCEEDED', quota };
      }
      const [record] = await this.repository.report(tx, { enrollmentId: member.id, evidenceHash: digest });
      if (record?.state === 'READY') {
        const evidenceReferences = this.repository.displayReferences(snapshot, record.reference_map, progress);
        if (!evidenceReferences) return { ...empty('STALE'), evidenceHash: digest };
        return { state: record.state, report: record.report, generatedAt: record.updated_at.toISOString(),
          evidenceHash: digest, error: null, evidenceReferences };
      }
      if (!record || record.state === 'STALE') {
        // Sin pedido para esta evidencia: se ofrece pedirla y la última lectura generada se sigue mostrando, como desactualizada.
        const [previous] = await this.repository.latestReady(tx, { enrollmentId: member.id });
        return previous ? { state: 'STALE', report: previous.report, generatedAt: previous.updated_at.toISOString(), evidenceHash: digest,
          error: null } : { ...empty('AVAILABLE'), evidenceHash: digest };
      }
      const state = record.state === 'QUEUED' ? 'PENDING' : record.state;
      return { state, report: null, generatedAt: null, evidenceHash: digest, error: record.state === 'FAILED' ? record.error_code : null };
    });
  }
}

export interface ProgressRepository {
 studentSnapshot: (progress: StudentProgress) => StudentSnapshot | null;
 displayReferences: (snapshot: StudentSnapshot, stored: unknown, progress: StudentProgress) => {ref: string; title: string | undefined}[] | null;
 progressRows(tx: Transaction, input: { classroomId: string; studentId: string | null }): Promise<(ProgressActivity)[]>;
 students(tx: Transaction, input: { classroomId: string; studentId: string | null }): Promise<(ProgressStudent)[]>;
 topics(tx: Transaction, input: { classroomId: string }): Promise<({ total: number; taught: number })[]>;
 units(tx: Transaction, input: { classroomId: string }): Promise<({ id: string; name: string; total: number; taught: number })[]>;
 activityTopics(tx: Transaction, input: { classroomId: string }): Promise<TopicLink[]>;
 member(tx: Transaction, input: { classroomId: string; studentId: string }): Promise<({ id: string })[]>;
 /** D5: lo que los estudiantes comparten de su estudio; sin él, no hay vista del grupo. */
 sharedStudy?: ReadSharedStudy;
 latestReady(tx: Transaction, input: { enrollmentId: string }): Promise<({ report: unknown; updated_at: Date })[]>;
 requestReport(tx: Transaction, input: { enrollmentId: string; classroomId: string; ownerId: string; evidenceHash: string; references: unknown }): Promise<AiMonthlyQuotaExhausted | null>;
 report(tx: Transaction, input: { enrollmentId: string; evidenceHash: string }): Promise<({ state: string; report: unknown; updated_at: Date; error_code: string | null; reference_map: unknown })[]>;
}
