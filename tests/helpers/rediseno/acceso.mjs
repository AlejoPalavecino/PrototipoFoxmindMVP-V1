// Evidencia en navegador del acceso migrado (odd/tasks/rediseno-acceso.md): armazón real, anchos, teclado, estados y caminos negativos.
// Uso: node tests/helpers/rediseno/acceso.mjs [carpeta-de-capturas]. Arma una app descartable con la cascada y el armazón reales
// y una API sintética (acceso-api.ts). No usa la API real, proveedores ni datos.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 53194, root = process.cwd(), dest = path.join(root, '.test-artifacts', 'rediseno-acceso'), pages = path.join(dest, 'apps/web/pages');
fs.mkdirSync(path.join(pages, 'api/v1'), { recursive: true });
for (const rel of ['node_modules', 'src', 'apps/shared-ui', 'apps/web/src', 'apps/web/public', 'apps/web/styles']) {
  const target = path.join(dest, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target)) fs.symlinkSync(path.join(root, rel), target, 'junction');
}
fs.copyFileSync(path.join(root, 'tests/helpers/rediseno/acceso-api.ts'), path.join(pages, 'api/v1/[...path].ts'));
for (const file of ['_app.tsx', '_document.tsx']) fs.copyFileSync(path.join(root, 'apps/web/pages', file), path.join(pages, file));
for (const file of ['tsconfig.json', 'postcss.config.mjs']) if (fs.existsSync(path.join(root, 'apps/web', file))) fs.copyFileSync(path.join(root, 'apps/web', file), path.join(dest, 'apps/web', file));
for (const view of ['sign-in', 'register', 'verify-email', 'forgot-password', 'recover-password', 'cancel-account-deletion', 'profile'])
  fs.writeFileSync(path.join(pages, `${view}.tsx`), `import { AccountScreen } from '../src/screens/identity-screen';\nexport default function Pagina() { return <AccountScreen view="${view}" />; }\n`);
fs.writeFileSync(path.join(dest, 'apps/web/package.json'), JSON.stringify({ private: true, type: 'module' }));
fs.writeFileSync(path.join(dest, 'apps/web/next.config.mjs'), 'export default {experimental:{externalDir:true},devIndicators:false,distDir:".next-acceso"};');

