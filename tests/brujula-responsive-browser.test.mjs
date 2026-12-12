import { randomUUID } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { openClassroom } from './p6-integration-helpers.mjs';
import { withJourney, ok, request, rootOf, createActivity, startPublic, inviteExplicitly, selectClassroomSection } from './p9-journey-helpers-current.mjs';

test('Brújula real screens: both roles, classroom sections, agenda, account, Foxy availability and peer privacy', { timeout: 330000 }, async () => {
  await withJourney('brujula-layout', async world => {
    const { T, S, P, room, runtime, scratch } = world;
    const capture = async (page, name, widths) => {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode().catch(() => {}))); });
        const geometry = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, heading: document.querySelector('h1')?.textContent }));
        assert.equal(geometry.overflow, false, `${name}/${width}: ${JSON.stringify(geometry)}`);
        assert.ok(geometry.heading, name);
        await page.screenshot({ path: join(scratch, `${name}-${width}.png`), fullPage: true, animations: 'disabled' });
      }
    };
    for (const [role, page] of [['teacher',T.page],['student',S.page]]) {
      for (const route of ['mis-aulas','agenda','profile','settings','notificaciones', ...(role === 'teacher' ? ['foxy-ai'] : [])]) {
        await page.goto(`${runtime.origin}/${route}`);
        await page.locator('h1').waitFor();
        await capture(page, `${role}-${route}`, [390,768,1280,1440]);
      }
      await openClassroom(page,runtime.origin,'P9 brujula-layout classroom');
      const sections = [['plan','Plan'],['wall','Muro'],['library','Biblioteca'],['activities','Actividades'],['progress',role === 'teacher'?'Progreso':'Mi progreso'],['members',role === 'teacher'?'Estudiantes':'Compañeros'],...(role === 'teacher'?[['history','Historial'],['settings','Ajustes']]:[])];
      for (const [key,label] of sections) {
        await selectClassroomSection(page,key,label);
        await capture(page,`${role}-classroom-${key}`,[390,1440]);
      }
    }
    // FX-11 (corte 9): la forma vieja ?chat= redirige a /foxy-ai/<id> y una conversación inválida, a /foxy-ai.
    // Se mira la respuesta del servidor: una conversación que no existe después vuelve a /foxy-ai en el cliente.
    const viejo = randomUUID();
    const redirige = async (desde, hacia) => {
      const respuesta = await T.page.request.get(`${runtime.origin}${desde}`, { maxRedirects: 0 });
      assert.ok([307, 308].includes(respuesta.status()), `${desde} redirige: ${respuesta.status()} ${respuesta.headers().location}`);
      assert.equal(new URL(respuesta.headers().location, runtime.origin).pathname, hacia);
    };
    await redirige(`/foxy-ai?chat=${viejo}`, `/foxy-ai/${viejo}`);
    await redirige('/foxy-ai/no-es-un-id', '/foxy-ai');
    await T.page.goto(`${runtime.origin}/foxy-ai/no-es-un-id`);
    await T.page.waitForURL(url => new URL(url).pathname === '/foxy-ai');
    await T.page.locator('h1').waitFor();
    await inviteExplicitly(world,P);
    const activity = await createActivity(world,'ASSIGNMENT');
    const state = await startPublic(world,activity), id = state.attempt.id, root = rootOf(room);
    for (const suffix of ['history','receipt','grading','result']) {
      assert.equal((await request(P.page,'GET',`${root}/attempts/${id}/${suffix}`)).status,403,`peer ${suffix}`);
    }
    assert.equal((await request(S.page,'GET',`${root}/members/${P.user.id}/progress`)).status,403);
    assert.equal((await request(S.page,'GET','/foxy-ai/conversations')).status,403);
    assert.equal((await ok(S.page,'GET',`${root}/activities/${activity.id}/session`)).attempt.id,id);
  },{peer:true});
});
