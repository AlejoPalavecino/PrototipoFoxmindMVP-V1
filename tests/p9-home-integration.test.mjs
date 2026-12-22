import { navigationLink, visibleNavigation, profileAction } from './entry-glass-browser-helpers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { withP4IntegrationRuntime } from '../scripts/p4-integration-runtime.mjs';
import { account, api, password, trackPageErrors } from './p4-integration-helpers.mjs';
import { classroom, rejectSame } from './p6-integration-helpers.mjs';

const listPaths = ['/api/v1/classrooms', '/api/v1/classrooms/drafts', '/api/v1/classrooms/invitations'];
function waitRead(page, path, match = () => true) {
  const initiated = new WeakSet();
  const capture = request => {
    const url = new URL(request.url());
    if (request.method() === 'GET' && url.pathname === path && match(url)) initiated.add(request);
  };
  page.on('request', capture);
  const pending = page.waitForResponse(response => response.request().method() === 'GET'
    && new URL(response.url()).pathname === path && initiated.has(response.request()));
  void pending.then(() => page.off('request', capture), () => page.off('request', capture));
  return pending;
}
const waitLists = page => Promise.all(listPaths.map(path => waitRead(page, path)));

async function limitedReadSeconds(response, path) {
  assert.equal(response.request().method(), 'GET');
  assert.equal(new URL(response.url()).pathname, path);
  assert.equal(response.status(), 429);
  assert.equal((await response.json()).error.code, 'RATE_LIMITED');
  const header = response.headers()['retry-after'];
  assert.match(header ?? '', /^\d+$/, 'Read admission requires an actual decimal Retry-After');
  const seconds = Number(header);
  assert.ok(Number.isSafeInteger(seconds) && seconds >= 1 && seconds <= 60);
  return seconds;
}

async function waitReadCooldown(response, path) {
  const seconds = await limitedReadSeconds(response, path);
  const started = Date.now();
  await delay(seconds * 1000);
  const waitedMs = Date.now() - started;
  assert.ok(waitedMs >= seconds * 1000);
  console.log('P9 UI read admission cooldown', JSON.stringify({ path, seconds, waitedMs }));
}

// Advance only the browser clock to exercise the existing 60-second focus refresh.
async function refreshHomeByFocus(page) {
  await page.clock.install();
  await page.clock.fastForward(60_001);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
}

async function homeAlertOwners(page) {
  return page.locator('[role="alert"]').evaluateAll(elements => elements.map(element => {
    const routeAnnouncement = element.id === '__next-route-announcer__'
      && element.tagName === 'P' && element.getAttribute('aria-live') === 'assertive';
    return {
      id: element.id, tag: element.tagName, ariaLive: element.getAttribute('aria-live'),
      text: element.textContent?.trim(),
      region: element.closest('section[aria-label]')?.getAttribute('aria-label') ?? null,
      owner: routeAnnouncement ? 'framework-route-announcement'
        : element.closest('.p9-home-news') ? 'news'
          : element.parentElement?.matches('.fmr-h-main') ? 'classroom-lists'
            : element.closest('.fmr-h-gate') ? 'account-gate' : 'other',
      parentClass: element.parentElement?.className ?? '',
      visible: Boolean(element.getClientRects().length),
    };
  }));
}

async function assertHomeRecoveryOwners(page) {
  const alerts = await homeAlertOwners(page);
  for (const owner of ['classroom-lists', 'news', 'account-gate', 'other']) {
    assert.deepEqual(alerts.filter(alert => alert.owner === owner), [],
      owner + ' must have no remaining application error after completed recovery: ' + JSON.stringify(alerts));
  }
  // Only Next's exact installed announcement contract is non-error; other alerts still fail above.
  console.log('P9 settled route announcements', JSON.stringify(alerts.filter(alert => alert.owner === 'framework-route-announcement')));
}

async function completedListBodies(responses) {
  const bodies = await Promise.all(responses.map(async response => {
    assert.equal(response.status(), 200, 'List owner requires actual admittedHTTP200');
    assert.equal(await response.finished(), null, 'List response body must finish');
    return response.json();
  }));
  assert.ok(Array.isArray(bodies[0].teach) && Array.isArray(bodies[0].study));
  assert.ok(Array.isArray(bodies[1]) && Array.isArray(bodies[2]));
}

/** A displayed Home snapshot counts only after the real aggregate returns successfully. */
async function settledHome(page, response, role) {
  if (response.status() === 429) {
    // Corte 4: los dos roles tienen el Inicio del rediseño.
    const failure = page.locator('.fmr-inicio .fmr-estado-error');
    await failure.waitFor();
    await waitReadCooldown(response, '/api/v1/home');
    const retry = waitRead(page, '/api/v1/home');
    await failure.getByRole('button', { name: 'Reintentar', exact: true }).click();
    response = await retry;
  }
  assert.equal(response.status(), 200, 'Fresh actual Home response required');
  assert.equal(await response.finished(), null);
  const data = await response.json();
  assert.ok(data.subjectId && data.memberships && data.modules);
  await page.getByRole('region', { name: 'Inicio', exact: true }).waitFor();
  // El estudiante sin aulas ni carpetas recibe la bienvenida de la primera vez.
  await page.getByRole('heading', { name: role === 'teacher' ? /^Hola, Files$/ : /^(Hola|Te damos la bienvenida), Files$/ }).waitFor();
  return data;
}

// «Tus aulas» del rediseño, igual para los dos roles: cada aula es un enlace con su nombre en negrita.
const roomsRegion = page => page.locator('section[aria-labelledby="inicio-aulas-titulo"]');
const roomCards = page => roomsRegion(page).locator('a.fmr-inicio-aula');
const roomName = (page, _role, name) => page.locator('strong').getByText(name, { exact: true });
const roomCard = (page, name) => roomCards(page).filter({ has: roomName(page, null, name) });
const anyRoomCard = 'a.fmr-inicio-aula';

async function openHome(page, origin, role) {
  const pending = waitRead(page, '/api/v1/home');
  void pending.catch(() => {});
  await page.goto(`${origin}/inicio`);
  return settledHome(page, await pending, role);
}