const url = `http://127.0.0.1:${PORT}`, shots = process.argv[2];
if (await fetch(url).then(() => true, () => false)) { console.error(`El puerto ${PORT} ya está en uso. Apagá ese servidor y volvé a correr.`); process.exit(2); }
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', path.join(dest, 'apps/web'), '--webpack', '--hostname', '127.0.0.1', '--port', String(PORT)], { stdio: 'ignore' });
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'ok  ' : 'FALLA'} ${name}${detail ? ` · ${detail}` : ''}`); };
let browser;
try {
  for (let attempt = 0; ; attempt++) {
    try { if ((await fetch(`${url}/sign-in`)).ok) break; } catch { /* todavía no levantó */ }
    assert.ok(attempt < 180, 'la app de prueba no levantó');
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !/status of (401|429|503)/.test(message.text())) errors.push(message.text()); });
  const abrir = async (ruta, listo = 'h1', modo = 'anonimo') => {
    await page.context().addCookies([{ name: 'modo', value: modo, url }]);
    await page.goto(`${url}${ruta}`, { waitUntil: 'networkidle' });
    await page.locator(listo).first().waitFor();
    await page.evaluate(() => Promise.all([document.fonts.load("800 16px 'Nunito'"), document.fonts.load("800 16px 'Bricolage Grotesque'")]).then(() => document.fonts.ready));
    await page.waitForTimeout(250);
  };
  const css = (selector, property) => page.locator(selector).first().evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
  const foco = () => page.evaluate(() => document.activeElement?.getAttribute('name') || document.activeElement?.id || document.activeElement?.textContent?.trim());
  const captura = async nombre => { if (shots) await page.screenshot({ path: path.join(shots, `${nombre}.png`), fullPage: true }); };

  // Anchos: sin desborde, la columna de Foxy sólo en pantallas anchas y el logo del celular en las angostas.
  for (const ruta of ['/sign-in', '/register', '/verify-email', '/forgot-password', '/recover-password', '/cancel-account-deletion']) {
    for (const width of [375, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await abrir(ruta, 'input, .fmr-acceso-caja p');
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const lado = await page.locator('.fmr-acceso-lado').isVisible(), movil = await page.locator('.fmr-acceso-logo-movil').isVisible();
      check(`${ruta} a ${width} px sin desborde y con la columna que corresponde`, sobra <= 0 && lado === (width > 900) && movil === (width <= 900), `sobra ${sobra}, lado ${lado}, logo ${movil}`);
      await captura(`${ruta.slice(1)}-${width}`);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrir('/sign-in', 'input[name=email]');
  check('el acceso vive en .fmr, fuera del tema anterior', await page.locator('body .fmr .fmr-acceso').count() === 1 && await page.locator('#foxmind-product').count() === 0);
  check('el título usa Bricolage Grotesque', (await css('h1', 'font-family')).includes('Bricolage Grotesque'));
  check('el botón principal es brasa con texto blanco', await css('button[type=submit]', 'background-color') === 'rgb(184, 66, 10)' && await css('button[type=submit]', 'color') === 'rgb(255, 255, 255)');
  check('la escena de Foxy es la del sillón', (await page.locator('.fmr-acceso-foxy').getAttribute('src')).endsWith('foxy-sillon.webp'));

  // Teclado: el salto al contenido, el orden del formulario y el aro de foco.
  await page.keyboard.press('Tab');
  check('el primer Tab llega a «Saltar al contenido»', await foco() === 'Saltar al contenido');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  check('después del logo llega al correo', await foco() === 'email');
  check('el campo enfocado muestra el aro', (await css('input[name=email]', 'box-shadow')).includes('rgb(27, 58, 82)'));
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  check('después de la contraseña va el botón para mostrarla', (await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))) === 'Mostrar contraseña');
  await page.keyboard.press('Tab');
  check('sigue «Olvidé mi contraseña»', await foco() === 'Olvidé mi contraseña');
  await page.keyboard.press('Tab');
  check('y después «Iniciar sesión»', await foco() === 'Iniciar sesión');

  // Camino negativo: credenciales que no coinciden.
  await page.locator('input[name=email]').fill('nadie@example.test');
  await page.locator('input[name=password]').fill('una contraseña de prueba larga');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  // Next agrega su propio anunciador con role=alert: se mira el aviso del formulario.
  await page.locator('.fmr-acceso-nota-error').waitFor();
  check('un inicio fallido avisa con una alerta que recibe el foco', await page.evaluate(() => document.activeElement?.matches('.fmr-acceso-nota-error[role=alert]')), await page.locator('.fmr-acceso-nota-error').textContent());
  check('la alerta se pinta como error', await css('.fmr-acceso-nota-error', 'color') === 'rgb(168, 38, 27)');
  check('la contraseña se borra y el correo queda', await page.locator('input[name=password]').inputValue() === '' && await page.locator('input[name=email]').inputValue() === 'nadie@example.test');
  await captura('sign-in-error');

  // Demasiados intentos: espera visible y formulario bloqueado.
  await abrir('/sign-in', 'input[name=email]', 'cupo');
  await page.locator('input[name=email]').fill('ada@example.test'); await page.locator('input[name=password]').fill('una contraseña de prueba larga');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await page.getByText(/Vas a poder volver a intentar en \d+ segundos/).waitFor();
  check('con demasiados intentos se ve la espera y el formulario queda bloqueado', await page.locator('.fmr-acceso-caja fieldset').first().evaluate(element => element.disabled));

  // Sin respuesta de la sesión: estado de error con reintento.
  await abrir('/sign-in', 'h1', 'sin-sesion');
  await page.getByText('No se pudo comprobar tu sesión.').waitFor();
  check('si la sesión no responde se ofrece volver a intentar', await page.getByRole('button', { name: 'Volver a intentar', exact: true }).isVisible());
  await captura('sign-in-sin-sesion');

  // Registro en una pantalla: sin rol avisa; las flechas eligen; el envío aceptado muestra «Revisá tu correo».
  await abrir('/register', 'input[name=firstName]');
  check('ningún rol viene elegido', await page.locator('input[name=accountRole]:checked').count() === 0);
  check('la escena de Foxy es la de bienvenida cálida', (await page.locator('.fmr-acceso-foxy').getAttribute('src')).endsWith('foxy-warm.webp'));
  await page.locator('#firstName').fill('Ada'); await page.locator('#lastName').fill('Prueba');
  await page.locator('#email').fill('ada.prueba@example.test'); await page.locator('#password').fill('una contraseña de prueba larga');
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  check('sin rol no se envía: avisa y lleva el foco a la primera opción', await page.locator('.fmr-acceso-caja [role=alert]').textContent() === 'Elegí si tu cuenta es docente o estudiante.' && await foco() === 'accountRole');
  await page.keyboard.press('ArrowRight');
  check('la flecha elige «Estudiante» y el aviso se va', await page.getByRole('radio', { name: 'Estudiante', exact: true }).isChecked() && await page.locator('.fmr-acceso-caja [role=alert]').count() === 0);
  await page.waitForTimeout(300); // termina la transición del borde
  check('la tarjeta elegida muestra el aro de foco', (await css('.fmr-tarjeta:has(input:checked)', 'box-shadow')).includes('rgb(27, 58, 82)'));
  await captura('register-rol');
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await page.getByRole('heading', { name: 'Revisá tu correo', exact: true }).waitFor();
  check('el registro aceptado lleva el foco a «Revisá tu correo» y muestra el correo', await foco() === 'register-sent-title' && await page.getByText('ada.prueba@example.test', { exact: true }).isVisible());
  await captura('register-enviado');

  // Verificación: pendiente y confirmada (con la escena de bienvenida).
  await abrir('/verify-email', 'h2', 'sin-verificar');
  check('la verificación pendiente muestra el correo y sus tres acciones', await page.getByText('ada.prueba@example.test').isVisible()
    && (await Promise.all(['Reenviar correo', 'Actualizar estado', 'Cerrar sesión'].map(name => page.getByRole('button', { name, exact: true }).isVisible()))).every(Boolean));
  await captura('verify-pendiente');
  await abrir('/verify-email', 'h2', 'verificada');
  check('la verificación confirmada lleva a Inicio y cambia la escena', await page.getByRole('link', { name: 'Ir a Inicio', exact: true }).getAttribute('href') === '/inicio'
    && (await page.locator('.fmr-acceso-foxy').getAttribute('src')).endsWith('foxy-puf.webp'));
  await captura('verify-confirmada');

  // Recuperación: el pedido siempre responde lo mismo.
  await abrir('/forgot-password', 'input[name=email]');
  await page.locator('#email').fill('ada@example.test');
  await page.getByRole('button', { name: 'Enviar enlace de recuperación', exact: true }).click();
  await page.getByText(/Si existe una cuenta con ese correo/).waitFor();
  check('la recuperación confirma sin decir si la cuenta existe', await page.getByRole('status').filter({ hasText: 'Si existe una cuenta' }).count() === 1);

  // Perfil sigue con el diseño anterior hasta su corte.
  await abrir('/profile', 'h1');
  check('Mi perfil conserva el tema anterior', await page.locator('#foxmind-product.fm3d-theme').count() === 1 && await page.locator('.fmr').count() === 0);
  check('sin errores en la consola', errors.length === 0, errors.join(' | ').slice(0, 300));
} finally {
  await browser?.close();
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' }); else server.kill();
}
const failed = results.filter(result => !result.ok).length;
console.log(`${results.length - failed} de ${results.length} comprobaciones pasan`);
process.exit(failed ? 1 : 0);
