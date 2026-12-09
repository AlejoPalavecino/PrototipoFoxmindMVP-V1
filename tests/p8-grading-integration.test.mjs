import { startBrowserAttempt, openActivityOverview, openTeacherActivity, selectClassroomSection, observeAttachmentUpload, recordSafeUiResponses, watchActionResponse } from './p8-current-ui-helpers.mjs';
import { runAdmittedAction } from './helpers/browser-admission-step.mjs';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { setTimeout as delay } from 'node:timers/promises';
import { withP4IntegrationRuntime } from '../scripts/p4-integration-runtime.mjs';
import { account, api, digest } from './p4-integration-helpers.mjs';
import { classroom, openClassroom, planPdf } from './p6-integration-helpers.mjs';

async function request(page, method, path, body, headers) {
  let result = await api(page, method, path, body, headers);
  if (result.status === 429) {
    const seconds = Number(result.headers['retry-after']); assert.ok(Number.isInteger(seconds) && seconds > 0 && seconds <= 60);
    console.log(`P8 fixture honors actual Retry-After=${seconds}s once`); await delay(seconds * 1000); result = await api(page, method, path, body, headers);
  }
  return result;
}
async function ok(...args) { const result = await request(...args); assert.equal(result.status, 200, `${args[1]} ${args[2]}`); return result.body; }

async function confirmPracticalSubmission(page, classroomId, attemptId) {
  const mutationPath = `/api/v1/classrooms/${classroomId}/attempts/${attemptId}/submit-practical`;
  let submits = 0;
  const capture = request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === mutationPath) submits++;
  };
  page.on('request', capture);
  try {
    const button = page.getByRole('button', { name: 'Confirmar envío del trabajo', exact: true });
    return await runAdmittedAction({ mutationPath,
      observe: () => watchActionResponse(page, response => {
        const path = new URL(response.url()).pathname, method = response.request().method();
        return (path === '/api/v1/auth/csrf' && method === 'GET' && response.status() !== 200)
          || (path === mutationPath && method === 'POST');
      }),
      action: () => button.click(), wait: milliseconds => page.waitForTimeout(milliseconds),
      onLimited: async (_response, phase) => {
        assert.equal(phase, 'csrf', 'A rejected submit mutation must not be repeated');
        assert.equal(submits, 0, 'CSRF recovery must precede every submit request');
        await page.getByRole('region', { name: 'Archivos y entrega del trabajo práctico', exact: true })
          .getByRole('alert').filter({ hasText: /límite de intentos/i }).waitFor();
        await button.waitFor(); await expect(button).toBeEnabled({ timeout: 12000 });
      },
    });
  } finally { page.off('request', capture); }
}

