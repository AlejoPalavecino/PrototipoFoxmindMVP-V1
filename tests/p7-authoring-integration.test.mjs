import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { withP4IntegrationRuntime } from '../scripts/p4-integration-runtime.mjs';
import { account, api, digest, trackPageErrors } from './p4-integration-helpers.mjs';
import { openClassroom, planPdf, upload, rejectSame } from './p6-integration-helpers.mjs';
import { selectClassroomSection } from './p9-journey-helpers-current.mjs';

// 7a.3b: «Nueva actividad» → «Crear a mano»; el paso 1 es «La actividad» y el 2, «Corrección y entrega».
async function prepareManualActivity(page, type, title, instructions) {
  const activities = page.getByRole('region', { name: 'Actividades del aula', exact: true });
  await activities.locator(':scope > header').getByRole('button', { name: 'Crear actividad', exact: true }).click();
  await page.getByRole('dialog', { name: 'Nueva actividad', exact: true }).getByRole('button', { name: /^Crear a mano/ }).click();
  const editor = page.getByRole('region', { name: 'Editar actividad', exact: true });
  const typeLabel = { ASSIGNMENT: /^Trabajo práctico/, QUESTIONNAIRE: /^Cuestionario/, EVALUATION: /^Evaluación/ }[type];
  await editor.getByRole('radio', { name: typeLabel }).check();
  // 7a: los temas se eligen en el panel «Elegí los temas» y recién cuentan al confirmarlos.
  await editor.getByRole('button', { name: 'Elegir temas', exact: true }).click();
  const temas = page.getByRole('dialog', { name: 'Elegí los temas', exact: true });
  await temas.getByRole('group', { name: 'First unit', exact: true })
    .getByRole('checkbox', { name: 'First topic', exact: true }).check();
  await temas.getByRole('button', { name: 'Confirmar temas', exact: true }).click();
  await editor.getByRole('list', { name: 'Temas elegidos', exact: true }).getByText('First topic', { exact: true }).waitFor();
  await editor.getByLabel('Título de la actividad', { exact: true }).fill(title);
  await editor.getByLabel('Objetivo de aprendizaje', { exact: true }).fill('Justificar las respuestas con evidencia.');
  await editor.getByLabel(type === 'ASSIGNMENT' ? 'La actividad' : 'Indicaciones generales', { exact: true }).fill(instructions);
  return editor;
}

async function continueToCorrection(editor) {
  await editor.getByRole('button', { name: 'Continuar', exact: true }).click();
  await editor.getByRole('heading', { name: 'Corrección y entrega', exact: true }).waitFor();
  await editor.getByRole('radio', { name: /^Con rúbrica/ }).check();
  await editor.getByLabel('Criterio 1', { exact: true }).fill('Evidencia y claridad');
  await editor.getByLabel('Qué se espera ver en el criterio 1', { exact: true }).fill('Explicaciones fundamentadas y comprensibles.');
  await editor.getByLabel('Peso del criterio 1 (%)', { exact: true }).fill('100');
}

async function openPublication(page) {
  const editor = page.getByRole('region', { name: 'Editar actividad', exact: true });
  await editor.getByRole('button', { name: 'Publicar actividad', exact: true }).click();
  const dialog = editor.getByRole('dialog', { name: 'Publicar actividad', exact: true });
  await dialog.waitFor();
  return dialog.getByRole('button', { name: 'Publicar actividad', exact: true });
}

