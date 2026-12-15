import type { ProgressRepository } from '../application/progress.ts';
import { exhaustedAiMonthlyBudget } from '../../../../platform/ai/monthly-budget.ts';
export const repository: Omit<ProgressRepository, 'studentSnapshot' | 'displayReferences'> = {


 progressRows(tx, input) {return tx.query<Awaited<ReturnType<ProgressRepository['progressRows']>>[number]>(`SELECT e.student_id AS "studentId",a.id,a.title,a.type::text,a.grading_mode::text AS "gradingMode",sa.is_expected AS expected,
      CASE WHEN first.id IS NULL THEN NULL ELSE jsonb_build_object('id',first.id,'number',first.attempt_number,
        'submittedAt',first.submitted_at,'appliedDeadlineAt',first.applied_deadline_at,'late',first.submitted_late) END AS "firstSubmission",
      (SELECT count(*)::int FROM attempts attempt WHERE attempt.student_activity_id=sa.id AND attempt.activity_id=a.id
        AND attempt.status='SUBMITTED') AS "confirmedAttempts",
      EXISTS(SELECT 1 FROM attempts pending WHERE pending.student_activity_id=sa.id AND pending.activity_id=a.id
        AND pending.status='DRAFT' AND pending.attempt_number>1) AS "pendingResubmission",g.final_grade::text AS grade,g.attempt_id AS "publishedAttemptId",
      CASE WHEN latest.id IS NULL THEN NULL ELSE jsonb_build_object('attemptId',latest.id,
        'state',CASE WHEN review.is_published AND review.published_at IS NOT NULL THEN 'published'
          WHEN review.id IS NOT NULL THEN 'saved' ELSE 'pending' END) END AS review
      FROM student_activities sa JOIN enrollments e ON e.id=sa.enrollment_id AND e.classroom_id=sa.classroom_id
      JOIN activities a ON a.id=sa.activity_id AND a.classroom_id=sa.classroom_id AND a.status='PUBLISHED'
      LEFT JOIN LATERAL (SELECT attempt.* FROM attempts attempt WHERE attempt.student_activity_id=sa.id
        AND attempt.activity_id=a.id AND attempt.status='SUBMITTED' ORDER BY attempt.submitted_at,attempt.attempt_number,attempt.id LIMIT 1) first ON true
      LEFT JOIN LATERAL (SELECT attempt.id FROM attempts attempt WHERE attempt.student_activity_id=sa.id
        AND attempt.activity_id=a.id AND attempt.status='SUBMITTED'
        ORDER BY attempt.attempt_number DESC,attempt.submitted_at DESC,attempt.id DESC LIMIT 1) latest ON true
      LEFT JOIN attempt_grades review ON review.attempt_id=latest.id AND review.student_activity_id=sa.id AND review.activity_id=a.id
      LEFT JOIN attempt_grades g ON g.id=sa.effective_grade_id AND g.is_published AND (g.final_grade IS NOT NULL OR g.ungraded)
        AND g.published_at IS NOT NULL AND EXISTS(SELECT 1 FROM attempts graded WHERE graded.id=g.attempt_id
          AND graded.student_activity_id=sa.id AND graded.activity_id=a.id AND graded.status='SUBMITTED')
      WHERE sa.classroom_id=$1::uuid AND (($2::uuid IS NOT NULL AND e.student_id=$2::uuid)
        OR ($2::uuid IS NULL AND EXISTS(SELECT 1 FROM membership_periods m WHERE m.enrollment_id=e.id AND m.ended_at IS NULL)))
      ORDER BY a.published_at,a.id,e.student_id`, input.classroomId, input.studentId);},
 students(tx, input) {return tx.query<Awaited<ReturnType<ProgressRepository['students']>>[number]>(`SELECT e.student_id AS "studentId",u.first_name AS "firstName",u.last_name AS "lastName",
      EXISTS(SELECT 1 FROM membership_periods m WHERE m.enrollment_id=e.id AND m.ended_at IS NULL) AS "currentMember"
      FROM enrollments e JOIN users u ON u.id=e.student_id WHERE e.classroom_id=$1::uuid
      AND (($2::uuid IS NOT NULL AND e.student_id=$2::uuid) OR ($2::uuid IS NULL
        AND EXISTS(SELECT 1 FROM membership_periods m WHERE m.enrollment_id=e.id AND m.ended_at IS NULL))) ORDER BY u.last_name,u.first_name,e.student_id`, input.classroomId, input.studentId);},
 topics(tx, input) {return tx.query<Awaited<ReturnType<ProgressRepository['topics']>>[number]>(`SELECT count(*)::int AS total,
      count(*) FILTER(WHERE status='TAUGHT')::int AS taught FROM topics WHERE classroom_id=$1::uuid`, input.classroomId);},
 units(tx, input) {return tx.query<Awaited<ReturnType<ProgressRepository['units']>>[number]>(`SELECT u.id,u.name,
      count(t.id)::int AS total,count(t.id) FILTER(WHERE t.status='TAUGHT')::int AS taught
      FROM units u LEFT JOIN topics t ON t.unit_id=u.id AND t.classroom_id=u.classroom_id
      WHERE u.classroom_id=$1::uuid GROUP BY u.id,u.name,u.position ORDER BY u.position,u.id`, input.classroomId);},
 activityTopics(tx, input) {return tx.query<Awaited<ReturnType<ProgressRepository['activityTopics']>>[number]>(`SELECT l.activity_id AS "activityId",
        t.id AS "topicId",t.name,(dense_rank() OVER (ORDER BY u.position,t.position,t.id))::int AS position
      FROM (SELECT at.activity_id,at.topic_id FROM activity_topics at WHERE at.classroom_id=$1::uuid
        UNION SELECT a.id,a.topic_id FROM activities a WHERE a.classroom_id=$1::uuid AND a.topic_id IS NOT NULL
          AND NOT EXISTS(SELECT 1 FROM activity_topics x WHERE x.activity_id=a.id)) l
      JOIN topics t ON t.id=l.topic_id AND t.classroom_id=$1::uuid JOIN units u ON u.id=t.unit_id AND u.classroom_id=t.classroom_id
      ORDER BY position,l.activity_id`, input.classroomId);},
 member(tx, input) {return tx.query<Awaited<ReturnType<ProgressRepository['member']>>[number]>(`SELECT e.id FROM enrollments e
        JOIN membership_periods m ON m.enrollment_id=e.id AND m.ended_at IS NULL
        WHERE e.classroom_id=$1::uuid AND e.student_id=$2::uuid FOR SHARE OF e,m`, input.classroomId, input.studentId);},
 latestReady(tx, input) {return tx.query<Awaited<ReturnType<ProgressRepository['latestReady']>>[number]>(`SELECT report,updated_at FROM student_ai_reports
        WHERE enrollment_id=$1::uuid AND state='READY' ORDER BY updated_at DESC,id DESC LIMIT 1`, input.enrollmentId);},
 /** AU-10: el docente pide la lectura. Sin saldo no se encola y devuelve el saldo agotado (P3); un pedido que falló antes de llegar al proveedor se puede repetir. */
 async requestReport(tx, input) {
  const exhausted = await exhaustedAiMonthlyBudget(tx, input.ownerId);
  if (exhausted) return exhausted;
  await tx.query(`INSERT INTO student_ai_reports(id,enrollment_id,classroom_id,owner_id,evidence_hash,state,reference_map,execution_profile)
      VALUES(gen_random_uuid(),$1::uuid,$2::uuid,$3::uuid,$4,'QUEUED',$5::jsonb,(SELECT active_profiles->'analysis' FROM ai_execution_policy WHERE singleton))
      ON CONFLICT(enrollment_id,evidence_hash) DO UPDATE SET state='QUEUED',owner_id=EXCLUDED.owner_id,updated_at=clock_timestamp()
      WHERE student_ai_reports.state IN ('FAILED','STALE') AND student_ai_reports.dispatch_count=0 RETURNING id`,
  input.enrollmentId, input.classroomId, input.ownerId, input.evidenceHash, JSON.stringify(input.references));
  return null;
 },
 report(tx, input) {return tx.query<Awaited<ReturnType<ProgressRepository['report']>>[number]>(`SELECT state,report,updated_at,error_code,reference_map FROM student_ai_reports
        WHERE enrollment_id=$1::uuid AND evidence_hash=$2 ORDER BY created_at DESC,id DESC LIMIT 1`, input.enrollmentId, input.evidenceHash);},
};