test('P8 actual all-type student delivery -> teacher private correction -> reload/restart preserves safe student DTO and original records', { timeout: 330000 }, async t => {
  await withP4IntegrationRuntime(async runtime => {
    assert.deepEqual(runtime.migrations, readdirSync('prisma/migrations').filter(name => /^\d+_/.test(name)).sort());
    assert.deepEqual(runtime.migrations.filter(name => ['202610230001_agenda_events', '202610230001_classroom_ai', '202610240001_agenda_event_color', '202610250001_activity_topics', '202610250002_activity_ai'].includes(name)), [
      '202610230001_agenda_events',
      '202610230001_classroom_ai',
      '202610240001_agenda_event_color',
      '202610250001_activity_topics',
      '202610250002_activity_ai',
    ]);
    const scratch = await mkdtemp(join(tmpdir(), 'foxmind-p8-private-grading-')); console.log(`P8 retained browser evidence: ${scratch}`);
    const browser = await chromium.launch({ headless: true }), recorders = [];
    try {
      const teacher = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
      const student = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
      recorders.push(recordSafeUiResponses(teacher), recordSafeUiResponses(student));
      const errors = []; for (const page of [teacher, student]) { page.setDefaultTimeout(12000); page.on('pageerror', e => errors.push(e.message)); }
      const suffix = Date.now(); await account(teacher, runtime.origin, runtime.inbox, `p8-teacher-${suffix}@example.test`, undefined, "teacher");
      await account(student, runtime.origin, runtime.inbox, `p8-student-${suffix}@example.test`, undefined, "student");
      const name = 'P8 private correction classroom', room = await classroom(teacher, student, name), detail = await ok(teacher, 'GET', `/classrooms/${room.id}`);
      const change = async operation => ok(teacher, 'POST', `/classrooms/${room.id}/activities`, { revision: (await ok(teacher, 'GET', `/classrooms/${room.id}`)).revision, operation });
      const activities = [];
      for (const type of ['QUESTIONNAIRE', 'EVALUATION', 'ASSIGNMENT']) {
        const { id } = await change({ action: 'create', type }), title = `P8 ${type}`;
        await change({ action: 'save', id, payload: { title, unitId: detail.units[0].id, topicId: detail.units[0].topics[0].id,
          instructions: 'Preserved original instructions', attachmentRequired: type === 'ASSIGNMENT', instructionFileIds: [], materialIds: [], deadline: null, allowLate: false,
          questions: type === 'ASSIGNMENT' ? [] : [{ type: 'DEVELOPMENT', prompt: 'Explain the original answer', points: '10', scoringRule: null, options: [] }] } });
        await change({ action: 'publish', id }); activities.push({ id, title, type });
      }
      const protectedHash = async () => {
        const rows = [];
        for (const table of ['activities', 'questions', 'question_options', 'student_activities', 'attempts', 'answers', 'answer_selections', 'attempt_attachments',
          'files', 'uploads', 'file_custodies', 'grade_corrections', 'notifications']) rows.push((await runtime.db.query(`SELECT to_jsonb(t) value FROM ${table} t ORDER BY to_jsonb(t)::text`)).rows);
        return digest(JSON.stringify(rows));
      };
      const gradeHash = async () => digest(JSON.stringify((await runtime.db.query('SELECT to_jsonb(t) value FROM attempt_grades t ORDER BY id')).rows));
      let failed = false;
      const check = (label, fn) => t.test(label, { skip: failed ? 'Earlier actual private-grading prerequisite failed' : false }, async () => { try { await fn(); } catch (e) { failed = true; throw e; } });
      const openStudentOverview = async activity => {
        let requests = new WeakSet(), limited = [], phase;
        const setPhase = (path, error, expected) => { requests = new WeakSet(); limited = []; phase = { path, error, expected }; };
        const observeRequest = request => { if (request.method() === 'GET' && new URL(request.url()).pathname === phase?.path) requests.add(request); };
        const observeResponse = response => {
          if (requests.has(response.request()) && response.status() === 429) limited.push(response.json()
            .then(body => ({ code: body.error?.code, retry: response.headers()['retry-after'] }))
            .catch(error => ({ error })));
        };
        const open = async () => {
          setPhase('/api/v1/auth/session', student.getByRole('alert').filter({ hasText: /Se alcanzó el límite de intentos/ })
            .filter({ has: student.getByRole('button', { name: 'Volver a intentar', exact: true }) }),
            student.getByRole('link', { name: new RegExp(`^Entrar al aula ${name}`) }));
          await openClassroom(student, runtime.origin, name);
          const article = student.getByRole('article', { name: activity.title, exact: true });
          const activityError = student.getByRole('region', { name: 'Actividades del aula', exact: true })
            .getByRole('alert').filter({ hasText: /Se alcanzó el límite de intentos.*Los cambios no confirmados/s });
          setPhase(`/api/v1/classrooms/${room.id}/activities`, activityError, article);
          await selectClassroomSection(student, 'activities', 'Actividades'); await article.waitFor();
          setPhase(`/api/v1/classrooms/${room.id}/activities/${activity.id}/session`, activityError,
            student.getByRole('region', { name: 'Consulta de actividad', exact: true }));
          await openActivityOverview(student, activity.title);
        };
        student.on('request', observeRequest); student.on('response', observeResponse);
        try {
          try { await open(); } catch (error) {
            if (!limited.length || error.name !== 'TimeoutError' || !await phase.error.isVisible() || await phase.expected.isVisible()) throw error;
            const responses = await Promise.all(limited);
            for (const response of responses) {
              assert.equal(response.error, undefined); assert.equal(response.code, 'RATE_LIMITED');
              assert.match(response.retry ?? '', /^\d+$/);
              const seconds = Number(response.retry); assert.ok(Number.isInteger(seconds) && seconds > 0 && seconds <= 60);
            }
            const seconds = Number(responses.at(-1).retry);
            console.log(`P8 activities visible read honors actual Retry-After=${seconds}s once`);
            await delay(seconds * 1000); await open();
          }
        } finally { student.off('request', observeRequest); student.off('response', observeResponse); }
      };
      for (const activity of activities) await check(`${activity.type} real browser submission and teacher correction remain private across reload`, async () => {
        await openStudentOverview(activity);
        if (activity.type === 'ASSIGNMENT') {
          const started = await startBrowserAttempt(student, room.id, activity.id, 12000, 'Preparar entrega');
          activity.attempt = (await started.json()).attempt.id;
        }
        if (activity.type === 'ASSIGNMENT') {
          const bytes = await planPdf('P8 immutable submitted file');
          await student.getByLabel('Seleccionar archivo del trabajo', { exact: true }).setInputFiles({ name: 'p8-original.pdf', mimeType: 'application/pdf', buffer: bytes });
          const upload = await observeAttachmentUpload(student, () => student.getByRole('button', { name: 'Subir archivo privado', exact: true }).click());
          assert.equal(upload.status(), 200);
          await student.getByRole('button', { name: 'Revisar entrega', exact: true }).click();
          const submitted = await confirmPracticalSubmission(student, room.id, activity.attempt);
          assert.equal(submitted.status(), 200);
          await student.getByRole('region', { name: 'Comprobante de entrega', exact: true }).getByText('Entrega confirmada', { exact: true }).waitFor();
        } else {
          await startBrowserAttempt(student, room.id, activity.id, 12000);
          await student.getByRole('textbox', { name: 'Respuesta a la pregunta 1', exact: true }).fill('Actual preserved answer 😀');
          await student.getByRole('button', { name: 'Revisar entrega', exact: true }).click();
          const submitted = student.waitForResponse(r => r.url().endsWith('/submit-answers'));
          await student.getByRole('button', { name: 'Confirmar envío de respuestas', exact: true }).click(); assert.equal((await submitted).status(), 200);
          await student.getByRole('region', { name: 'Comprobante de entrega', exact: true }).getByText('Entrega confirmada', { exact: true }).waitFor();
        }
        const submittedAttempt = (await ok(student, 'GET', `/classrooms/${room.id}/activities/${activity.id}/session`)).attempt.id;
        if (activity.attempt) assert.equal(submittedAttempt, activity.attempt, 'Submission preserves the explicitly started attempt');
        activity.attempt = submittedAttempt;
        const path = `/classrooms/${room.id}/attempts/${activity.attempt}/grading`, before = await protectedHash();
        const previewHash = await gradeHash(); await ok(teacher, 'GET', path); assert.equal(await gradeHash(), previewHash);
        await openClassroom(teacher, runtime.origin, name); await selectClassroomSection(teacher, 'activities', 'Actividades');
        await openTeacherActivity(teacher, activity.title);
        await teacher.getByRole('group', { name: 'Vista de la actividad' }).getByRole('button', { name: /^Entregas/ }).click();
        await teacher.getByRole('button', { name: 'Revisar entrega · Intento 1', exact: true }).click();
        const region = teacher.getByRole('region', { name: 'Corrección privada del intento', exact: true });
        await region.getByText('Corrección privada: el estudiante no ve esta calificación.', { exact: false }).waitFor();
        if (activity.type === 'QUESTIONNAIRE') {
          await region.getByLabel('Devolución de la pregunta 1', { exact: true }).fill('Private feedback with pending points');
          const saved = teacher.waitForResponse(r => r.url().endsWith('/grading') && r.request().method() === 'POST');
          await region.getByRole('button', { name: 'Guardar corrección privada', exact: true }).click(); assert.equal((await saved).status(), 200);
          await region.getByRole('button', { name: 'Recargar corrección', exact: true }).click();
          await region.getByText('Calificación pendiente de corrección manual', { exact: true }).waitFor();
          assert.equal(await region.getByLabel('Devolución de la pregunta 1', { exact: true }).inputValue(), 'Private feedback with pending points');
        }
        const entered = activity.type === 'ASSIGNMENT' ? '8,50' : activity.type === 'QUESTIONNAIRE' ? '8,35' : '0';
        await region.getByLabel(activity.type === 'ASSIGNMENT' ? 'Nota final' : 'Puntos de la pregunta 1', { exact: true }).fill(entered);
        await region.getByRole('button', { name: 'Devolución', exact: true }).click();
        await region.getByLabel('Devolución general opcional', { exact: true }).fill('Private general feedback');
        const saved = teacher.waitForResponse(r => r.url().endsWith('/grading') && r.request().method() === 'POST');
        await region.getByRole('button', { name: 'Guardar corrección privada', exact: true }).click(); assert.equal((await saved).status(), 200);
        const expected = activity.type === 'ASSIGNMENT' ? '8.50' : activity.type === 'QUESTIONNAIRE' ? '8.35' : '0.00'; activity.expected = expected;
        await region.getByRole('button', { name: 'Rúbrica y nota', exact: true }).click();
        await region.getByText(`Nota guardada: ${expected.replace('.', ',')}`, { exact: true }).waitFor();
        assert.equal(await protectedHash(), before);
        const persisted = await ok(teacher, 'GET', path); assert.equal(persisted.grade.finalGrade, expected); assert.equal(persisted.grade.isPublished, false);
        assert.equal(persisted.grade.publishedAt, null); assert.equal((await runtime.db.query('SELECT count(*)::int n FROM attempt_grades WHERE attempt_id=$1', [activity.attempt])).rows[0].n, 1);
        const rejectBefore = await gradeHash(); assert.equal((await request(student, 'GET', path)).status, 403); assert.equal(await gradeHash(), rejectBefore);
        const own = await ok(student, 'GET', `/classrooms/${room.id}/attempts/${activity.attempt}/history`);
        assert.ok(!/"(?:finalGrade|overallFeedback|manualPoints|earned|correct|scoringRule)"/.test(JSON.stringify(own)));
        await region.getByRole('button', { name: 'Recargar corrección', exact: true }).click();
        await region.getByRole('button', { name: 'Rúbrica y nota', exact: true }).click();
        await region.getByText(`Nota guardada: ${expected.replace('.', ',')}`, { exact: true }).waitFor();
        if (activity.type === 'ASSIGNMENT') {
          const file = persisted.attempt.attachments[0], download = await request(teacher, 'GET', `/files/${file.id}/content`); assert.equal(download.status, 200);
          assert.equal(download.length > 0, true);
        }
        if (activity.type === 'EVALUATION') await teacher.setViewportSize({ width: 375, height: 812 });
        await teacher.screenshot({ path: join(scratch, `teacher-private-${activity.type.toLowerCase()}.png`), fullPage: true });
        assert.equal(await teacher.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        await teacher.setViewportSize({ width: 1280, height: 900 });
      });
      await check('database/private-storage/API restart restores every private correction without effective grade, publication or notification', async () => {
        const before = await protectedHash(), grades = await gradeHash(); await runtime.restartData();
        for (const activity of activities) {
          const restored = await ok(teacher, 'GET', `/classrooms/${room.id}/attempts/${activity.attempt}/grading`);
          assert.equal(restored.grade.finalGrade, activity.expected); assert.equal(restored.grade.isPublished, false);
        }
        assert.equal(await protectedHash(), before); assert.equal(await gradeHash(), grades);
        assert.equal((await runtime.db.query('SELECT count(*)::int n FROM student_activities WHERE effective_grade_id IS NOT NULL')).rows[0].n, 0);
        assert.equal((await runtime.db.query("SELECT count(*)::int n FROM notifications WHERE event_type::text IN ('GRADE_PUBLISHED','GRADE_CORRECTED')")).rows[0].n, 0);
        assert.equal((await runtime.db.query('SELECT count(*)::int n FROM grade_corrections')).rows[0].n, 0);
        assert.deepEqual(errors, []);
      });
    } finally {
      await writeFile(join(scratch, 'safe-responses.json'), JSON.stringify(await Promise.all(recorders.map(recorder => recorder.close())), null, 2));
      await browser.close();
    }
  }, { classrooms: true });
});