test('P7 T1 real P3 sessions, authoring UI, private ready instructions and safe published activities', { timeout: 330000 }, async t => {
  await withP4IntegrationRuntime(async runtime => {
    const browser = await chromium.launch({ headless: true });
    const scratch = await mkdtemp(join(tmpdir(), 'foxmind-p7-authoring-'));
    console.log(`P7 retained browser evidence: ${scratch}`);
    try {
      const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
      const student = await (await browser.newContext()).newPage();
      // Corte 3 de fidelidad: la confirmación sale como aviso emergente, en la región «Avisos» del armazón.
      const assignedNotice = page.getByRole('region', { name: 'Avisos', exact: true })
        .getByText('Actividad asignada a P7 authoring classroom.', { exact: true });
      const errors = []; trackPageErrors(page, errors);
      const suffix = Date.now();
      await account(page, runtime.origin, runtime.inbox, `p7-author-${suffix}@example.test`, undefined, "teacher");
      await account(student, runtime.origin, runtime.inbox, `p7-reader-${suffix}@example.test`, undefined, "student");
      const draft = await api(page, 'POST', '/classrooms/drafts', {}); assert.equal(draft.status, 200);
      const plan = await upload(page, { kind: 'draft', id: draft.body.id }, await planPdf());
      const saved = await api(page, 'PATCH', `/classrooms/drafts/${draft.body.id}`, { revision: draft.body.revision,
        payload: { name: 'P7 authoring classroom', subject: 'Science', division: 'A', academicYear: 2026, timezone: 'America/New_York',
          coverKey: 'explore', planFileId: plan.id, units: [{ name: 'First unit', topics: [{ name: 'First topic' }] }] } });
      assert.equal(saved.status, 200);
      const room = await api(page, 'POST', `/classrooms/drafts/${draft.body.id}/publish`, { revision: saved.body.revision }); assert.equal(room.status, 200);
      const roomId = room.body.id;
      const code = await api(student, 'POST', '/classrooms/codes/preview', { code: room.body.code }); assert.equal(code.status, 200);
      assert.equal((await api(student, 'POST', '/classrooms/codes/confirm', { confirmation: code.body.confirmation })).status, 200);
      const detail = async () => {
        let response = await api(page, 'GET', `/classrooms/${roomId}`);
        if (response.status === 429) {
          const seconds = Number(response.headers['retry-after']);
          assert.ok(Number.isInteger(seconds) && seconds > 0 && seconds <= 60, 'Actual bounded Retry-After required');
          console.log(`P7 fixture respects actual detail Retry-After=${seconds}s once`);
          await delay(seconds * 1000);
          response = await api(page, 'GET', `/classrooms/${roomId}`);
        }
        assert.equal(response.status, 200, 'A failed prerequisite must not become an incomplete mutation payload');
        assert.match(response.body.revision, /^\d+$/);
        return response.body;
      };
      const change = async operation => api(page, 'POST', `/classrooms/${roomId}/activities`, { revision: (await detail()).revision, operation });
      let assignment, instructions, instructionDigest;
      const downloadInstructions = async (actor, role) => {
        const link = actor.getByRole('link', { name: 'Descargar instructions.pdf', exact: true });
        const href = new URL(await link.getAttribute('href'), runtime.origin);
        assert.equal(href.origin, runtime.origin);
        assert.equal(href.pathname, `/api/v1/files/${instructions}/content`);
        assert.deepEqual([...href.searchParams], [['mode', 'download']]);
        assert.equal(href.hash, '');
        const downloading = actor.waitForEvent('download').then(download => ({ download }), error => ({ error }));
        try {
          await link.click();
          const outcome = await downloading;
          if (outcome.error) throw outcome.error;
          const { download } = outcome;
          assert.equal(download.suggestedFilename(), 'instructions.pdf');
          const destination = join(scratch, `${role}-instructions.pdf`);
          await download.saveAs(destination);
          assert.equal(await download.failure(), null);
          assert.equal(digest(await readFile(destination)), instructionDigest, `${role} browser download must preserve the supplied bytes`);
        } finally { await downloading; }
      };
      let failed = false;
      const check = (name, operation) => t.test(name, { skip: failed ? 'Prior shared authoring journey failed' : false }, async () => {
        try { await operation(); } catch (error) { failed = true; throw error; }
      });
      await check('teacher private assignment editor explicitly resolves gaps/overlap and persists real scanned instructions', async () => {
        await openClassroom(page, runtime.origin, 'P7 authoring classroom');
        await selectClassroomSection(page, 'activities', 'Actividades');
        await continueToCorrection(await prepareManualActivity(page, 'ASSIGNMENT', 'Browser assignment', 'Read carefully.\nPreserve this second line.'));
        await page.getByLabel('Fecha y hora del aula', { exact: true }).fill('2026-03-08T02:30');
        await page.getByRole('button', { name: 'Guardar borrador', exact: true }).click();
        await page.getByText('Esta hora no existe por el cambio de horario.', { exact: false }).waitFor();
        await page.getByLabel('Fecha y hora del aula', { exact: true }).fill('2026-11-01T01:30');
        await page.getByRole('button', { name: 'Guardar borrador', exact: true }).click();
        await page.getByRole('group', { name: 'Ocurrencia de la hora repetida', exact: true }).waitFor();
        assert.equal(await page.getByRole('group', { name: 'Ocurrencia de la hora repetida' }).getByRole('radio').count(), 2);
        await page.getByRole('group', { name: 'Ocurrencia de la hora repetida' }).getByRole('radio', { name: /-05:00/ }).check();
        await page.getByRole('button', { name: 'Guardar borrador', exact: true }).click();
        await page.getByText('Borrador privado guardado.', { exact: true }).waitFor();
        const list = (await api(page, 'GET', `/classrooms/${roomId}/activities`)).body.activities;
        assignment = list[0].id;
        assert.equal((await api(student, 'GET', `/classrooms/${roomId}/activities`)).body.activities.length, 0);
        let state = (await api(page, 'GET', `/classrooms/${roomId}/activities/${assignment}/preview`)).body.activity;
        assert.equal(state.instructions, 'Read carefully.\nPreserve this second line.');
        assert.equal(state.deadlineAt, '2026-11-01T06:30:00.000Z');
        // The approved editor has no instruction-upload control, including in baseline 29fda64.
        // Exercise the real public upload/scan/link boundary and its browser download instead.
        const bytes = await planPdf('Assignment instructions');
        instructionDigest = digest(bytes);
        const allocated = await api(page, 'POST', '/files', { scope: { kind: 'classroom', id: roomId },
          purpose: 'instructions', targetId: assignment, name: 'instructions.pdf', bytes: bytes.length });
        assert.equal(allocated.status, 201);
        const ready = await api(page, 'PUT', `/files/${allocated.body.id}/content`, { base64: bytes.toString('base64') });
        assert.equal(ready.status, 200); assert.equal(ready.body.ready, true);
        assert.equal((await change({ action: 'save', id: assignment, payload: {
          title: state.title, unitId: state.unitId, topicIds: state.topicIds, objective: state.objective,
          instructions: state.instructions, evaluationRubric: state.evaluationRubric, attachmentRequired: state.attachmentRequired,
          instructionFileIds: [allocated.body.id], materialIds: [], questions: [],
          // DST conversion above is already persisted and asserted. Open a future window for the separate first-reading case.
          deadline: { local: '2031-01-01T12:00' }, allowLate: state.allowLate,
        } })).status, 200);
        state = (await api(page, 'GET', `/classrooms/${roomId}/activities/${assignment}/preview`)).body.activity;
        instructions = state.instructionFiles[0].id;
        assert.equal(instructions, allocated.body.id); assert.equal(state.instructionFiles[0].ready, true);
        assert.equal((await api(page, 'GET', `/files/${instructions}/content`)).digest, digest(bytes));
        await rejectSame(runtime.db, () => api(student, 'GET', `/files/${instructions}/content`), 403);
        await openClassroom(page, runtime.origin, 'P7 authoring classroom');
        await selectClassroomSection(page, 'activities', 'Actividades');
      });
      await check('preview starts no attempt, publication is explicit and the actual student consultation remains key-free', async () => {
        await page.getByRole('group', { name: 'Filtrar actividades por estado', exact: true }).getByRole('button', { name: /^Borradores/ }).click();
        const article = page.getByRole('article', { name: 'Browser assignment', exact: true });
        await article.getByRole('button', { name: 'Abrir Browser assignment', exact: true }).click();
        await page.getByRole('region', { name: 'Editar actividad', exact: true })
          .getByRole('button', { name: 'Guardar borrador', exact: true }).click();
        await page.getByRole('region', { name: 'Vista previa docente', exact: true }).getByText('Read carefully.\nPreserve this second line.', { exact: true }).waitFor();
        await downloadInstructions(page, 'teacher');
        assert.equal((await runtime.db.query('SELECT count(*)::int n FROM attempts')).rows[0].n, 0);
        assert.equal((await runtime.db.query('SELECT first_started_at FROM activities WHERE id=$1', [assignment])).rows[0].first_started_at, null);
        await page.getByRole('button', { name: 'Revisar para asignar', exact: true }).click();
        const confirm = await openPublication(page);
        assert.equal((await api(student, 'GET', `/classrooms/${roomId}/activities`)).body.activities.length, 0);
        await confirm.click();
        await assignedNotice.waitFor();
        assert.equal((await api(student, 'GET', `/files/${instructions}/content`)).status, 403,
          'Eligible assignment instructions require the explicit first-opening start boundary');
        await openClassroom(student, runtime.origin, 'P7 authoring classroom');
        await selectClassroomSection(student, 'activities', 'Actividades');
        await student.getByRole('article', { name: 'Browser assignment', exact: true }).getByRole('button', { name: 'Abrir Browser assignment', exact: true }).click();
        await student.getByRole('button', { name: 'Ver consigna completa', exact: true }).click();
        await downloadInstructions(student, 'student');
        assert.equal(await student.getByRole('button', { name: 'Guardar actividad', exact: true }).count(), 0);
      });
      await check('questionnaire/evaluation browser editors cover all question types and invalid questions remain visibly unsaved', async () => {
        // The other actor's first start legitimately changed the classroom revision.
        await page.getByRole('button', { name: 'Volver a Actividades', exact: true }).click();
        const refreshActivities = async () => {
          await openClassroom(page, runtime.origin, 'P7 authoring classroom');
          const loading = page.waitForResponse(response => new URL(response.url()).pathname === `/api/v1/classrooms/${roomId}/activities`
            && response.request().method() === 'GET');
          void loading.catch(() => {});
          await selectClassroomSection(page, 'activities', 'Actividades');
          return loading;
        };
        let refreshed = await refreshActivities();
        if (refreshed.status() === 429) {
          const raw = refreshed.headers()['retry-after'];
          assert.match(raw ?? '', /^\d+$/);
          const seconds = Number(raw);
          assert.ok(seconds >= 1 && seconds <= 60, 'Actual bounded activities Retry-After required');
          console.log(`P7 fixture respects actual activities Retry-After=${seconds}s once`);
          await delay(seconds * 1000);
          refreshed = await refreshActivities();
        }
        assert.equal(refreshed.status(), 200, 'Activities must load before opening the next editor');
        for (const [type, name] of [['QUESTIONNAIRE', 'Browser questionnaire'], ['EVALUATION', 'Browser evaluation']]) {
          const editor = await prepareManualActivity(page, type, name, 'Respondé cada pregunta y justificá tu elección.');
          for (const [index, qtype] of ['DEVELOPMENT', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE'].entries()) {
            await page.getByRole('button', { name: 'Agregar pregunta', exact: true }).click();
            const group = page.getByRole('group', { name: `Pregunta ${index + 1}`, exact: true });
            await group.getByRole('combobox', { name: 'Tipo de pregunta', exact: true }).click();
            await page.getByRole('option', { name: { DEVELOPMENT: 'Desarrollo', SINGLE_CHOICE: 'Una respuesta correcta', MULTIPLE_CHOICE: 'Varias respuestas correctas' }[qtype], exact: true }).click();
            await group.getByLabel(`Consigna de la pregunta ${index + 1}`, { exact: true }).fill(`Question ${index + 1}`);
            await group.getByLabel('Puntos disponibles', { exact: true }).fill(index === 0 ? '0' : '2.50');
            if (qtype !== 'DEVELOPMENT') {
              await group.getByLabel('Opción 1', { exact: true }).fill('Option A');
              await group.getByLabel('Opción 2', { exact: true }).fill('Option B');
              if (qtype === 'MULTIPLE_CHOICE') {
                await group.getByRole('combobox', { name: 'Regla de puntuación', exact: true }).click();
                await page.getByRole('option', { name: /parcial/i }).click();
              }
            }
          }
          // A local draft is persisted only on the first explicit save, even when its questions fail validation.
          const created = page.waitForResponse(response => new URL(response.url()).pathname === `/api/v1/classrooms/${roomId}/activities`
            && response.request().method() === 'POST' && response.request().postDataJSON()?.operation?.action === 'create');
          await page.getByRole('button', { name: 'Guardar borrador', exact: true }).click();
          assert.equal((await created).status(), 200, 'Current teacher revision must create the requested draft');
          await editor.getByRole('alert').waitFor();
          await editor.getByRole('status').filter({ hasText: /^Cambios sin guardar\. Las preguntas incompletas no se guardan\.$/ }).waitFor();
          const before = (await api(page, 'GET', `/classrooms/${roomId}/activities`)).body.activities.find(a => a.type === type);
          assert.equal((await api(page, 'GET', `/classrooms/${roomId}/activities/${before.id}/preview`)).body.activity.questions.length, 0);
          const firstPoints = editor.getByRole('group', { name: 'Pregunta 1', exact: true })
            .getByLabel('Puntos disponibles', { exact: true });
          assert.equal(await firstPoints.inputValue(), '0');
          await firstPoints.fill('1.25');
          await continueToCorrection(editor);
          await page.getByRole('button', { name: 'Guardar borrador', exact: true }).click();
          await page.getByText('Borrador privado guardado.', { exact: true }).waitFor();
          await page.getByRole('button', { name: 'Revisar para asignar', exact: true }).click();
          const publicationResponse = () => page.waitForResponse(response => {
            const path = new URL(response.url()).pathname;
            return (path === '/api/v1/auth/csrf' && response.status() === 429)
              || (path === `/api/v1/classrooms/${roomId}/activities` && response.request().method() === 'POST'
                && (response.status() === 429 || response.request().postDataJSON()?.operation?.action === 'publish'));
          });
          const confirm = await openPublication(page);
          let publication = publicationResponse();
          await confirm.click();
          let response = await publication;
          if (response.status() === 429) {
            const seconds = Number(response.headers()['retry-after']);
            assert.ok(Number.isInteger(seconds) && seconds > 0 && seconds <= 60, 'Actual bounded publication Retry-After required');
            console.log(`P7 fixture respects actual publication Retry-After=${seconds}s once`);
            await delay(seconds * 1000);
            publication = publicationResponse();
            await confirm.click();
            response = await publication;
          }
          assert.equal(response.status(), 200, 'Publication mutation must be confirmed before expecting its notice');
          await assignedNotice.waitFor();
          const safe = await api(student, 'GET', `/classrooms/${roomId}/activities/${before.id}`);
          assert.equal(safe.status, 200); assert.equal(safe.body.activity.questions.length, 3);
          for (const q of safe.body.activity.questions) {
            assert.equal(Object.hasOwn(q, 'scoringRule'), false);
            for (const option of q.options) assert.equal(Object.hasOwn(option, 'correct'), false);
          }
          await page.getByRole('button', { name: 'Volver a Actividades', exact: true }).click();
        }
      });
      await check('real-session guards and persistence retain P3/P4/P6 boundaries; responsive selected Activities remains visible', async () => {
        await rejectSame(runtime.db, async () => api(student, 'POST', `/classrooms/${roomId}/activities`, { revision: (await detail()).revision, operation: { action: 'withdraw', id: assignment } }), 403);
        await rejectSame(runtime.db, () => change({ action: 'withdraw', id: '00000000-0000-4000-8000-000000000000' }), 403);
        const snapshot = (await api(page, 'GET', `/classrooms/${roomId}/activities`)).body;
        await runtime.restartData();
        assert.deepEqual((await api(page, 'GET', `/classrooms/${roomId}/activities`)).body, snapshot);
        await page.setViewportSize({ width: 320, height: 900 });
        await selectClassroomSection(page, 'activities', 'Actividades');
        const selected = await page.getByRole('navigation', { name: 'Secciones del aula', exact: true }).getByRole('button', { name: 'Actividades', exact: true }).evaluate(element => {
          const box = element.getBoundingClientRect(), parent = element.closest('nav').getBoundingClientRect();
          return { selected: element.getAttribute('aria-current'), visible: box.width > 0 && box.left >= parent.left - 1 && box.right <= parent.right + 1 && box.left >= 0 && box.right <= innerWidth };
        });
        assert.equal(selected.selected, 'page'); assert.equal(selected.visible, true);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: join(scratch, 'activities-320.png'), fullPage: true });
        assert.deepEqual(errors, []);
        assert.equal((await api(page, 'POST', `/classrooms/${roomId}/archive`, { revision: (await detail()).revision, archived: true })).status, 200);
        await rejectSame(runtime.db, () => change({ action: 'create', type: 'ASSIGNMENT' }), 409);
        assert.equal((await api(student, 'GET', `/files/${instructions}/content`)).status, 200);
      });
    } finally { await browser.close(); }
  }, { classrooms: true });
});