async function openNotifications(page) {
  const desktop = page.locator('header.fm3d-shell .fm-brujula-nav-notices a[href="/notificaciones"]');
  let link = desktop;
  if (!await desktop.isVisible()) {
    const navigation = await visibleNavigation(page);
    // En el menú del rediseño Notificaciones es un ítem más; en el anterior vive en el cajón.
    link = await page.locator('aside.fmr-nav, dialog.fmr-nav-movil').count()
      ? navigation.getByRole('link', { name: /^Notificaciones/ })
      : page.getByRole('dialog', { name: 'Menú de navegación', exact: true }).getByRole('link', { name: /^Notificaciones/ });
  }
  // El contador del menú nuevo pide la misma ruta con `unread=true`; la bandeja abre con todas.
  const pending = waitRead(page, '/api/v1/classrooms/notifications/page', url => url.searchParams.get('unread') === 'false');
  await link.press('Enter');
  await page.waitForURL('**/notificaciones');
  const response = await pending;
  assert.equal(response.status(), 200, 'Notification navigation requires a real admitted read');
  assert.equal(await response.finished(), null);
  const inbox = page.getByRole('region', { name: 'Tu bandeja de notificaciones', exact: true });
  await inbox.waitFor();
  await inbox.locator('.fmr-nt-lista[aria-busy="false"]').waitFor();
  assert.equal(await inbox.getByRole('alert').count(), 0);
  return { inbox, data: await response.json() };
}

async function assertPublicPlanCards(page, items, role = 'student') {
  const visibleRooms = items.filter(item => !item.classroom.archived).slice(0, 3);
  assert.ok(visibleRooms.length > 0, 'The populated fixture must exercise public plan cards');
  assert.equal(await roomCards(page, role).count(), visibleRooms.length);
  for (const item of visibleRooms) {
    const card = roomCards(page, role).filter({ has: roomName(page, role, item.classroom.name) });
    assert.match(await card.getAttribute('href'), new RegExp(`/aulas/${item.classroom.id}/plan$`));
    const bar = card.getByRole('progressbar', { name: `Avance del plan de ${item.classroom.name}`, exact: true });
    assert.equal(await bar.getAttribute('aria-valuenow'), String(Math.round(item.planProgress.taught / item.planProgress.total * 100)));
    assert.equal(await bar.getAttribute('aria-valuemin'), '0'); assert.equal(await bar.getAttribute('aria-valuemax'), '100');
    assert.ok(!/Private feedback|Rúbrica|Calificación|Promedio publicado/.test(await card.innerText()), 'Public plan cards never display private grading');
  }
}

/**
 * Banda del Inicio de cada rol (rediseño, corte 4) con datos reales: sin desborde, Foxy entero y dentro de la banda, sin
 * tapar ninguna línea de texto ni acción, y el texto dentro de la banda. El docente sólo tiene aulas archivadas.
 */
// Banda del rediseño de cada rol con los datos de este escenario: el docente sólo tiene aulas archivadas y el
// estudiante todavía no tuvo actividades, así que no dice que entregó todo.
const BANDA = {
  teacher: { texto: 'Tus aulas anteriores siguen disponibles para consultar el recorrido y los materiales.', accion: band => band.getByRole('button', { name: 'Ver mis aulas', exact: true }) },
  student: { texto: 'Por ahora no tenés actividades para entregar. Buen momento para repasar a tu ritmo.', accion: band => band.getByRole('link', { name: 'Repasar en Mi estudio', exact: true }) },
};
async function assertBand(page, width, artifacts, role) {
  const band = page.locator('.fmr-inicio-banda');
  await band.getByRole('heading', { name: 'Hola, Files', exact: true }).waitFor();
  assert.equal((await band.locator('.fmr-inicio-rec').innerText()).trim(), BANDA[role].texto);
  await BANDA[role].accion(band).waitFor();
  await page.locator('.fmr-inicio-foxy').evaluate(image => image.decode());
  await page.waitForTimeout(600); // Foxy entra con una animación corta
  const geometry = await page.evaluate(async () => {
    await document.fonts.ready;
    const rect = value => ({ left: value.left, right: value.right, top: value.top, bottom: value.bottom });
    const band = document.querySelector('.fmr-inicio-banda').getBoundingClientRect();
    const img = document.querySelector('.fmr-inicio-foxy'), fox = img.getBoundingClientRect();
    const text = [];
    for (const element of document.querySelectorAll('.fmr-inicio-banda-txt :is(time,h1,p,button,a)')) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const value = node.textContent ?? '', start = value.search(/\S/);
        if (start < 0) continue;
        const range = document.createRange();
        range.setStart(node, start); range.setEnd(node, value.search(/\s*$/));
        for (const box of range.getClientRects()) if (box.width > 0 && box.height > 0) text.push(rect(box));
      }
      if (element.matches('button,a')) text.push(rect(element.getBoundingClientRect()));
    }
    const apart = box => box.right <= fox.left || box.left >= fox.right || box.bottom <= fox.top || box.top >= fox.bottom;
    return { overflow: document.documentElement.scrollWidth > innerWidth,
      foxWhole: img.complete && img.naturalWidth > 0 && fox.width >= 80 && fox.left >= band.left - 0.5 && fox.right <= band.right + 0.5
        && img.getAttribute('aria-hidden') === 'true' && img.alt === '',
      textClear: text.length > 0 && text.every(apart),
      textInside: text.every(box => box.left >= band.left && box.right <= band.right && box.top >= band.top && box.bottom <= band.bottom),
      rects: { band: rect(band), fox: rect(fox), text } };
  });
  const { rects, ...checks } = geometry;
  await writeFile(join(artifacts, `inicio-geometry-${role}-${width}.json`), JSON.stringify(geometry, null, 2));
  if (checks.overflow || !checks.foxWhole || !checks.textClear || !checks.textInside)
    await page.screenshot({ path: join(artifacts, `inicio-geometry-failure-${role}-${width}.png`), fullPage: true }).catch(() => {});
  assert.deepEqual(checks, { overflow: false, foxWhole: true, textClear: true, textInside: true }, `${role}/${width}: ${JSON.stringify(rects)}`);
}

async function capturedInvitation(inbox, email, id) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    const response = await fetch(`${inbox}/api/v1/messages`); assert.equal(response.status, 200);
    const messages = await response.json();
    for (const item of messages.messages.filter(item => item.To.some(to => to.Address === email))) {
      const detailResponse = await fetch(`${inbox}/api/v1/message/${item.ID}`); assert.equal(detailResponse.status, 200);
      const detail = await detailResponse.json();
      const link = /http:\/\/127\.0\.0\.1:\d+\/mis-aulas\?invitacion=[a-f0-9-]{36}/i.exec(detail.Text)?.[0];
      if (link && new URL(link).searchParams.get('invitacion') === id) return link;
    }
    await delay(100);
  }
  throw new Error('Actual captured invitation unavailable; fixture preparation failed');
}

