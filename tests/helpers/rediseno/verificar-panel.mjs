// El panel «Accesibilidad» en el navegador real (odd/tasks/accesibilidad.md, TASK-010), sobre la página /armazon de la galería.
// El guardado en la cuenta lo atiende la prueba: acá se mira la pantalla; la cuenta con base real tiene su propia prueba.
import { ACCESSIBILITY_STORAGE_KEY } from '../../../apps/web/src/application/server/accessibility-script.ts';

export async function verificarPanel(page, url, check, axe) {
  const contexto = await page.context().browser().newContext(), propia = await contexto.newPage(), errores = [];
  propia.on('pageerror', error => errores.push(error.message));
  let responder = 200, pedidos = [];
  await contexto.route('**/api/v1/**', async ruta => {
    if (ruta.request().method() === 'PATCH') { pedidos.push(ruta.request().postDataJSON()); return ruta.fulfill({ status: responder, json: responder === 200 ? { user: {} } : { error: { code: 'SERVICE_UNAVAILABLE', message: 'No disponible' } } }); }
    return ruta.fulfill({ json: { csrfToken: 'prueba', authenticated: true, user: { id: 'prueba', emailVerified: true, accountRole: 'student', accessibility: null } } });
  });
  const boton = () => propia.getByRole('button', { name: 'Accesibilidad', exact: true }).first(), panel = propia.getByRole('dialog', { name: 'Accesibilidad' });
  const raiz = () => propia.evaluate(() => [...document.documentElement.attributes].filter(({ name }) => name.startsWith('data-fm-')).map(({ name, value }) => `${name}=${value}`).sort().join(' '));
  const abrir = async (ancho, alto = 800) => { await propia.setViewportSize({ width: ancho, height: alto }); await propia.goto(`${url}armazon`, { waitUntil: 'networkidle' }); };
  const dentro = caja => caja && caja.x >= 0 && caja.y >= 0;

  for (const [ancho, alto] of [[375, 667], [1000, 700], [1280, 720]]) {
    await abrir(ancho, alto);
    const caja = await boton().boundingBox();
    check(`panel: a ${ancho} px el botón está a la vista sin abrir nada, con su palabra`, dentro(caja) && caja.x + caja.width <= ancho && caja.y + caja.height <= alto && caja.height >= 44
      && (await boton().innerText()).trim() === 'Accesibilidad' && await propia.locator('dialog[open]').count() === 0, JSON.stringify(caja));
  }
  await abrir(1680);
  let paradas = 0;
  while (paradas++ < 40 && !await boton().evaluate(e => e === document.activeElement)) await propia.keyboard.press('Tab');
  check('panel: se llega al botón con Tab', paradas < 40, `${paradas} paradas`);
  const contenido = () => propia.locator('#principal').boundingBox(), antes = await contenido();
  await propia.keyboard.press('Enter');
  await panel.waitFor();
  await propia.waitForTimeout(350);
  const despues = await contenido(), marco = await panel.boundingBox();
  check('panel: en una pantalla ancha va al costado y la pantalla se corre, sin quedar tapada', despues.width < antes.width && despues.x + despues.width <= marco.x + 1, `${JSON.stringify(despues)} ${JSON.stringify(marco)}`);
  await propia.setViewportSize({ width: 1280, height: 800 });
  check('panel: con menos lugar va encima, sin velo y con «Así se ve»', (await contenido()).width === antes.width - 400 && await panel.locator('.fmr-acc-muestra').isVisible()
    && await panel.evaluate(e => getComputedStyle(e, '::backdrop').backgroundColor) === 'rgba(0, 0, 0, 0)', JSON.stringify(await contenido()));
  check('panel: el foco entra al abrir', await panel.evaluate(e => e.contains(document.activeElement)));

  // Con el teclado: Tab pasa de grupo en grupo y las flechas cambian la opción, que se aplica y se anuncia.
  while (!await propia.evaluate(() => document.activeElement?.getAttribute('name') === 'acc-textSize')) await propia.keyboard.press('Tab');
  await propia.keyboard.press('ArrowRight'); await propia.keyboard.press('ArrowRight');
  check('panel: la flecha agranda el texto al instante', await raiz() === 'data-fm-text-size=130', await raiz());
  check('panel: el cambio se anuncia', await panel.getByRole('status').allInnerTexts().then(textos => textos.some(texto => texto.includes('Tamaño: 130 %'))));
  await propia.keyboard.press('Tab');
  check('panel: Tab pasa al grupo siguiente', await propia.evaluate(() => document.activeElement?.getAttribute('name')) === 'acc-contrast');
  await panel.getByRole('radio', { name: 'Alto' }).check({ force: true });
  await panel.getByRole('radio', { name: 'Para dislexia' }).check({ force: true });
  await panel.getByRole('radio', { name: 'Amplio' }).check({ force: true });
  await panel.getByRole('radio', { name: 'Reducido' }).check({ force: true });
  check('panel: cada opción se aplica', await raiz() === 'data-fm-contrast=high data-fm-font=dyslexia data-fm-motion=reduced data-fm-spacing=wide data-fm-text-size=130', await raiz());
  check('panel: sin sesión lo dice y no llama a la cuenta', (await panel.innerText()).includes('Por ahora se guarda en este navegador') && pedidos.length === 0);
  await propia.keyboard.press('Escape');
  await panel.waitFor({ state: 'detached' });
  check('panel: Escape lo cierra y devuelve el foco al botón', await boton().evaluate(e => e === document.activeElement));
  await propia.reload({ waitUntil: 'networkidle' });
  check('panel: al volver a cargar sigue lo elegido', (await raiz()).includes('data-fm-font=dyslexia'), await raiz());
  await boton().click();
  await panel.getByRole('button', { name: 'Restablecer' }).click();
  check('panel: «Restablecer» vuelve a los valores de fábrica y no pierde el foco', await raiz() === '' && await propia.evaluate(() => document.activeElement?.getAttribute('name')) === 'acc-textSize', await raiz());

  // Con sesión: se guarda al cerrar, y una falla se dice.
  await propia.evaluate(() => window.dispatchEvent(new CustomEvent('foxmind:account-seen', { detail: { user: { id: 'prueba', emailVerified: true, accessibility: null }, since: Date.now() } })));
  responder = 503;
  await panel.getByRole('radio', { name: '115 %' }).check({ force: true });
  await panel.getByText('No pudimos guardarlo en tu cuenta').waitFor({ timeout: 6000 });
  check('panel: si no se puede guardar, lo dice y conserva lo elegido', await raiz() === 'data-fm-text-size=115');
  responder = 200; pedidos = [];
  await panel.getByRole('button', { name: 'Cerrar panel' }).click();
  await propia.waitForFunction(clave => JSON.parse(localStorage.getItem(clave) ?? '{}').pending === false, ACCESSIBILITY_STORAGE_KEY, { timeout: 4000 }).catch(() => {});
  check('panel: al cerrarlo guarda en la cuenta el conjunto entero', pedidos.length === 1 && pedidos[0].accessibility.textSize === '115' && Object.keys(pedidos[0].accessibility).length === 6, JSON.stringify(pedidos));

  // El panel abierto, con todo elegido, en los dos anchos: sin desborde, sin controles chicos y sin violaciones nuevas.
  for (const ancho of [375, 1280]) for (const [nombre, elegido] of [['de fábrica', {}], ['con todo elegido', { textSize: '150', contrast: 'high', font: 'dyslexia', spacing: 'wide' }]]) {
    await propia.evaluate(([clave, valor]) => localStorage.setItem(clave, valor), [ACCESSIBILITY_STORAGE_KEY, JSON.stringify({ textSize: '100', contrast: 'auto', font: 'default', spacing: 'normal', motion: 'auto', readingSpeed: '1', ...elegido, account: null, pending: false })]);
    await abrir(ancho);
    const caja = await boton().boundingBox();
    await boton().click();
    await propia.waitForTimeout(400);
    await propia.evaluate(() => document.fonts.ready);
    const medido = await panel.evaluate(e => {
      const caja = e.querySelector('.fmr-capa-caja'), cuerpo = e.querySelector('.fmr-capa-cuerpo');
      const titulo = e.querySelector('header h2');
      return { renglones: Math.round(titulo.getBoundingClientRect().height / parseFloat(getComputedStyle(titulo).lineHeight)), sobra: Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, caja.scrollWidth - caja.clientWidth, cuerpo.scrollWidth - cuerpo.clientWidth),
        cortadas: [...e.querySelectorAll('.fmr-acc-op, button')].filter(op => { const rango = document.createRange(); rango.selectNodeContents(op); const a = rango.getBoundingClientRect(), b = op.getBoundingClientRect(); return a.right > b.right + 1 || a.bottom > b.bottom + 1 || b.width < 24 || b.height < 24; }).map(op => op.textContent) };
    });
    check(`panel: ${nombre}, a ${ancho} px, el botón entra y el panel no desborda ni corta`, dentro(caja) && caja.x + caja.width <= ancho + 1 && medido.renglones === 1 && medido.sobra <= 0 && medido.cortadas.length === 0, JSON.stringify({ caja, ...medido }));
    await propia.evaluate(axe);
    const fallas = await propia.evaluate(alto => window.axe.run(document.querySelector('dialog[open]'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, rules: alto ? { 'color-contrast-enhanced': { enabled: true } } : {} })
      .then(({ violations }) => violations.flatMap(({ id, nodes }) => nodes.map(nodo => `${id}: ${nodo.target.join(' ')}`))), elegido.contrast === 'high');
    check(`panel: ${nombre}, a ${ancho} px, axe no encuentra violaciones`, fallas.length === 0, fallas.slice(0, 5).join(' | '));
    if (process.env.PANEL_CAPTURAS) await propia.screenshot({ path: `${process.env.PANEL_CAPTURAS}/panel-${ancho}-${nombre.replaceAll(' ', '-')}.png` });
  }
  check('panel: sin errores en la página', errores.length === 0, errores.join(' | '));
  await contexto.close();
}