test('ARQ-07 restores an authorized activity link across reload and browser history', { timeout: 330000 }, async t => {
  await withP4IntegrationRuntime(async runtime => {
    const { sessionTokenDigest } = await Promise.all([import("../.build/api/apps/api/src/modules/identity/domain/security/errors.js"),import("../.build/api/apps/api/src/modules/identity/domain/security/inputs.js"),import("../.build/api/apps/api/src/modules/identity/accounts/infrastructure/security/verifiers.js"),import("../.build/api/apps/api/src/modules/identity/accounts/infrastructure/security/configuration.js"),import("../.build/api/apps/api/src/modules/identity/accounts/infrastructure/security/passwords.js"),import("../.build/api/apps/api/src/modules/identity/accounts/infrastructure/security/sessions.js"),import("../.build/api/apps/api/src/modules/identity/accounts/presentation/session-cookies.js")]).then(([m0,m1,m2,m3,m4,m5,m6]) => Object.freeze({IdentitySecurityError: m0.IdentitySecurityError,validatePassword: m1.validatePassword,validateName: m1.validateName,validateBodyShape: m1.validateBodyShape,assertBodySize: m1.assertBodySize,generateVerifier: m2.generateVerifier,parseVerifier: m2.parseVerifier,accountTokenDigest: m2.accountTokenDigest,sessionTokenDigest: m2.sessionTokenDigest,readIdentityConfiguration: m3.readIdentityConfiguration,createPasswordService: m4.createPasswordService,IDENTITY_POLICY: m5.IDENTITY_POLICY,newSessionWindow: m5.newSessionWindow,sessionIsActive: m5.sessionIsActive,refreshSessionWindow: m5.refreshSessionWindow,sessionCookie: m6.sessionCookie,clearSessionCookie: m6.clearSessionCookie}));
    const teacher = randomUUID(), room = randomUUID(), unit = randomUUID(), topic = randomUUID(), token = randomBytes(32).toString('base64url');
    await runtime.db.query(`INSERT INTO users(id,updated_at,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
      VALUES($1,now(),$2,$2,'Docente','Fixture','fixture-only',now(),'teacher')`, [teacher, `${teacher}@example.test`]);
    await runtime.db.query(`INSERT INTO sessions(id,updated_at,user_id,token_hash,expires_at)
      VALUES($1,now(),$2,$3,now()+interval '1 hour')`, [randomUUID(), teacher, sessionTokenDigest(token)]);
    await runtime.db.query(`INSERT INTO classrooms(id,updated_at,teacher_id,name,subject,division,academic_year,timezone,cover_key,storage_quota_bytes)
      VALUES($1,now(),$2,'Aula enlace','Ciencias','A',2026,'UTC','explore',100000000)`, [room, teacher]);
    await runtime.db.query('INSERT INTO units(id,updated_at,classroom_id,name,position) VALUES($1,now(),$2,$3,0)', [unit, room, 'Unidad']);
    await runtime.db.query('INSERT INTO topics(id,updated_at,classroom_id,unit_id,name,position) VALUES($1,now(),$2,$3,$4,0)', [topic, room, unit, 'Tema']);
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ viewport: { width: 320, height: 900 } });
      await context.addCookies([{ name: 'foxmind_session', value: token, url: runtime.origin, httpOnly: true, sameSite: 'Lax' }]);
      const page = await context.newPage();
      const errors = []; trackPageErrors(page, errors);
      await page.goto(`${runtime.origin}/mis-aulas`);
      const change = async operation => {
        const detail = await api(page, 'GET', `/classrooms/${room}`); assert.equal(detail.status, 200);
        const result = await api(page, 'POST', `/classrooms/${room}/activities`, { revision: detail.body.revision, operation });
        assert.equal(result.status, 200, operation.action);
        return result.body;
      };
      const { id } = await change({ action: 'create', type: 'ASSIGNMENT' });
      await change({ action: 'save', id, payload: { title: 'Actividad enlazada', unitId: unit, topicId: topic,
        instructions: 'Compará los ejemplos.', attachmentRequired: false, instructionFileIds: [], materialIds: [], questions: [], deadline: null, allowLate: false } });
      await change({ action: 'publish', id });
      const target = `${runtime.origin}/mis-aulas?aula=${room}&actividad=${id}`;
      // Activity previews are pages in the approved UI, not dismissible dialogs.
      const preview = page.getByRole('region', { name: 'Vista previa docente', exact: true });
      // Corte 7 (AT-1): la dirección vieja, y la que dejaba la redirección del corte 5, llegan a la dirección de la actividad.
      const redirected = `${runtime.origin}/aulas/${room}/actividades/${id}`;
      await page.goto(`${runtime.origin}/aulas/${room}/actividades?actividad=${id}`); assert.equal(page.url(), redirected);
      await preview.waitFor();
      await page.goto(target); assert.equal(page.url(), redirected);
      await preview.waitFor();
      await preview.getByText('Compará los ejemplos.', { exact: true }).waitFor();
      await page.reload();
      await preview.waitFor();
      await preview.getByText('Compará los ejemplos.', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.getByRole('button', { name: 'Volver a Actividades', exact: true }).click();
      await preview.waitFor({ state: 'hidden' });
      // 7b: la sección del tema anterior cede su lugar; la lista del rediseño es la que queda a la vista.
      assert.equal(await page.getByRole('region', { name: 'Actividades del aula', exact: true }).isVisible(), true);
      await page.getByRole('region', { name: 'Actividades del aula', exact: true }).getByRole('heading', { name: 'Actividades', exact: true }).waitFor();
      await page.getByRole('article', { name: 'Actividad enlazada', exact: true }).waitFor();
      const exit = page.getByRole('button', { name: 'Volver a Mis aulas', exact: true });
      await exit.focus(); await exit.press('Enter');
      await page.waitForURL(`${runtime.origin}/mis-aulas`);
      await preview.waitFor({ state: 'hidden' });
      // 7b: la dirección sigue a la actividad abierta, así que volver a la lista también quedó en el historial.
      await page.goBack(); await page.waitForURL(`${runtime.origin}/aulas/${room}/actividades`);
      await page.getByRole('article', { name: 'Actividad enlazada', exact: true }).waitFor();
      await page.goBack(); await page.waitForURL(redirected); await preview.waitFor();
      await page.goForward(); await page.waitForURL(`${runtime.origin}/aulas/${room}/actividades`); await preview.waitFor({ state: 'hidden' });
      await page.goForward(); await page.waitForURL(`${runtime.origin}/mis-aulas`); await preview.waitFor({ state: 'hidden' });
      assert.deepEqual(errors, []);
      await t.test('short viewport leaves the topic picker clickable at the lower edge of the editor', async () => {
        const viewport = { width: 1538, height: 646 };
        await page.setViewportSize(viewport);
        await openClassroom(page, runtime.origin, 'Aula enlace');
        await selectClassroomSection(page, 'activities', 'Actividades');
        const activities = page.getByRole('region', { name: 'Actividades del aula', exact: true });
        await activities.locator(':scope > header').getByRole('button', { name: 'Crear actividad', exact: true }).click();
        await page.getByRole('dialog', { name: 'Nueva actividad', exact: true }).getByRole('button', { name: /^Crear a mano/ }).click();
        const editor = page.getByRole('region', { name: 'Editar actividad', exact: true });
        // 7a: el botón que abre «Elegí los temas» sigue recibiendo el clic aunque quede pegado al borde inferior.
        const picker = editor.getByRole('button', { name: 'Elegir temas', exact: true });
        await picker.evaluate((control, height) => {
          const box = control.getBoundingClientRect();
          window.scrollBy({ top: box.y + box.height / 2 - (height - 33), behavior: 'instant' });
        }, viewport.height);
        const box = await picker.boundingBox();
        assert.ok(box);
        assert.ok(box.y > viewport.height - 76 && box.y + box.height < viewport.height);
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        const temas = page.getByRole('dialog', { name: 'Elegí los temas', exact: true });
        const topic = temas.getByRole('checkbox', { name: 'Tema', exact: true });
        await topic.check();
        await temas.getByRole('button', { name: 'Confirmar temas', exact: true }).click();
        await editor.getByRole('list', { name: 'Temas elegidos', exact: true }).getByText('Tema', { exact: true }).waitFor();
      });
    } finally { await browser.close(); }
  }, { classrooms: true });
});
