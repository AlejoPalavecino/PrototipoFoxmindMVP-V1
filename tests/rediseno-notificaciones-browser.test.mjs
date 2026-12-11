// Corte 13, parte 13a: Notificaciones con el diseño nuevo en la aplicación real, con cuentas sintéticas. La bandeja del
// estudiante y la del docente a 390, 768 y 1280 px sin desborde horizontal; los filtros de lectura y de tipo, marcar una
// y marcar todas; y la invitación abierta encima de la bandeja a 390 px, con «Ahora no» y «Sumarme a esta aula». Las
// capturas quedan en la carpeta de evidencia del recorrido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { withJourney } from './p9-journey-helpers-current.mjs';
import { createActivity, ok, rootOf } from './p9-journey-helpers.mjs';

const desborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const dialogoDesborda = page => page.evaluate(() => { const d = document.querySelector('dialog[open]'); return d.scrollWidth - d.clientWidth; });

test('Notificaciones: la bandeja nueva entra a 390, 768 y 1280 px, filtra, marca y abre la invitación encima', { timeout: 300000 }, async () => {
  await withJourney('notificaciones', async world => {
    const { T, S, P, runtime, room, scratch } = world;
    const muro = await ok(T.page, 'GET', `${rootOf(room)}/wall`);
    await ok(T.page, 'POST', `${rootOf(room)}/wall`, { revision: muro.revision, operation: { action: 'publish', body: 'Mañana traemos el mapa político.' } });
    await createActivity(world, 'QUESTIONNAIRE', { title: 'Cuestionario de geografía' });

    for (const [rol, actor] of [['estudiante', S], ['docente', T]]) {
      const page = actor.page;
      for (const ancho of [390, 768, 1280]) {
        await page.setViewportSize({ width: ancho, height: 900 });
        await page.goto(`${runtime.origin}/notificaciones`);
        await page.getByRole('heading', { name: 'Notificaciones', exact: true, level: 1 }).waitFor();
        const bandeja = page.getByRole('region', { name: 'Tu bandeja de notificaciones', exact: true });
        await bandeja.locator('.fmr-nt-lista[aria-busy="false"]').waitFor();
        await bandeja.getByRole('article').first().waitFor();
        assert.equal(await page.locator('#foxmind-product, .fm3d-theme, .nt-page').count(), 0, 'sin el tema anterior');
        await page.evaluate(() => document.fonts.ready);
        const sobra = await desborde(page);
        assert.ok(sobra <= 0, `${rol} · ${ancho} px: ${sobra} px de desborde`);
        await page.screenshot({ path: join(scratch, `notificaciones-${rol}-${ancho}.png`), fullPage: true });
      }
    }

    // Estudiante: tipo, lectura, marcar una y marcar todas, sin «Deshacer».
    const page = S.page;
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(`${runtime.origin}/notificaciones`);
    const bandeja = page.getByRole('region', { name: 'Tu bandeja de notificaciones', exact: true });
    await bandeja.getByRole('heading', { name: 'Nuevo aviso del docente', exact: true }).waitFor();
    await bandeja.getByRole('group', { name: 'Tipo de notificación', exact: true }).getByRole('button', { name: 'Actividades', exact: true }).click();
    await bandeja.getByRole('heading', { name: 'Nueva actividad publicada', exact: true }).waitFor();
    assert.equal(await bandeja.getByRole('heading', { name: 'Nuevo aviso del docente', exact: true }).count(), 0);
    await bandeja.getByRole('group', { name: 'Tipo de notificación', exact: true }).getByRole('button', { name: 'Todos los tipos', exact: true }).click();
    const aviso = bandeja.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Nuevo aviso del docente', exact: true }) });
    await aviso.getByRole('img', { name: 'Sin leer', exact: true }).waitFor();
    await aviso.getByRole('button', { name: 'Marcar como leída: Nuevo aviso del docente', exact: true }).click();
    await aviso.getByRole('button', { name: 'Marcar como no leída: Nuevo aviso del docente', exact: true }).waitFor();
    assert.equal(await aviso.getByRole('img', { name: 'Sin leer', exact: true }).count(), 0);
    await bandeja.getByRole('group', { name: 'Estado de lectura', exact: true }).getByRole('button', { name: /^Sin leer/ }).click();
    await bandeja.getByRole('heading', { name: 'Nueva actividad publicada', exact: true }).waitFor();
    assert.equal(await bandeja.getByRole('heading', { name: 'Nuevo aviso del docente', exact: true }).count(), 0);
    await page.getByRole('button', { name: 'Marcar todas como leídas', exact: true }).click();
    await page.getByText('Estás al día.', { exact: true }).waitFor();
    await bandeja.getByRole('heading', { name: 'No te queda nada por leer', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Marcar todas como leídas', exact: true }).isDisabled(), true);
    assert.equal(await page.getByText('Deshacer').count(), 0, 'sin «Deshacer» (NO-2)');
    assert.ok((await ok(page, 'GET', '/classrooms/notifications')).every(item => item.readAt));
    await page.screenshot({ path: join(scratch, 'notificaciones-estudiante-al-dia-390.png'), fullPage: true });

    // Invitación: se abre encima de la bandeja, «Ahora no» no responde y «Sumarme a esta aula» suma con una sola escritura.
    const invitacion = await ok(T.page, 'POST', `${rootOf(room)}/invitations`, { email: P.email });
    const otro = P.page;
    await otro.setViewportSize({ width: 390, height: 900 });
    await otro.goto(`${runtime.origin}/notificaciones`);
    const suya = otro.getByRole('region', { name: 'Tu bandeja de notificaciones', exact: true });
    const fila = suya.getByRole('article').filter({ has: otro.getByRole('button', { name: 'Revisar invitación', exact: true }) });
    await fila.getByRole('button', { name: 'Revisar invitación', exact: true }).click();
    let dialogo = otro.getByRole('dialog', { name: 'Hay un lugar para vos', exact: true });
    await dialogo.getByRole('heading', { name: `P9 ${world.label} classroom`, exact: true }).waitFor();
    await otro.waitForTimeout(400); // el diálogo entra con una animación de 0,24 s
    assert.ok(await dialogoDesborda(otro) <= 0, 'la invitación se desborda a 390 px');
    await otro.screenshot({ path: join(scratch, 'notificaciones-invitacion-390.png') });
    await dialogo.getByRole('button', { name: 'Ahora no', exact: true }).click();
    await dialogo.waitFor({ state: 'hidden' });
    assert.equal((await ok(otro, 'GET', '/classrooms/invitations')).some(item => item.id === invitacion.id), true, '«Ahora no» no responde');
    await fila.getByRole('button', { name: 'Revisar invitación', exact: true }).click();
    dialogo = otro.getByRole('dialog', { name: 'Hay un lugar para vos', exact: true });
    const aceptada = otro.waitForResponse(r => new URL(r.url()).pathname === `/api/v1/classrooms/invitations/${invitacion.id}/accept`);
    await dialogo.getByRole('button', { name: 'Sumarme a esta aula', exact: true }).click();
    assert.equal((await aceptada).status(), 200);
    await otro.getByRole('status').filter({ hasText: /^Ya sos parte de / }).waitFor();
    await otro.screenshot({ path: join(scratch, 'notificaciones-invitacion-aceptada-390.png'), fullPage: true });
  }, { peer: true });
});
