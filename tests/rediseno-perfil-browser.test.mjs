// Corte 13, parte 13b: Mi perfil con el diseño nuevo en la aplicación real, con cuentas sintéticas. La pantalla del
// estudiante y la del docente a 390, 768 y 1280 px sin desborde horizontal ni el tema anterior; /settings lleva a
// /profile; el nombre y el avatar se guardan y el menú los muestra; descartar vuelve a lo guardado; y una contraseña
// que no coincide se rechaza sin pedir nada a la API. La eliminación de cuenta sigue apagada por su bandera. Las
// capturas quedan en la carpeta de evidencia del recorrido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { withJourney } from './p9-journey-helpers-current.mjs';
import { ok } from './p9-journey-helpers.mjs';

const desborde = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const dialogoDesborda = page => page.evaluate(() => { const d = document.querySelector('dialog[open]'); return d.scrollWidth - d.clientWidth; });

test('Mi perfil: una sola pantalla a 390, 768 y 1280 px, guarda nombre y avatar y conserva las reglas de la cuenta', { timeout: 300000 }, async () => {
  await withJourney('perfil', async world => {
    const { T, S, runtime, scratch } = world;

    for (const [rol, actor] of [['estudiante', S], ['docente', T]]) {
      const page = actor.page;
      for (const ancho of [390, 768, 1280]) {
        await page.setViewportSize({ width: ancho, height: 900 });
        await page.goto(`${runtime.origin}/profile`);
        await page.getByRole('heading', { name: 'Mi perfil', exact: true, level: 1 }).waitFor();
        await page.getByRole('form', { name: 'Tus datos', exact: true }).waitFor();
        for (const seccion of ['Saldo de IA', 'Contraseña', 'Tu cuenta']) await page.getByRole('heading', { name: seccion, exact: true, level: 2 }).waitFor();
        assert.equal(await page.locator('#foxmind-product, .fm3d-theme, .entry-page').count(), 0, 'sin el tema anterior');
        assert.equal(await page.getByRole('button', { name: 'Eliminar cuenta', exact: true }).count(), 0, 'la eliminación sigue apagada por su bandera');
        await page.evaluate(() => document.fonts.ready);
        const sobra = await desborde(page);
        assert.ok(sobra <= 0, `${rol} · ${ancho} px: ${sobra} px de desborde`);
        await page.screenshot({ path: join(scratch, `perfil-${rol}-${ancho}.png`), fullPage: true });
      }
    }

    const page = T.page;
    await page.setViewportSize({ width: 1280, height: 900 });
    // /settings se retiró: la dirección vieja lleva a Mi perfil desde el servidor.
    await page.goto(`${runtime.origin}/settings`);
    await page.waitForURL(url => url.pathname === '/profile');
    const cuenta = await ok(page, 'GET', '/account');
    const datos = page.getByRole('form', { name: 'Tus datos', exact: true });
    const nombre = datos.getByLabel('Nombre', { exact: true });
    await nombre.waitFor();
    assert.equal(await datos.getByLabel('Correo electrónico', { exact: true }).getAttribute('readonly'), '', 'el correo es sólo de lectura (PE-1)');

    // Descartar vuelve a lo guardado sin escribir.
    const escrituras = [];
    page.on('request', request => { if (new URL(request.url()).pathname === '/api/v1/account' && request.method() === 'PATCH') escrituras.push(request); });
    await nombre.fill('Borrador sin guardar');
    await page.getByText('Tenés cambios sin guardar.', { exact: true }).waitFor();
    await datos.getByRole('button', { name: 'Descartar cambios', exact: true }).click();
    assert.equal(await nombre.inputValue(), cuenta.firstName);
    assert.equal(escrituras.length, 0);

    // Nombre y avatar: el diálogo ofrece el catálogo; se guardan juntos y el menú los toma.
    await nombre.fill('Docente Nueva');
    await datos.getByRole('button', { name: 'Cambiar avatar', exact: true }).click();
    const dialogo = page.getByRole('dialog', { name: 'Elegí tu avatar', exact: true });
    await dialogo.locator('input[name="profile-preview-avatar"][value="foxy-reader"]').check();
    await page.waitForTimeout(400); // el diálogo entra con una animación de 0,24 s
    await page.screenshot({ path: join(scratch, 'perfil-avatar-1280.png') });
    await dialogo.getByRole('button', { name: 'Usar este avatar', exact: true }).click();
    await dialogo.waitFor({ state: 'hidden' });
    const guardado = page.waitForResponse(r => new URL(r.url()).pathname === '/api/v1/account' && r.request().method() === 'PATCH');
    await datos.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
    assert.equal((await guardado).status(), 200);
    await page.getByText('Guardaste los cambios de tu perfil.', { exact: true }).waitFor();
    const despues = await ok(page, 'GET', '/account');
    assert.equal(despues.firstName, 'Docente Nueva');
    assert.equal(despues.avatarKey, 'foxy-reader');
    await page.getByRole('link', { name: `Mi perfil de Docente Nueva ${cuenta.lastName}`, exact: true }).waitFor();

    // Contraseña: la repetición distinta se rechaza en la pantalla, sin pedir nada a la API.
    const claves = [];
    page.on('request', request => { if (new URL(request.url()).pathname === '/api/v1/account/password') claves.push(request); });
    await page.getByLabel('Contraseña actual', { exact: true }).fill('una contraseña de prueba larga');
    await page.getByLabel('Nueva contraseña', { exact: true }).fill('otra contraseña de prueba larga');
    await page.getByLabel('Repetir contraseña', { exact: true }).fill('una repetición que no coincide');
    await page.getByRole('button', { name: 'Cambiar contraseña', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Las contraseñas nuevas deben coincidir.' }).waitFor();
    assert.equal(claves.length, 0);

    // A 390 px el diálogo del avatar entra sin desbordar.
    await page.setViewportSize({ width: 390, height: 900 });
    await datos.getByRole('button', { name: 'Cambiar avatar', exact: true }).click();
    await page.waitForTimeout(400);
    assert.ok(await dialogoDesborda(page) <= 0, 'el diálogo del avatar se desborda a 390 px');
    await page.screenshot({ path: join(scratch, 'perfil-avatar-390.png') });
    await dialogo.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await dialogo.waitFor({ state: 'hidden' });

    // Cerrar sesión desde «Tu cuenta» lleva a iniciar sesión, sin volver a Mi perfil.
    await page.getByRole('region', { name: 'Tu cuenta', exact: true }).getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
    await page.waitForURL(url => url.pathname === '/sign-in');
    assert.deepEqual(await ok(page, 'GET', '/auth/session'), { authenticated: false });
  });
});
