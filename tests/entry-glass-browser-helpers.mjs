// Menú del rediseño (corte 3): barra lateral por encima de 1000 px; por debajo, «Abrir menú» abre un diálogo.
// Convive con el menú anterior hasta que todas las pantallas migren.
const shells = 'aside.fmr-nav, header.fmr-tapa, header.fm3d-shell';
// El armazón elige barra lateral o cabecera con matchMedia('(min-width: 1001px)') y cambia recién en el re-render
// siguiente. Justo después de setViewportSize el DOM puede mostrar todavía el armazón del ancho anterior: se espera
// el que corresponde al ancho actual antes de mirar nada, para no caer al menú anterior por una carrera.
async function settledRedesignShell(page) {
  if (await page.locator('aside.fmr-nav, header.fmr-tapa').count() === 0) return false;
  const width = page.viewportSize()?.width ?? 1280;
  await page.locator(width > 1000 ? 'aside.fmr-nav' : 'header.fmr-tapa').waitFor();
  return true;
}
async function redesignNavigation(page) {
  if (!await settledRedesignShell(page)) return null;
  const side = page.locator('aside.fmr-nav nav.fmr-nav-principal');
  if (await side.isVisible()) return side;
  const dialog = page.locator('dialog.fmr-nav-movil');
  if (!await dialog.isVisible()) {
    const open = page.locator('header.fmr-tapa').getByRole('button', { name: 'Abrir menú', exact: true });
    await open.waitFor();
    // Si el armazón se vuelve a montar justo al tocar (al volver de una actividad), el menú abierto se pierde:
    // se vuelve a tocar, hasta tres veces, antes de dar el menú por roto.
    for (let intento = 1; ; intento += 1) {
      await open.press('Enter');
      try { await dialog.waitFor({ timeout: intento < 3 ? 4000 : 12000 }); break; } catch (error) { if (intento >= 3) throw error; }
    }
    // El diálogo entra deslizándose; se mide recién cuando termina la animación. Un aviso emergente se dibuja dentro del
    // diálogo abierto y su reloj puede quedar en pausa: no es parte de la entrada del menú.
    await dialog.evaluate(element => Promise.all(element.getAnimations({ subtree: true })
      .filter(animation => !animation.effect?.target?.closest?.('.fmr-avisos')).map(animation => animation.finished)));
  }
  return dialog.getByRole('navigation', { name: 'Navegación principal', exact: true });
}

/** Exercise whichever real responsive navigation is currently visible. */
export async function visibleNavigation(page) {
  await page.locator(shells).first().waitFor();
  const redesign = await redesignNavigation(page);
  if (redesign) return redesign;
  const drawer = page.getByRole('dialog', { name: 'Menú de navegación', exact: true });
  const desktop = page.locator('header.fm3d-shell > nav.fm3d-shell-nav');
  if (await desktop.isVisible()) {
    if (await drawer.isVisible()) {
      await drawer.getByRole('button', { name: 'Cerrar menú de navegación', exact: true }).click();
      await drawer.waitFor({ state: 'hidden' });
    }
    return desktop;
  }
  if (await drawer.isVisible()) return drawer.getByRole('navigation', { name: 'Navegación principal', exact: true });
  if (!await drawer.isVisible()) await page.getByRole('button', { name: 'Abrir menú de navegación', exact: true }).press('Enter');
  await drawer.waitFor();
  return drawer.getByRole('navigation', { name: 'Navegación principal', exact: true });
}
export async function navigationLink(page, label) {
  return (await visibleNavigation(page)).getByRole('link', { name: label, exact: true });
}
export async function profileAction(page) {
  await page.locator(shells).first().waitFor();
  if (await page.locator('aside.fmr-nav, header.fmr-tapa').first().isVisible()) {
    await redesignNavigation(page);
    return page.locator('aside.fmr-nav a.fmr-nav-yo, dialog.fmr-nav-movil a.fmr-nav-yo').first();
  }
  const avatar = page.locator('header.fm3d-shell a.fm3d-shell-avatar');
  if (await avatar.isVisible()) return avatar;
  const profile = page.locator('header.fm3d-shell > .fm3d-shell-account > a[href="/profile"]');
  if (await profile.isVisible()) return profile;
  const account = page.locator('header.fm3d-shell > .fm3d-shell-account > .fm-home-account-menu');
  if (await account.isVisible()) {
    await account.getByRole('button', { name: /^Mi cuenta/, exact: false }).click();
    return page.getByRole('dialog', { name: 'Mi cuenta', exact: true }).getByRole('link', { name: 'Mi perfil', exact: true });
  }
  const drawer = page.getByRole('dialog', { name: 'Menú de navegación', exact: true });
  if (!await drawer.isVisible()) await page.getByRole('button', { name: 'Abrir menú de navegación', exact: true }).click();
  const mobileAccount = drawer.locator('.fm-home-account-menu');
  if (await mobileAccount.isVisible()) {
    await mobileAccount.getByRole('button', { name: /^Mi cuenta/, exact: false }).click();
    return page.getByRole('dialog', { name: 'Mi cuenta', exact: true }).getByRole('link', { name: 'Mi perfil', exact: true });
  }
  return drawer.getByRole('link', { name: /^Mi perfil(?: de .+)?$/ });
}