test('P9 actual Inicio, exclusive account roles, safe news and additive account navigation', { timeout: 330000 }, async t => {
  const artifacts = await mkdtemp(join(tmpdir(), 'foxmind-p9-home-'));
  console.log(`P9 Home screenshot scratch: ${artifacts}`);
  await withP4IntegrationRuntime(async runtime => {
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      const peerContext = await browser.newContext();
      const peer = await peerContext.newPage();
      const otherTeacher = await (await browser.newContext()).newPage();
      const empty = await (await browser.newContext()).newPage();
      const anonymous = await (await browser.newContext()).newPage();
      const suffix = Date.now(), teacherEmail = `p9-home-a-${suffix}@example.test`, peerEmail = `p9-home-b-${suffix}@example.test`, emptyEmail = `p9-home-empty-${suffix}@example.test`;
      const errors = []; trackPageErrors(page, errors);
      const admissionStarted = Date.now(), admissionCounts = new Map(), admissionLimited = [], admissionPending = new Set();
      for (const [label, current] of [['main', page], ['peer', peer], ['other-teacher', otherTeacher], ['empty', empty], ['anonymous', anonymous]]) {
        current.on('request', request => {
          const path = new URL(request.url()).pathname;
          if (!path.startsWith('/api/v1/')) return;
          const key = `${label} ${request.method()} ${path}`;
          admissionCounts.set(key, (admissionCounts.get(key) ?? 0) + 1);
        });
        current.on('response', response => {
          const path = new URL(response.url()).pathname;
          if (!path.startsWith('/api/v1/') || response.status() !== 429) return;
          const limited = { label, method: response.request().method(), path, status: 429,
            retryAfter: response.headers()['retry-after'] ?? null, elapsedMs: Date.now() - admissionStarted };
          admissionLimited.push(limited);
          const pending = response.json().then(body => { limited.code = body.error?.code ?? body.code ?? null; })
            .catch(() => { limited.code = 'UNREADABLE_ERROR_BODY'; });
          admissionPending.add(pending); void pending.finally(() => admissionPending.delete(pending));
        });
      }
      const admissionSnapshot = () => ({ limited: admissionLimited,
        counts: [...admissionCounts].sort(([left], [right]) => left.localeCompare(right)).map(([request, count]) => ({ request, count })) });
      const pendingHomeReads = new Set();
      let documentGeneration = 0;
      const readEvidence = new Map();
      const watched = request => request.method() === 'GET' && [...listPaths, '/api/v1/classrooms/notifications/page', '/api/v1/home'].includes(new URL(request.url()).pathname);
      peer.on('request', request => {
        if (request.isNavigationRequest() && request.frame() === peer.mainFrame()) documentGeneration += 1;
        if (watched(request)) { pendingHomeReads.add(request); readEvidence.set(request, { generation: documentGeneration }); }
      });
      peer.on('domcontentloaded', () => {
        // A new document cannot receive the prior document's fetch state updates.
        // Keep every current-document read, including reads across Next client navigation.
        for (const request of pendingHomeReads) {
          if (readEvidence.get(request)?.generation < documentGeneration) pendingHomeReads.delete(request);
        }
      });
      peer.on('response', response => { const value = readEvidence.get(response.request()); if (value) value.status = response.status(); });
      peer.on('requestfinished', request => pendingHomeReads.delete(request));
      peer.on('requestfailed', request => pendingHomeReads.delete(request));
      const drainHomeReads = async path => {
        const current = () => [...pendingHomeReads].filter(request => new URL(request.url()).pathname === path);
        const deadline = Date.now() + 30000;
        while (current().length && Date.now() < deadline) await delay(20);
        assert.equal(current().length, 0, `Observe the affected endpoint completing before transport changes: ${JSON.stringify({ path, documentGeneration,
          pending: current().map(request => ({ ...readEvidence.get(request), failure: request.failure()?.errorText })) })}`);
      };
      let failed = false;
      const check = (name, operation) => t.test(name, { skip: failed ? 'Prior shared journey failed' : false }, async () => {
        try { await operation(); } catch (error) {
          failed = true;
          const diagnostics = [];
          for (const [label, current] of [['main', page], ['peer', peer], ['empty', empty], ['anonymous', anonymous]]) {
            const alerts = await homeAlertOwners(current).catch(failure => [{ captureError: failure.message }]);
            diagnostics.push({ label, path: new URL(current.url()).pathname, alerts });
          }
          await Promise.all([...admissionPending]);
          const admission = admissionSnapshot();
          console.error('P9 Home alert ownership', JSON.stringify({ name, diagnostics, admission }));
          await writeFile(join(artifacts, 'failure-alert-ownership.json'), JSON.stringify({ name, diagnostics, admission }, null, 2))
            .catch(failure => console.error('P9 Home diagnostic artifact unavailable', failure.message));
          throw error;
        }
      });
      let student, roomA, roomB, notification, ownDraft;

      await check('signed-out and unverified Home gates keep the exact explicit destination', async () => {
        await anonymous.goto(`${runtime.origin}/inicio`);
        await anonymous.waitForURL(url => url.pathname === '/sign-in' && url.searchParams.get('next') === '/inicio');
        assert.equal(await anonymous.locator(anyRoomCard).count(), 0);
        await account(page, runtime.origin, runtime.inbox, teacherEmail, async () => {
          await page.goto(`${runtime.origin}/inicio`);
          await page.waitForURL(url => url.pathname === '/verify-email' && url.searchParams.get('next') === '/inicio');
          assert.equal(await page.locator(anyRoomCard).count(), 0);
        }, 'teacher');
        await page.getByRole('link', { name: 'Ir a Inicio', exact: true }).click();
        await page.waitForURL('**/inicio');
      });

      await check('new verified accounts have honest empty groups and usable create/join actions', async () => {
        student = await account(peer, runtime.origin, runtime.inbox, peerEmail, undefined, 'student');
        await account(empty, runtime.origin, runtime.inbox, emptyEmail, undefined, 'student');
        await page.getByRole('button', { name: 'Crear mi primera aula' }).waitFor();
        // Delay forwarding the real aggregate response, never replace its data.
        let release;
        const barrier = new Promise(resolve => { release = resolve; });
        const hold = async route => { await barrier; await route.continue(); };
        await empty.route('**/api/v1/home?*', hold);
        const pending = waitRead(empty, '/api/v1/home');
        try {
          await empty.goto(`${runtime.origin}/inicio`);
          await empty.locator('.fmr-inicio[aria-busy="true"]').getByRole('status')
            .filter({ hasText: 'Estamos preparando tus próximos pasos…' }).waitFor();
          assert.equal(await empty.locator(anyRoomCard).count(), 0);
        } finally { release(); }
        const data = await settledHome(empty, await pending, 'student');
        assert.equal(data.memberships.study, 0); assert.equal(data.memberships.teach, 0);
        await empty.unroute('**/api/v1/home?*', hold);
        assert.equal(await empty.getByRole('button', { name: /Crear.*aula/ }).count(), 0);
        await empty.locator('.fmr-inicio-banda').getByRole('button', { name: 'Ingresar con un código', exact: true }).click();
        await empty.getByRole('dialog', { name: 'Ingresar a un aula', exact: true }).getByLabel('Código del aula').waitFor();
        await empty.getByRole('dialog', { name: 'Ingresar a un aula', exact: true })
          .getByRole('button', { name: 'Cerrar', exact: true }).click();
        assert.equal((await api(empty, 'GET', '/classrooms')).status, 200);
      });

      await check('actual plan scanning and explicit enrollment prepare opposite scoped roles and private drafts', async () => {
        roomA = await classroom(page, peer, 'P9 Teaching A');
        await account(otherTeacher, runtime.origin, runtime.inbox, `p9-home-other-${suffix}@example.test`, undefined, 'teacher');
        roomB = await classroom(otherTeacher, peer, 'P9 Studying B');
        ownDraft = (await api(page, 'POST', '/classrooms/drafts', {})); assert.equal(ownDraft.status, 200);
        assert.equal((await api(page, 'PATCH', `/classrooms/drafts/${ownDraft.body.id}`, { revision: ownDraft.body.revision, payload: { name: 'Only my private draft' } })).status, 200);
        const foreign = await api(otherTeacher, 'POST', '/classrooms/drafts', {}); assert.equal(foreign.status, 200);
        assert.equal((await api(otherTeacher, 'PATCH', `/classrooms/drafts/${foreign.body.id}`, { revision: foreign.body.revision, payload: { name: 'Peer private draft' } })).status, 200);
        const invitation = await api(page, 'POST', `/classrooms/${roomA.id}/invitations`, { email: emptyEmail }); assert.equal(invitation.status, 200);
        await capturedInvitation(runtime.inbox, emptyEmail, invitation.body.id);
        const mine = await api(page, 'GET', '/classrooms'); assert.equal(mine.status, 200);
        assert.deepEqual(mine.body.teach.map(item => item.id), [roomA.id]);
        assert.deepEqual(mine.body.study, []);
        const drafts = await api(page, 'GET', '/classrooms/drafts'); assert.equal(drafts.status, 200);
        assert.deepEqual(drafts.body.map(item => item.id), [ownDraft.body.id]);
        assert.equal((await api(page, 'GET', '/classrooms/invitations')).body.length, 0);
        await rejectSame(runtime.db, () => api(page, 'GET', `/classrooms/drafts/${foreign.body.id}`), 403);
        const emptyHome = await openHome(empty, runtime.origin, 'student');
        assert.equal(emptyHome.setup.drafts, 0); assert.equal(emptyHome.setup.invitations, 1);
        assert.deepEqual((await api(empty, 'GET', '/classrooms')).body, { teach: [], study: [] });
      });

      await check('Inicio preserves role-scoped classroom context, permitted entry and global navigation', async () => {
        const home = await openHome(page, runtime.origin, 'teacher');
        assert.equal(home.memberships.teach, 1); assert.equal(home.memberships.study, 0);
        const studentHome = await openHome(peer, runtime.origin, 'student');
        assert.equal(studentHome.memberships.teach, 0);
        assert.equal(studentHome.memberships.study, 2);
        assert.equal(studentHome.modules.classrooms.status, 'ready');
        assert.equal(home.modules.classrooms.status, 'ready');
        const classrooms = home.modules.classrooms.items;
        assert.ok(classrooms.some(item => item.classroom.id === roomA.id && item.classroom.role === 'teacher'));
        assert.ok(studentHome.modules.classrooms.items.some(item => item.classroom.id === roomB.id && item.classroom.role === 'student'));
        const region = roomsRegion(page, 'teacher');
        await region.getByRole('heading', { name: 'Tus aulas', exact: true }).waitFor();
        const teach = roomCards(page, 'teacher').filter({ has: roomName(page, 'teacher', 'P9 Teaching A') });
        const study = roomCard(peer, 'P9 Studying B');
        assert.ok(classrooms.every(item => item.classroom.role === 'teacher'), 'Teacher aggregate never includes a foreign student scope');
        assert.ok(studentHome.modules.classrooms.items.every(item => item.classroom.role === 'student'), 'Student aggregate never includes teacher scope');
        const activeTeacher = classrooms.filter(item => !item.classroom.archived);
        assert.deepEqual(activeTeacher.map(item => item.classroom.id), [roomA.id], 'Only the owned active classroom is eligible for teacher focus');
        await teach.waitFor();
        assert.match(await teach.getAttribute('href'), new RegExp(`/aulas/${roomA.id}/plan$`));
        assert.equal(await roomCards(page, 'teacher').count(), 1, 'Only the owned active classroom is shown in the current cards');
        assert.equal(await region.getByText('P9 Studying B').count(), 0, 'Foreign classroom is absent from teacher focus');
        assert.equal(await region.getByText(/Archivada/).count(), 0, 'Archived history is outside the active focus');
        await study.waitFor();
        assert.match(await study.getAttribute('href'), new RegExp(`/aulas/${roomB.id}/plan$`));
        assert.equal(await page.getByRole('switch').count(), 0);
        const detail = waitRead(peer, `/api/v1/classrooms/${roomB.id}`);
        await study.click(); assert.equal((await detail).status(), 200);
        await peer.getByRole('button', { name: 'Compañeros', exact: true }).waitFor();
        assert.equal(await peer.getByRole('button', { name: 'Ajustes', exact: true }).count(), 0);
        const freshTeaching = await openHome(page, runtime.origin, 'teacher');
        const focused = freshTeaching.modules.classrooms.items.find(item => item.classroom.id === roomA.id);
        assert.ok(focused?.nextTopic?.topicId, 'The active fixture classroom has an authorized next topic');
        const nextTopic = focused.nextTopic;
        const teachingDetail = waitRead(page, `/api/v1/classrooms/${roomA.id}`);
        await teach.click();
        const teachingResponse = await teachingDetail; assert.equal(teachingResponse.status(), 200);
        const teachingRoom = await teachingResponse.json();
        assert.equal(teachingRoom.id, roomA.id);
        assert.ok(teachingRoom.units.some(unit => unit.id === nextTopic.unitId && unit.topics.some(topic => topic.id === nextTopic.topicId)), 'Next topic belongs to the freshly authorized classroom detail');
        // El plan como recorrido (5c.2) abre solo el tema siguiente, el mismo que propone Inicio.
        const topicChoice = page.getByRole('region', { name: 'Plan de estudio', exact: true })
          .locator(`[data-topic-choice="${nextTopic.topicId}"]`);
        await page.getByRole('region', { name: nextTopic.topicName, exact: true }).waitFor();
        assert.equal(await topicChoice.getAttribute('aria-expanded'), 'true', 'Current plan navigation preserves the exact topic identifier');
        await page.getByRole('button', { name: 'Ajustes', exact: true }).waitFor();
        await (await navigationLink(page, 'Mis aulas')).click(); await page.waitForURL('**/mis-aulas');
        await page.getByRole('heading', { name: 'Mis aulas', exact: true }).waitFor();
        await (await profileAction(page)).click(); await page.waitForURL('**/profile');
        await (await navigationLink(page, 'Inicio')).click();
        await page.waitForURL('**/inicio');
      });

      await check('real Home news opens only a freshly authorized POST target and focuses the correct Muro', async () => {
        const wall = await api(otherTeacher, 'GET', `/classrooms/${roomB.id}/wall`); assert.equal(wall.status, 200);
        assert.equal((await api(otherTeacher, 'POST', `/classrooms/${roomB.id}/wall`, { revision: wall.body.revision, operation: { action: 'publish', body: 'Actual Inicio news target' } })).status, 200);
        const items = await api(peer, 'GET', '/classrooms/notifications'); assert.equal(items.status, 200);
        notification = items.body.find(item => item.eventType === 'WALL_NOTICE' && item.classroomId === roomB.id); assert.ok(notification);
        await openHome(peer, runtime.origin, 'student');
        const { inbox, data } = await openNotifications(peer);
        assert.ok(data.items.some(item => item.id === notification.id));
        const notice = inbox.locator(`.fmr-nt-fila[data-notice-id="${notification.id}"]`);
        await notice.getByText('P9 Studying B · A', { exact: true }).waitFor();
        await notice.getByRole('heading', { name: 'Nuevo aviso del docente', exact: true }).waitFor();
        const opened = peer.waitForResponse(response => new URL(response.url()).pathname === `/api/v1/classrooms/notifications/${notification.id}/open`);
        await notice.getByRole('button', { name: 'Ir al muro', exact: true }).click();
        const response = await opened; assert.equal(response.status(), 200); assert.equal(response.request().method(), 'POST');
        const target = await response.json(); assert.equal(target.classroomId, roomB.id); assert.equal(target.postId, notification.postId);
        await peer.getByRole('region', { name: 'Muro del aula', exact: true }).waitFor();
        await peer.getByText('Actual Inicio news target', { exact: true }).waitFor();
        await peer.waitForFunction(id => document.activeElement?.dataset.wallId === id, target.postId);
        const flags = await api(peer, 'GET', '/classrooms/notifications'); assert.equal(flags.status, 200);
        assert.ok(flags.body.find(item => item.id === notification.id).readAt);
      });

      await check('PostgreSQL exposes public curriculum progress while unanswered queries remain teacher-only', async () => {
        const path = `/classrooms/${roomA.id}`;
        const detail = await api(page, 'GET', path);
        assert.equal(detail.status, 200);
        const topic = detail.body.units[0].topics[0];
        assert.equal((await api(page, 'POST', `${path}/plan`, {
          revision: detail.body.revision, operation: { action: 'setTopicState', id: topic.id, status: 'TAUGHT' },
        })).status, 200);
        const wall = async actor => {
          let result = await api(actor, 'GET', `${path}/wall`);
          if (result.status === 429) {
            assert.equal(result.body.error.code, 'RATE_LIMITED');
            const header = result.headers['retry-after'];
            assert.match(header ?? '', /^\d+$/, 'Wall fixture read needs an actual decimal Retry-After');
            const seconds = Number(header);
            assert.ok(Number.isSafeInteger(seconds) && seconds >= 1 && seconds <= 60);
            const started = Date.now();
            await delay(seconds * 1000);
            const waitedMs = Date.now() - started;
            assert.ok(waitedMs >= seconds * 1000);
            result = await api(actor, 'GET', `${path}/wall`);
            console.log('P9 wall fixture read admission', JSON.stringify({ path: `${path}/wall`, retryAfter: header, waitedMs, status: result.status }));
          }
          assert.equal(result.status, 200);
          return result.body;
        };
        const change = async (actor, operation) => {
          const { revision } = await wall(actor);
          assert.equal((await api(actor, 'POST', `${path}/wall`, { revision, operation })).status, 200);
        };
        const question = '¿Cómo repasamos el primer tema?';
        await change(peer, { action: 'publish', body: question });
        const post = (await wall(page)).posts.find(item => item.body === question);
        assert.ok(post);
        await change(peer, { action: 'reply', postId: post.id, body: 'Aclaro mi consulta' });
        const teacherHome = await openHome(page, runtime.origin, 'teacher');
        assert.deepEqual(teacherHome.modules.classrooms.items.find(item => item.id === roomA.id).planProgress, { taught: 1, total: 2 });
        assert.ok(teacherHome.modules.queries.items.some(item => item.id === post.id));
        assert.equal(teacherHome.modules.queries.totalItems, 1, 'Unanswered query counter is the actual authorized total');
        assert.equal(teacherHome.modules.materials.totalItems, null, 'Recent materials keep their unknown total contract');
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].filter(image => image.getClientRects().length).map(image => image.decode()));
        });
        const populatedQueries = page.getByRole('tablist', { name: 'Por acompañar', exact: true }).getByRole('tab', { name: /^Consultas/ });
        assert.match(await populatedQueries.innerText(), /Consultas\s*1$/, 'The populated screenshot must include the actual query counter');
        await page.screenshot({ path: join(artifacts, 'inicio-teacher-populated-1280.png'), fullPage: true });
        await assertPublicPlanCards(page, teacherHome.modules.classrooms.items, 'teacher');
        const queryWidget = page.locator('section[aria-labelledby="inicio-acompanar-titulo"]');
        await populatedQueries.click();
        await queryWidget.locator('button.fmr-inicio-renglon').filter({ hasText: question }).waitFor();
        assert.equal(await queryWidget.locator('button.fmr-inicio-renglon').count(), 1);
        const queryDetail = waitRead(page, `/api/v1/classrooms/${roomA.id}`);
        await queryWidget.locator('button.fmr-inicio-renglon').filter({ hasText: question }).click();
        assert.equal((await queryDetail).status(), 200);
        await page.getByText(question, { exact: true }).waitFor();
        const learnerHome = await openHome(peer, runtime.origin, 'student');
        const learnerRooms = learnerHome.modules.classrooms.items;
        assert.deepEqual(learnerRooms.find(item => item.classroom.id === roomA.id).planProgress, { taught: 1, total: 2 }, 'Plan progress is public curriculum metadata for current students');
        assert.deepEqual(learnerRooms.find(item => item.classroom.id === roomB.id).planProgress, { taught: 0, total: 2 });
        for (const item of learnerRooms) for (const privateField of ['finalGrade', 'grade', 'overallFeedback', 'rubricMarks', 'aiGradingRubric']) {
          assert.equal(Object.hasOwn(item, privateField), false, `Classroom metadata must not contain private grading field ${privateField}`);
        }
        assert.equal(learnerHome.modules.queries.status, 'not-applicable');
        await assertPublicPlanCards(peer, learnerRooms);
        await change(page, { action: 'reply', postId: post.id, body: 'Repasemos con el plan.' });
        const answered = await openHome(page, runtime.origin, 'teacher');
        assert.equal(answered.modules.queries.status, 'ready');
        assert.ok(!answered.modules.queries.items.some(item => item.id === post.id));
        assert.equal(answered.modules.queries.totalItems, 0);
        await populatedQueries.click();
        await queryWidget.getByText('Nadie dejó una consulta todavía.', { exact: true }).waitFor();
        assert.match(await populatedQueries.innerText(), /Consultas\s*0$/);
        assert.equal(await queryWidget.locator('button.fmr-inicio-renglon').count(), 0);
        const reply = (await wall(page)).posts.find(item => item.id === post.id).replies.find(item => item.body === 'Repasemos con el plan.');
        await change(page, { action: 'removeReply', id: reply.id, confirm: true });
        const reopened = await openHome(page, runtime.origin, 'teacher');
        assert.ok(reopened.modules.queries.items.some(item => item.id === post.id));
        assert.equal(reopened.modules.queries.totalItems, 1);
      });

      await check('archive indicators and removal reflect current membership without restoring cached notification access', async () => {
        // Four real accounts share one IP budget. Do not compress their prior block
        // and the archive/re-admission block into the same real 60-second window.
        await drainHomeReads('/api/v1/home');
        const pacingStarted = Date.now();
        console.log(`P9 fixture archive boundary: prior elapsed=${pacingStarted - admissionStarted}ms; waiting one real60_001ms admission window`);
        await delay(60_001);
        console.log(`P9 fixture archive boundary resumed after ${Date.now() - pacingStarted}ms; ${JSON.stringify(admissionSnapshot())}`);
        const detail = await api(page, 'GET', `/classrooms/${roomA.id}`); assert.equal(detail.status, 200);
        assert.equal((await api(page, 'POST', `/classrooms/${roomA.id}/archive`, { revision: detail.body.revision, archived: true })).status, 200);
        const archivedTeacher = await openHome(page, runtime.origin, 'teacher');
        const archivedRoom = archivedTeacher.modules.classrooms.items.find(item => item.id === roomA.id);
        assert.ok(archivedRoom?.classroom.archived && !('planProgress' in archivedRoom));
        assert.equal(archivedTeacher.modules.queries.status, 'not-applicable');
        assert.equal((await api(otherTeacher, 'POST', `/classrooms/${roomB.id}/members/${student.id}/remove`, {})).status, 200);
        const archivedHome = await openHome(peer, runtime.origin, 'student');
        assert.equal(archivedHome.memberships.study, 0);
        assert.equal(archivedHome.modules.classrooms.status, 'ready');
        assert.ok(!archivedHome.modules.classrooms.items.some(item => item.classroom.id === roomB.id));
        const collectionSession = waitRead(peer, '/api/v1/auth/session');
        await (await navigationLink(peer, 'Mis aulas')).click(); await peer.waitForURL('**/mis-aulas');
        let admittedSession = await collectionSession;
        if (admittedSession.status() === 429) {
          const alert = peer.locator('.fmr-h-main > [role="alert"]').filter({ hasText: 'Se alcanzó el límite de intentos.' });
          await alert.waitFor();
          await waitReadCooldown(admittedSession, '/api/v1/auth/session');
          const retriedSession = waitRead(peer, '/api/v1/auth/session');
          await alert.getByRole('button', { name: 'Volver a intentar', exact: true }).click();
          admittedSession = await retriedSession;
        }
        assert.equal(admittedSession.status(), 200, `Archive collection requires an admitted session before its controls can mount: ${JSON.stringify({ path: new URL(admittedSession.url()).pathname, retryAfter: admittedSession.headers()['retry-after'] ?? null, admission: admissionSnapshot() })}`);
        await peer.getByRole('heading', { name: 'Mis aulas', exact: true }).waitFor();
        await peer.getByRole('tab', { name: /^Archivadas/ }).click();
        const archived = peer.getByRole('link', { name: /^Entrar al aula P9 Teaching A( · |$)/ });
        assert.equal(await archived.getAttribute('href'), `/aulas/${roomA.id}/plan`);
        await archived.getByText(/Archivada/).waitFor();
        await rejectSame(runtime.db, () => api(peer, 'POST', `/classrooms/notifications/${notification.id}/open`, {}), 403);
        const invited = await api(otherTeacher, 'POST', `/classrooms/${roomB.id}/invitations`, { email: peerEmail }); assert.equal(invited.status, 200);
        const link = await capturedInvitation(runtime.inbox, peerEmail, invited.body.id);
        const pending = waitLists(peer); await peer.goto(link);
        assert.equal(new URL(peer.url()).searchParams.get('invitacion'), invited.body.id);
        for (const response of await pending) {
          assert.equal(response.status(), 200);
          if (new URL(response.url()).pathname === '/api/v1/classrooms/invitations') {
            assert.ok((await response.json()).some(item => item.id === invited.body.id));
          }
        }
        const selected = peer.getByRole('dialog', { name: 'Hay un lugar para vos', exact: true }); await selected.waitFor();
        await selected.getByRole('heading', { name: 'P9 Studying B', exact: true }).waitFor();
        assert.ok(!(await api(peer, 'GET', '/classrooms')).body.study.some(item => item.id === roomB.id),
          'Opening an invitation is not enrollment');
        const accepted = peer.waitForResponse(response => new URL(response.url()).pathname === `/api/v1/classrooms/invitations/${invited.body.id}/accept`);
        await selected.getByRole('button', { name: 'Sumarme a esta aula', exact: true }).click(); assert.equal((await accepted).status(), 200);
        await openHome(peer, runtime.origin, 'student');
        await roomCard(peer, 'P9 Studying B').waitFor();
      });

      await check('real offline failure conceals old cards and visible manual retry restores fresh successful lists', async () => {
        await openHome(peer, runtime.origin, 'student');
        await drainHomeReads('/api/v1/home');
        await peerContext.setOffline(true);
        await refreshHomeByFocus(peer);
        await peer.locator('.fmr-inicio .fmr-estado-error').getByRole('button', { name: 'Reintentar', exact: true }).waitFor();
        assert.equal(await peer.locator(anyRoomCard).count(), 0, 'Failed refresh must not present stale classroom cards as current');
        await peerContext.setOffline(false);
        const notificationRequests = [];
        const captureNotification = request => {
          if (request.method() === 'GET' && new URL(request.url()).pathname === '/api/v1/classrooms/notifications/page') notificationRequests.push(request);
        };
        peer.on('request', captureNotification);
        try {
          const homeResponse = waitRead(peer, '/api/v1/home');
          await peer.locator('.fmr-inicio .fmr-estado-error').getByRole('button', { name: 'Reintentar', exact: true }).click();
          assert.equal((await homeResponse).status(), 200);
          await roomCard(peer, 'P9 Studying B').waitFor();
          assert.equal(notificationRequests.length, 0, 'Home retry does not fetch independently owned notifications');
        } finally { peer.off('request', captureNotification); }
        const { inbox, data } = await openNotifications(peer);
        assert.ok(data.items.some(item => item.classroomId === roomB.id && item.eventType === 'WALL_NOTICE'));
        await drainHomeReads('/api/v1/classrooms/notifications/page');
        await peerContext.setOffline(true);
        await inbox.getByRole('group', { name: 'Estado de lectura', exact: true })
          .getByRole('button', { name: /^Sin leer/ }).click();
        await inbox.getByRole('alert').waitFor();
        assert.ok((await inbox.getByRole('alert').innerText()).length > 0, 'Observe independently owned notification error');
        assert.equal(await inbox.locator('.fmr-nt-fila').count(), 0, 'Failed inbox read must not display stale rows');
        await peerContext.setOffline(false);
        const notificationResponse = waitRead(peer, '/api/v1/classrooms/notifications/page');
        await inbox.getByRole('button', { name: 'Actualizar notificaciones', exact: true }).click();
        let recovered = await notificationResponse;
        if (recovered.status() === 429) {
          await inbox.getByRole('alert').waitFor();
          await waitReadCooldown(recovered, '/api/v1/classrooms/notifications/page');
          const retry = waitRead(peer, '/api/v1/classrooms/notifications/page');
          await inbox.getByRole('button', { name: 'Actualizar notificaciones', exact: true }).click();
          recovered = await retry;
        }
        assert.equal(recovered.status(), 200);
        assert.equal(await recovered.finished(), null);
        assert.ok(Array.isArray((await recovered.json()).items));
        await inbox.locator('.fmr-nt-lista[aria-busy="false"]').waitFor();
        assert.equal(await inbox.getByRole('alert').count(), 0);
        const backHome = waitRead(peer, '/api/v1/home');
        await (await navigationLink(peer, 'Inicio')).click();
        await settledHome(peer, await backHome, 'student');
        await drainHomeReads('/api/v1/home');
        await assertHomeRecoveryOwners(peer);

      });

      await check('320/375/1280 Home remains keyboard reachable, focused and overflow free with real data', async () => {
        for (const [role, current] of [['teacher', page], ['student', peer]]) for (const width of [320, 375, 1280]) {
          await current.setViewportSize({ width, height: 900 });
          await assertBand(current, width, artifacts, role);
          assert.equal(await current.getByRole('button', { name: 'Actualizar Inicio', exact: true }).count(), 0);
          assert.equal(await current.locator('.fm-home-resources,.fm3d-shell-location,.fm3d-shell-avatar').count(), 0);
          const homeButton = await navigationLink(current, 'Inicio');
          await homeButton.focus(); assert.equal(await homeButton.evaluate(element => document.activeElement === element), true);
          assert.notEqual(await homeButton.evaluate(element => getComputedStyle(element).outlineStyle), 'none');
          await current.keyboard.press('Tab');
          assert.equal(await (await navigationLink(current, 'Mis aulas')).evaluate(element => document.activeElement === element), true);
          if (width === 320) {
            await openNotifications(current);
            const menu = current.getByRole('button', { name: 'Abrir menú', exact: true });
            await menu.press('Enter');
            const drawer = current.getByRole('dialog', { name: 'Menú', exact: true });
            await drawer.waitFor();
            await current.keyboard.press('Escape');
            await drawer.waitFor({ state: 'hidden' });
            assert.equal(await menu.evaluate(element => document.activeElement === element), true, 'Escape restores focus to the current navigation control');
            const backHome = waitRead(current, '/api/v1/home');
            await (await navigationLink(current, 'Inicio')).press('Enter');
            await settledHome(current, await backHome, role);
          }
          await current.screenshot({ path: join(artifacts, `inicio-${role}-${width}.png`), fullPage: true });
        }
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const motion = await (await navigationLink(page, 'Inicio')).evaluate(element => ({
          reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
          duration: getComputedStyle(element).transitionDuration, scroll: getComputedStyle(element).scrollBehavior,
        }));
        assert.equal(motion.reduced, true); assert.ok(motion.duration.endsWith('s'));
        assert.equal(Number(motion.duration.slice(0, -1)), 0.00001); assert.equal(motion.scroll, 'auto');
        assert.deepEqual(errors, []);
      });

      await check('private draft continuation keeps navigation hidden while the wizard owns saving', async () => {
        const received = new Map();
        const initiated = new WeakSet();
        const captureRequest = request => {
          if (request.method() === 'GET' && listPaths.includes(new URL(request.url()).pathname)) initiated.add(request);
        };
        const capture = response => {
          const path = new URL(response.url()).pathname;
          if (response.request().method() === 'GET' && listPaths.includes(path) && initiated.has(response.request())) received.set(path, response);
        };
        page.on('request', captureRequest);
        page.on('response', capture);
        let responses;
        try {
          const pendingSession = waitRead(page, '/api/v1/auth/session');
          await (await navigationLink(page, 'Mis aulas')).click();
          await page.waitForURL('**/mis-aulas');
          let session = await pendingSession;
          if (session.status() === 429) {
            const alert = page.locator('.fmr-h-main > [role="alert"]').filter({ hasText: 'Se alcanzó el límite de intentos.' });
            await alert.waitFor();
            await waitReadCooldown(session, '/api/v1/auth/session');
            const retry = waitRead(page, '/api/v1/auth/session');
            await alert.getByRole('button', { name: 'Volver a intentar', exact: true }).click();
            session = await retry;
          }
          assert.equal(session.status(), 200);
          const deadline = Date.now() + 30000;
          while (received.size < listPaths.length && Date.now() < deadline) await delay(20);
          assert.equal(received.size, listPaths.length, 'All collection reads require real completed responses');
          responses = listPaths.map(path => received.get(path));
        } finally { page.off('response', capture); page.off('request', captureRequest); }
        const limited = responses.filter(response => response.status() === 429);
        if (limited.length) {
          const waits = await Promise.all(limited.map(response => limitedReadSeconds(response, new URL(response.url()).pathname)));
          for (const [index, response] of responses.entries()) if (response.status() === 429) {
            const label = ['tus aulas', 'tus borradores', 'tus invitaciones'][index];
            await page.locator('.fmr-coleccion-principal').getByRole('alert').filter({ hasText: `No pudimos cargar ${label}.` }).waitFor();
          }
          const longest = waits.indexOf(Math.max(...waits));
          await waitReadCooldown(limited[longest], new URL(limited[longest].url()).pathname);
          const settled = [...responses];
          for (const [index, response] of responses.entries()) {
            if (response.status() !== 429) continue;
            const retry = waitRead(page, listPaths[index]);
            const label = ['tus aulas', 'tus borradores', 'tus invitaciones'][index];
            const alert = page.locator('.fmr-coleccion-principal').getByRole('alert').filter({ hasText: `No pudimos cargar ${label}.` });
            await alert.getByRole('button', { name: 'Reintentar', exact: true }).click();
            settled[index] = await retry;
            assert.equal(settled[index].status(), 200, `Retry for ${label}`);
            await alert.waitFor({ state: 'hidden' });
          }
          await completedListBodies(settled);
        } else await completedListBodies(responses);
        await page.getByRole('tab', { name: /^Borradores/ }).click();
        await page.locator('.fmr-coleccion-borrador').filter({ hasText: 'Only my private draft' }).getByRole('button', { name: 'Retomar', exact: true }).click();
        const draftWizard = page.getByRole('dialog', { name: 'Crear un aula', exact: true });
        await draftWizard.getByRole('textbox', { name: 'Nombre del aula', exact: true }).waitFor();
        assert.equal(await draftWizard.getByRole('textbox', { name: 'Nombre del aula', exact: true }).inputValue(), 'Only my private draft');
        await draftWizard.getByRole('textbox', { name: 'Nombre del aula', exact: true }).focus();
        await page.keyboard.press('Shift+Tab');
        assert.equal(await draftWizard.evaluate(element => element.contains(document.activeElement)), true);
        for (const name of ['Inicio', 'Mi perfil']) {
          for (const link of await page.getByRole('link', { name, exact: true }).all()) {
            await link.evaluate(element => element.focus());
            assert.equal(await draftWizard.evaluate(element => element.contains(document.activeElement)), true);
          }
        }
      });

      await check('ordinary login lands on Inicio; explicit Inicio and revoked-session continuations remain safe', async () => {
        await anonymous.goto(`${runtime.origin}/sign-in`);
        await anonymous.getByLabel('Correo electrónico', { exact: true }).fill(teacherEmail);
        await anonymous.getByLabel('Contraseña', { exact: true }).fill(password);
        await anonymous.getByRole('button', { name: 'Iniciar sesión', exact: true }).click(); await anonymous.waitForURL('**/inicio');
        assert.equal((await api(anonymous, 'POST', '/auth/logout')).status, 204, 'Logout clears the real session and returns the accepted no-content contract');
        await anonymous.goto(`${runtime.origin}/sign-in?next=%2Finicio`);
        await anonymous.getByLabel('Correo electrónico', { exact: true }).fill(teacherEmail);
        await anonymous.getByLabel('Contraseña', { exact: true }).fill(password);
        await anonymous.getByRole('button', { name: 'Iniciar sesión', exact: true }).click(); await anonymous.waitForURL('**/inicio');
        await anonymous.getByRole('region', { name: 'Inicio', exact: true }).getByRole('heading', { name: 'Hola, Files', exact: true }).waitFor();
        assert.equal((await api(anonymous, 'POST', '/auth/logout')).status, 204, 'Logout clears the real session and returns the accepted no-content contract');
        const rejectedHome = waitRead(anonymous, '/api/v1/home');
        await refreshHomeByFocus(anonymous);
        const rejectedResponse = await rejectedHome;
        assert.equal(rejectedResponse.status(), 401); assert.equal((await rejectedResponse.json()).error.code, 'AUTH_REQUIRED');
        await anonymous.waitForURL(url => url.pathname === '/sign-in' && url.searchParams.get('next') === '/inicio');
        assert.equal(await anonymous.locator(anyRoomCard).count(), 0);
      });

      await check('verified account navigation stays reachable without overflow at320/375/1280', async () => {
        const current = waitRead(peer, '/api/v1/account');
        await peer.goto(`${runtime.origin}/profile`);
        let accountResponse = await current;
        if (accountResponse.status() === 429) {
          const owner = peer.locator('#profile-main');
          await owner.getByRole('alert').filter({ hasText: 'Se alcanzó el límite de intentos.' }).waitFor();
          const retryButton = owner.locator('.fmr-pf-error').filter({ hasText: 'No pudimos cargar tus datos.' })
            .getByRole('button', { name: 'Volver a intentar', exact: true });
          await retryButton.waitFor();
          await waitReadCooldown(accountResponse, '/api/v1/account');
          const retry = waitRead(peer, '/api/v1/account');
          await retryButton.click();
          accountResponse = await retry;
        }
        assert.equal(accountResponse.status(), 200);
        // Responsive navigation is resolved anew after each viewport change.
        await (await navigationLink(peer, 'Inicio')).waitFor();
        for (const width of [320, 375, 1280]) {
          await peer.setViewportSize({ width, height: 900 });
          await peer.screenshot({ path: join(artifacts, `profile-navigation-${width}.png`), fullPage: true });
          const metrics = await (await visibleNavigation(peer)).evaluate(element => ({
            overflow: document.documentElement.scrollWidth > innerWidth,
            links: [...element.querySelectorAll('a')].map(link => {
              const bounds = link.getBoundingClientRect();
              return { label: link.textContent, left: bounds.left, right: bounds.right };
            }),
          }));
          assert.equal(metrics.overflow, false, `Account navigation overflow ${width}: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.links.every(link => link.left >= 0 && link.right <= width), `Account navigation must remain reachable ${width}`);
        }
      });
    } finally { await browser.close(); }
  }, { classrooms: true });
});
