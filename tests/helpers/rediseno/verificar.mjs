// Evidencia en navegador de los componentes del rediseño: anchos, teclado y estilos calculados.
// Uso: node tests/helpers/rediseno/verificar.mjs  (levanta la galería descartable, la recorre y la apaga).
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { PORT, prepare } from './harness.mjs';
import { verificarEsquemas } from './verificar-esquemas.mjs';
import { verificarAccesibilidad } from './verificar-accesibilidad.mjs';

const { app, url } = prepare();
// Si el puerto ya responde, quedó un servidor de otra corrida: probar contra él daría un resultado que no es de este código.
if (await fetch(url).then(() => true, () => false)) { console.error(`El puerto ${PORT} ya está en uso. Apagá ese servidor y volvé a correr.`); process.exit(2); }
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', app, '--webpack', '--hostname', '127.0.0.1', '--port', String(PORT)], { stdio: 'ignore' });
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'ok  ' : 'FALLA'} ${name}${detail ? ` · ${detail}` : ''}`); };
let browser;
try {
  for (let attempt = 0; ; attempt++) {
    try { if ((await fetch(url)).ok) break; } catch { /* todavía no levantó */ }
    assert.ok(attempt < 120, 'la galería no levantó');
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  for (const width of [375, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(url, { waitUntil: 'networkidle' });
    // Con la fuente de reserva el texto es más angosto: hay que medir con las fuentes reales ya cargadas.
    await page.evaluate(() => Promise.all([document.fonts.load("800 16px 'Nunito'"), document.fonts.load("800 16px 'Bricolage Grotesque'")]).then(() => document.fonts.ready));
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`${width} px sin desborde horizontal`, overflow <= 0, `sobra ${overflow}px`);
    if (width === 375) check('a 375 px las pestañas se desplazan dentro de su barra', await page.locator('.fmr-pestanas').evaluate(barra => barra.scrollWidth > barra.clientWidth && barra.clientWidth <= 375));
  }
  await page.evaluate(() => document.fonts.ready);
  const pestana = await page.locator('.fmr-pestanas [aria-selected=true]').first().evaluate(tab => ({ fondo: getComputedStyle(tab).backgroundColor, raya: getComputedStyle(tab, '::after').backgroundColor }));
  check('la pestaña activa va subrayada en naranja, sin caja', pestana.raya === 'rgb(255, 120, 45)' && pestana.fondo === 'rgba(0, 0, 0, 0)', JSON.stringify(pestana));
  const carga = await page.locator('.fmr-foxy-trabajando').first().evaluate(caja => ({ foxy: getComputedStyle(caja.querySelector('img')).animationName,
    ahora: getComputedStyle(caja.querySelector('.fmr-sendero .fmr-ahora'), '::after').animationName, alto: caja.getBoundingClientRect().height }));
  check('«Foxy trabajando»: Foxy se balancea y la parada actual late', carga.foxy === 'fmr-piensa' && carga.ahora === 'fmr-late', JSON.stringify(carga));
  check('«Foxy trabajando» compacta lleva puntos', await page.locator('.fmr-foxy-trabajando-compacta .fmr-puntos i').count() === 3);
  const css = (selector, property) => page.locator(selector).first().evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
  check('el título usa Bricolage Grotesque', (await css('h1', 'font-family')).includes('Bricolage Grotesque'), await css('h1', 'font-family'));
  check('la fuente de títulos cargó', await page.evaluate(() => document.fonts.check("800 28px 'Bricolage Grotesque'")));
  check('el título no hereda márgenes de globals.css', await css('h1', 'margin-top') === '0px');
  check('el fondo es crema', await css('.fmr', 'background-color') === 'rgb(253, 246, 238)');

  // Casilla: Tab llega, Espacio marca, el foco se ve en la caja dibujada.
  await page.keyboard.press('Tab');
  check('Tab llega a la casilla', await page.evaluate(() => document.activeElement?.getAttribute('name')) === 'avisar');
  check('la casilla enfocada muestra el aro', (await css('.fmr-marca-caja', 'box-shadow')) !== 'none');
  await page.keyboard.press('Space');
  check('Espacio marca la casilla', await page.locator('input[name=avisar]').isChecked());
  await page.waitForTimeout(300); // termina la transición
  check('la casilla marcada se pinta de brasa', await css('.fmr-marca-caja', 'background-color') === 'rgb(184, 66, 10)');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  check('la flecha cambia de opción', await page.locator('input[value=trabajo]').isChecked());

  // Pestañas: un solo Tab entra a la lista; las flechas mueven foco y selección.
  await page.keyboard.press('Tab');
  check('Tab entra a la pestaña activa', await page.evaluate(() => document.activeElement?.id) === 'aula-tab-plan');
  check('la pestaña activa enfocada muestra el aro', (await css('#aula-tab-plan', 'box-shadow')).includes('rgb(27, 58, 82)'));
  await page.keyboard.press('ArrowRight');
  check('la flecha elige la pestaña siguiente y le pasa el foco', await page.evaluate(() => document.activeElement?.id === 'aula-tab-muro' && document.activeElement.getAttribute('aria-selected') === 'true'));
  check('se ve el panel de la pestaña elegida', await page.locator('#aula-panel-muro').isVisible() && await page.locator('#aula-panel-plan').count() === 0);
  await page.keyboard.press('End');
  check('Fin va a la última', await page.evaluate(() => document.activeElement?.id) === 'aula-tab-ajustes');
  await page.keyboard.press('ArrowRight');
  check('desde la última vuelve a la primera', await page.evaluate(() => document.activeElement?.id) === 'aula-tab-plan');
  await page.keyboard.press('Tab');
  check('el Tab siguiente sale de la lista hacia el panel', await page.evaluate(() => document.activeElement?.id) === 'aula-panel-plan');

  // Avisos: no desplazan el contenido, «Deshacer» se alcanza con teclado y el foco pausa el cierre.
  const antes = await page.locator('[data-qa=archivar]').boundingBox();
  await page.locator('[data-qa=archivar]').focus();
  await page.keyboard.press('Enter');
  await page.locator('.fmr-aviso').waitFor();
  const despues = await page.locator('[data-qa=archivar]').boundingBox();
  check('el aviso no desplaza el contenido', antes.y === despues.y && antes.x === despues.x);
  check('el aviso es un estado', await page.locator('.fmr-aviso').getAttribute('role') === 'status');
  check('la acción cambió el estado', await page.locator('[data-qa=estado]').textContent() === 'archivada');
  check('el aviso lleva la barra de tiempo', await page.locator('.fmr-aviso .fmr-aviso-reloj').count() === 1 && (await css('.fmr-aviso-reloj', 'animation-name')) === 'fmr-reloj-aviso');
  await page.locator('.fmr-aviso-accion').focus();
  await page.waitForTimeout(4600);
  check('con el foco encima el aviso no se cierra', await page.locator('.fmr-aviso').count() === 1);
  check('con el foco encima la barra de tiempo se detiene', await css('.fmr-aviso-reloj', 'animation-play-state') === 'paused');
  check('el foco dentro del aviso usa el aro sol', (await css('.fmr-aviso-accion', 'box-shadow')).includes('rgb(255, 201, 77)'));
  await page.keyboard.press('Enter');
  // Al cerrarse sale deslizando: mientras sale no se anuncia ni recibe foco, y después se quita.
  check('al cerrarse el aviso sale deslizando, sin rol', await page.locator('.fmr-aviso.fmr-aviso-sale').count() === 1 && await page.locator('.fmr-aviso.fmr-aviso-sale').getAttribute('role') === null);
  await page.locator('.fmr-aviso').waitFor({ state: 'detached', timeout: 2000 });
  check('«Deshacer» revierte y cierra el aviso', await page.locator('[data-qa=estado]').textContent() === 'activa' && await page.locator('.fmr-aviso').count() === 0);
  for (let i = 0; i < 4; i++) await page.locator('[data-qa=fallar]').click();
  check('se ven tres avisos como máximo', await page.locator('.fmr-aviso').count() === 3);
  check('un error es una alerta', await page.locator('.fmr-aviso').first().getAttribute('role') === 'alert');
  await page.waitForTimeout(5800);
  check('sin foco ni puntero los avisos se cierran solos', await page.locator('.fmr-aviso').count() === 0);

  // Panel: diálogo nativo dentro de la capa; Escape cierra y el foco vuelve a quien lo abrió.
  const texto = selector => page.locator(selector).textContent();
  const foco = () => page.evaluate(() => document.activeElement?.getAttribute('data-qa') ?? document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName);
  await page.locator('[data-qa=abrir-panel]').focus();
  await page.keyboard.press('Enter');
  await page.locator('.fmr-panel[open]').waitFor();
  check('el panel abre con el foco adentro', await page.evaluate(() => !!document.activeElement?.closest('.fmr-panel')));
  check('dentro del panel llegan las variables de la capa', await css('.fmr-panel', 'background-color') === 'rgb(255, 255, 255)' && (await css('.fmr-panel h2', 'font-family')).includes('Bricolage'));
  for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
  check('el Tab no sale del panel', await page.evaluate(() => !!document.activeElement?.closest('.fmr-panel')));
  await page.locator('.fmr-panel [role=combobox]').focus();
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(250);
  check('la flecha del desplegable abierto gira', (await css('.fmr-panel [role=combobox] svg', 'transform')).startsWith('matrix(-1'), await css('.fmr-panel [role=combobox] svg', 'transform'));
  check('el velo del panel aparece con un fundido', await page.locator('.fmr-panel').evaluate(panel => getComputedStyle(panel, '::backdrop').animationName) === 'fmr-velo');
  await page.keyboard.press('Escape');
  check('Escape en un desplegable abierto lo cierra sin cerrar el panel', await page.locator('.fmr-panel [role=listbox]').count() === 0 && await page.locator('.fmr-panel[open]').count() === 1);
  await page.locator('[data-qa=quitar-tema]').click();
  await page.locator('.fmr-panel .fmr-aviso').waitFor({ timeout: 3000 }).catch(() => {});
  check('un aviso disparado con el panel abierto se dibuja dentro del panel', await page.locator('.fmr-panel .fmr-aviso').count() === 1);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.locator('.fmr-panel .fmr-aviso-accion').focus();
  check('«Deshacer» recibe el foco con el panel abierto', await page.evaluate(() => document.activeElement?.classList.contains('fmr-aviso-accion')));
  await page.keyboard.press('Enter');
  check('«Deshacer» funciona con el panel abierto', await texto('[data-qa=tema]') === 'repuesto');
  await page.locator('.fmr-panel [role=combobox]').focus();
  await page.keyboard.press('Escape');
  check('Escape cierra el panel', await page.locator('.fmr-panel').count() === 0);
  check('el foco vuelve al botón que lo abrió', await foco() === 'abrir-panel');
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.locator('[data-qa=abrir-panel]').click();
    await page.waitForTimeout(350);
    const caja = await page.locator('.fmr-panel').boundingBox();
    check(`a ${width} px el panel entra y queda a la derecha`, caja.x >= 0 && Math.round(caja.x + caja.width) === width && caja.height === 800, JSON.stringify(caja));
    await page.locator('[data-qa=confirmar]').click();
  }

  // Menú: flechas, primera letra, Escape devuelve el foco, elegir ejecuta.
  await page.locator('.fmr-menu > button').focus();
  await page.keyboard.press('Enter');
  check('el menú abre con el foco en la primera acción', await page.evaluate(() => document.activeElement?.textContent) === 'Editar');
  await page.keyboard.press('ArrowUp');
  check('la flecha arriba da la vuelta a la última', await page.evaluate(() => document.activeElement?.textContent) === 'Eliminar');
  await page.keyboard.press('d');
  check('la primera letra salta a la acción', (await page.evaluate(() => document.activeElement?.textContent)).startsWith('Duplicar'));
  await page.keyboard.press('Escape');
  check('Escape cierra el menú y devuelve el foco', await page.locator('[role=menu]').count() === 0 && await foco() === 'Más acciones');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  check('Enter ejecuta la acción y cierra', await texto('[data-qa=registro]') === 'eliminar' && await page.locator('[role=menu]').count() === 0);
  await page.locator('.fmr-menu > button').click();
  const menu = await page.locator('[role=menu]').boundingBox();
  check('el menú se dibuja dentro de la capa y no se sale de la pantalla', await page.evaluate(() => !!document.querySelector('[role=menu]')?.closest('.fmr')) && menu.x >= 0 && menu.x + menu.width <= 1440);
  await page.mouse.click(5, 5);
  check('un clic afuera cierra el menú', await page.locator('[role=menu]').count() === 0);

  // Desplegable: el foco se queda en el botón y la opción activa se anuncia.
  const combo = page.locator('#vista-lista'), boton = page.locator('[aria-controls=vista-lista]');
  await boton.focus();
  await page.keyboard.press('ArrowDown');
  check('la flecha abre el desplegable sobre la opción elegida', await combo.count() === 1 && await boton.getAttribute('aria-activedescendant') === 'vista-op-0');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  check('en la última opción se queda', await boton.getAttribute('aria-activedescendant') === 'vista-op-2');
  await page.keyboard.press('s');
  await page.keyboard.press('Enter');
  check('la letra y Enter eligen la opción', await texto('[data-qa=vista]') === 'semana' && await combo.count() === 0 && await boton.textContent() === 'Semana');
  check('el foco sigue en el botón del desplegable', await page.evaluate(() => document.activeElement?.getAttribute('role')) === 'combobox');
  await page.keyboard.press('Space');
  check('Espacio abre el desplegable y no lo vuelve a cerrar al soltar la tecla', await combo.count() === 1);
  await page.keyboard.press('Home');
  await page.keyboard.press('Space');
  check('Espacio elige la opción y el desplegable queda cerrado', await texto('[data-qa=vista]') === 'mes' && await combo.count() === 0);
  await boton.click();
  await page.locator('#vista-op-2').click();
  check('con el puntero también se elige', await texto('[data-qa=vista]') === 'dia');

  // Formulario: tarjetas con flechas, contraseña visible, error enlazado, envío con Enter y diálogo centrado.
  await page.locator('input[name=rol][value=teacher]').focus();
  await page.keyboard.press('ArrowRight');
  check('la flecha cambia de tarjeta', await page.locator('input[name=rol][value=student]').isChecked());
  await page.waitForTimeout(300);
  check('la tarjeta elegida se marca con brasa', (await css('.fmr-opcion:has(input:checked)', 'box-shadow')).includes('rgb(184, 66, 10)'));
  await page.locator('#clave').fill('una contraseña larga de prueba');
  await page.keyboard.press('Tab');
  check('Tab llega al botón de mostrar la contraseña', await foco() === 'Mostrar contraseña');
  await page.keyboard.press('Enter');
  check('mostrar la contraseña no envía el formulario y cambia el tipo', await page.locator('#clave').getAttribute('type') === 'text' && await foco() === 'Ocultar contraseña' && await texto('[data-qa=registro]') !== 'enviado:student');
  await page.locator('#correo').fill('sin-arroba');
  await page.keyboard.press('Enter');
  check('un error queda enlazado al campo', await page.locator('#correo').getAttribute('aria-invalid') === 'true' && await page.locator('#correo-error').textContent() === 'Revisá el correo');
  await page.waitForTimeout(300);
  check('el campo con error se bordea con el color de error', await css('#correo', 'border-color') === 'rgb(168, 38, 27)');
  await page.locator('#correo').fill('ana@example.test');
  await page.keyboard.press('Enter');
  check('Enter en un campo envía el formulario', await texto('[data-qa=registro]') === 'enviado:student');
  check('el botón primario es brasa con texto blanco', await css('[data-qa=form] .fmr-btn-primario', 'background-color') === 'rgb(184, 66, 10)' && await css('[data-qa=form] .fmr-btn-primario', 'color') === 'rgb(255, 255, 255)');
  check('el botón enfocado conserva su forma de píldora', await page.locator('[data-qa=abrir-dialogo]').evaluate(boton => { boton.focus(); return parseFloat(getComputedStyle(boton).borderRadius) > 100; }));
  await page.keyboard.press('Enter');
  await page.locator('.fmr-dialogo[open]').waitFor();
  check('el diálogo abre con el foco adentro', await page.evaluate(() => !!document.activeElement?.closest('.fmr-dialogo')));
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(300);
    const caja = await page.locator('.fmr-dialogo').boundingBox();
    check(`a ${width} px el diálogo entra y queda centrado`, caja.x >= 0 && caja.x + caja.width <= width && Math.abs(caja.x * 2 + caja.width - width) <= 2, JSON.stringify(caja));
  }
  await page.keyboard.press('Escape');
  check('Escape cierra el diálogo y devuelve el foco', await page.locator('.fmr-dialogo').count() === 0 && await foco() === 'abrir-dialogo');

  // Zona de subida: selector nativo, filtro por tipo y tamaño, y arrastre.
  const archivo = (name, bytes) => ({ name, mimeType: 'application/pdf', buffer: Buffer.alloc(bytes) });
  await page.locator('#programa').setInputFiles(archivo('plan.pdf', 800));
  check('un archivo válido llega a la pantalla', await texto('[data-qa=registro]') === 'subir:plan.pdf');
  await page.locator('#programa').setInputFiles(archivo('enorme.pdf', 2000));
  check('uno que pesa de más se rechaza y avisa', (await page.locator('.fmr-aviso').first().textContent()).includes('enorme.pdf: tamano') && await texto('[data-qa=registro]') === 'subir:plan.pdf');
  await page.locator('#programa').evaluate(input => {
    const datos = new DataTransfer(); datos.items.add(new File(['x'], 'arrastrado.docx'));
    for (const tipo of ['dragenter', 'dragover', 'drop']) input.dispatchEvent(new DragEvent(tipo, { bubbles: true, cancelable: true, dataTransfer: datos }));
  });
  check('un archivo arrastrado llega una sola vez', await texto('[data-qa=registro]') === 'subir:arrastrado.docx');
  await page.locator('#programa').focus();
  check('la zona muestra el foco del selector', (await css('.fmr-subida', 'box-shadow')).includes('rgb(27, 58, 82)'));
  await page.waitForTimeout(5800);

  // Búsqueda: botón y Ctrl K, foco en el campo, flechas, Enter, error, vacío, más resultados y Escape.
  const paleta = page.locator('dialog.fmr-paleta[open]'), campo = paleta.getByRole('combobox', { name: 'Buscar en FoxMind' });
  const opcionesPaleta = paleta.getByRole('option');
  await page.getByRole('button', { name: 'Buscar en FoxMind' }).click();
  await paleta.waitFor(); await opcionesPaleta.first().waitFor();
  check('«Buscar» abre la paleta con el foco en el campo', await page.evaluate(() => document.activeElement?.getAttribute('role')) === 'combobox');
  check('sin texto muestra lo que propone la búsqueda', await opcionesPaleta.count() === 3);
  await paleta.getByRole('button', { name: 'Ver más resultados' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.fmr-paleta [role=option]').length === 5);
  check('«Ver más resultados» suma la página siguiente', await opcionesPaleta.count() === 5);
  await campo.fill('fracc');
  await page.waitForFunction(() => document.querySelectorAll('.fmr-paleta [role=option]').length === 4);
  check('al escribir resalta lo buscado', (await paleta.locator('mark').first().textContent()) === 'Fracc');
  await page.keyboard.press('ArrowDown');
  const activa = await campo.getAttribute('aria-activedescendant');
  check('la flecha mueve la opción activa y se ve', activa === await opcionesPaleta.nth(1).getAttribute('id')
    && await page.locator(`[id="${activa}"]`).evaluate(element => getComputedStyle(element).backgroundColor) !== 'rgba(0, 0, 0, 0)');
  check('el lugar de un resultado largo no desborda la opción', await paleta.locator('.fmr-paleta-op small').last().evaluate(element => element.getBoundingClientRect().right <= element.closest('.fmr-paleta-op').getBoundingClientRect().right));
  await page.keyboard.press('Enter');
  await paleta.waitFor({ state: 'detached' });
  check('Enter abre el resultado y cierra la paleta', await texto('[data-qa=registro]') === 'ir:/mis-aulas?aula=mat&destino=classroom&section=plan&topicId=t2');
  check('al cerrar, el foco vuelve a «Buscar»', await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Buscar en FoxMind');
  await page.keyboard.press('Control+k');
  await paleta.waitFor();
  check('Ctrl K abre la paleta', await page.evaluate(() => document.activeElement?.getAttribute('role')) === 'combobox');
  await campo.fill('error');
  await paleta.getByRole('alert').waitFor();
  check('si la búsqueda falla lo dice y ofrece reintentar', (await paleta.getByRole('alert').textContent()).includes('No pudimos completar la búsqueda')
    && await paleta.getByRole('button', { name: 'Reintentar' }).isVisible());
  await campo.fill('zzz');
  await paleta.getByText('No encontramos «zzz»').waitFor();
  check('sin resultados lo explica', await paleta.getByText('No encontramos «zzz»').isVisible());
  await campo.fill('perfil');
  await paleta.getByRole('option', { name: 'Mi perfil' }).waitFor();
  check('con texto suma los destinos de navegación', await opcionesPaleta.count() === 1);
  await page.setViewportSize({ width: 375, height: 800 });
  const caja = await paleta.boundingBox();
  check('a 375 px la paleta entra en pantalla', caja.x >= 0 && caja.x + caja.width <= 375, `x ${caja.x}, ancho ${caja.width}`);
  if (process.argv[3]) await page.screenshot({ path: process.argv[3] });
  await page.keyboard.press('Escape');
  await paleta.waitFor({ state: 'detached' });
  check('Escape cierra la paleta', await paleta.count() === 0);
  await page.setViewportSize({ width: 1440, height: 900 });

  // Saldo de IA: porcentaje usado, aviso al 80 % una sola vez, ventana al 100 %, panel sin montos y estados sin dato.
  const botonSaldo = page.locator('button.fmr-saldo'), panelSaldo = page.locator('dialog.fmr-panel[open]'), ventana = page.locator('dialog.fmr-dialogo[open]');
  const focoSaldo = () => page.evaluate(() => document.activeElement?.closest('dialog')?.getAttribute('class') ?? document.activeElement?.getAttribute('aria-label'));
  check('el saldo dice el porcentaje usado', (await botonSaldo.textContent()) === 'Saldo de IA31 % usado' && await botonSaldo.getAttribute('aria-label') === 'Saldo de IA: 31 % usado');
  await botonSaldo.click(); await panelSaldo.waitFor();
  check('el saldo abre su panel con el foco adentro', await focoSaldo() === 'fmr-panel');
  check('el panel no muestra montos', !/USD|\$/.test(await panelSaldo.textContent()) && (await panelSaldo.textContent()).includes('Incluye 6 % reservado para pedidos en curso.'));
  await page.keyboard.press('Escape'); await panelSaldo.waitFor({ state: 'detached' });
  check('al cerrar el panel el foco vuelve al saldo', await focoSaldo() === 'Saldo de IA: 31 % usado');
  await page.locator('[data-qa=saldo-82]').click();
  const avisoSaldo = page.locator('.fmr-aviso', { hasText: 'Ya usaste el 82 % de tu saldo de IA' });
  await avisoSaldo.waitFor();
  check('al 80 % avisa y la barra cambia de color', await css('button.fmr-saldo .fmr-saldo-barra i', 'background-color') === 'rgb(255, 120, 45)');
  await avisoSaldo.getByRole('button', { name: 'Ver detalle' }).click(); await panelSaldo.waitFor();
  check('«Ver detalle» abre el panel en 82 %', (await panelSaldo.locator('[role=progressbar]').getAttribute('aria-valuenow')) === '82');
  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForTimeout(400); // el panel entra deslizándose: se mide quieto
  const cajaSaldo = await panelSaldo.locator('.fmr-capa-caja').boundingBox();
  check('a 375 px el panel del saldo entra en pantalla', cajaSaldo.x >= 0 && cajaSaldo.x + cajaSaldo.width <= 375, `x ${cajaSaldo.x}, ancho ${cajaSaldo.width}`);
  check('a 375 px el uso por herramienta no desborda', await panelSaldo.locator('.fmr-saldo-uso').evaluateAll(filas => filas.every(fila => fila.scrollWidth <= fila.clientWidth)));
  if (process.argv[4]) await page.screenshot({ path: process.argv[4] });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press('Escape'); await panelSaldo.waitFor({ state: 'detached' });
  await avisoSaldo.waitFor({ state: 'detached', timeout: 2000 }); // «Ver detalle» lo cerró: termina de salir
  await page.locator('[data-qa=saldo-31]').click(); await page.locator('[data-qa=saldo-82]').click(); await page.waitForTimeout(300);
  check('el aviso del 80 % no se repite en el mes', await avisoSaldo.count() === 0);
  await page.locator('[data-qa=saldo-100]').click(); await ventana.waitFor();
  check('al 100 % abre la ventana con el foco adentro', (await ventana.textContent()).includes('Usaste todo tu saldo de IA de este mes') && await focoSaldo() === 'fmr-dialogo');
  check('al 100 % la barra queda en rojo', await css('button.fmr-saldo .fmr-saldo-barra i', 'background-color') === 'rgb(168, 38, 27)');
  if (process.argv[5]) { await page.waitForTimeout(600); await page.screenshot({ path: process.argv[5] }); }
  await ventana.getByRole('button', { name: 'Ver en qué lo usé' }).click(); await panelSaldo.waitFor();
  check('«Ver en qué lo usé» cambia la ventana por el panel', await ventana.count() === 0 && await panelSaldo.count() === 1);
  await page.keyboard.press('Escape'); await panelSaldo.waitFor({ state: 'detached' });
  await page.locator('[data-qa=saldo-cortado]').click();
  check('sin conexión lo dice al lector', await botonSaldo.getAttribute('aria-label') === 'Saldo de IA: 100 % usado. Actualizando saldo');
  await page.locator('[data-qa=saldo-sin-uso]').click(); await botonSaldo.click(); await panelSaldo.waitFor();
  check('sin uso lo explica', (await panelSaldo.textContent()).includes('Todavía no usaste IA este mes.'));
  await page.keyboard.press('Escape'); await panelSaldo.waitFor({ state: 'detached' });
  await page.locator('[data-qa=saldo-no]').click(); await botonSaldo.click(); await panelSaldo.waitFor();
  check('sin saldo disponible lo dice con texto', (await botonSaldo.textContent()).includes('No disponible') && (await panelSaldo.getByRole('status').textContent()).includes('No pudimos consultar tu saldo'));
  await page.keyboard.press('Escape'); await panelSaldo.waitFor({ state: 'detached' });

  await page.locator('[data-qa=guardar-confirma]').click();
  await page.locator('.fmr-aviso', { hasText: 'Cambios guardados.' }).waitFor({ timeout: 3000 }).catch(() => {});
  check('una confirmación con useConfirmacion sale como aviso y no queda en la página', await page.locator('.fmr-aviso', { hasText: 'Cambios guardados.' }).count() === 1
    && await texto('[data-qa=confirmacion-en-pagina]') === '');
  await page.locator('.fmr-aviso', { hasText: 'Cambios guardados.' }).waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
  await page.setViewportSize({ width: 375, height: 800 });
  await page.locator('[data-qa=fallar]').click();
  const dentro = await page.locator('.fmr-aviso').evaluate(element => new Promise(resolve => { // se mide durante toda la entrada
    let ok = true; const fin = performance.now() + 500;
    (function mirar() { const caja = element.getBoundingClientRect(); ok &&= caja.left >= 0 && caja.right <= innerWidth; performance.now() < fin ? requestAnimationFrame(mirar) : resolve(ok); })();
  }));
  check('a 375 px el aviso no se sale del ancho mientras entra', dentro);
  const aviso = await page.locator('.fmr-aviso').boundingBox();
  check('a 375 px el aviso entra en pantalla', aviso.x >= 0 && aviso.x + aviso.width <= 375, `x ${aviso.x}, ancho ${aviso.width}`);
  // Armazón (/armazon): menú al costado, plegado, aulas con desplazamiento, salto al contenido y menú del celular.
  const capturas = process.env.CAPTURAS;
  const sinDesborde = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${url}armazon`, { waitUntil: 'networkidle' });
  const aside = page.locator('aside.fmr-nav');
  await aside.waitFor();
  await page.keyboard.press('Tab');
  check('armazón: el primer Tab ofrece saltar al contenido', (await page.evaluate(() => document.activeElement?.textContent)) === 'Saltar al contenido'
    && (await page.locator('.fmr-saltar').boundingBox()).y >= 0);
  await page.keyboard.press('Enter');
  check('armazón: saltar lleva el foco al contenido', await page.evaluate(() => document.activeElement?.id) === 'principal');
  check('armazón: el menú docente tiene sus cinco ítems y marca Notificaciones', (await aside.locator('.fmr-nav-item').allTextContents()).join('|') === 'Inicio|Mis aulas|Agenda|Foxy AI|Notificaciones3, 3 sin leer'
    && await aside.locator('[aria-current=page]').getAttribute('href') === '/notificaciones');
  check('armazón: las diez aulas están y la lista se desplaza', await aside.locator('.fmr-nav-aula').count() === 10
    && await aside.locator('.fmr-nav-aulas ul').evaluate(lista => lista.scrollHeight > lista.clientHeight));
  check('armazón: el pie con saldo y perfil queda a la vista', (await aside.locator('.fmr-nav-yo').boundingBox()).y + 40 <= 900 && await aside.locator('button.fmr-saldo').isVisible());
  check('armazón: a 1440 px no hay desborde', await sinDesborde());
  await page.locator('.fmr-aviso', { hasText: 'Ya usaste el 82 %' }).waitFor();
  check('armazón: el aviso del saldo llega una sola vez', await page.locator('.fmr-aviso', { hasText: 'Ya usaste el 82 %' }).count() === 1);
  if (capturas) await page.screenshot({ path: `${capturas}/armazon-1440.png` });
  await page.locator('.fmr-aviso-cerrar').first().click();
  await page.keyboard.press('Control+k');
  check('armazón: Ctrl K abre una sola paleta', await page.locator('dialog.fmr-paleta[open]').count() === 1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Plegar menú' }).click();
  await page.waitForFunction(() => document.querySelector('aside.fmr-nav').getBoundingClientRect().width === 76);
  check('armazón: plegar deja sólo iconos, oculta las aulas y se guarda', await aside.locator('.fmr-nav-aula').count() === 0
    && await page.evaluate(() => localStorage.getItem('foxmind.navigation.collapsed')) === 'true' && await page.getByRole('link', { name: 'Agenda' }).isVisible());
  if (capturas) await page.screenshot({ path: `${capturas}/armazon-plegado.png` });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('aside.fmr-nav')?.getBoundingClientRect().width === 76);
  check('armazón: el plegado sigue al recargar', await page.getByRole('button', { name: 'Expandir menú' }).getAttribute('aria-expanded') === 'false');
  await page.getByRole('button', { name: 'Expandir menú' }).click();
  await page.locator('aside.fmr-nav .fmr-nav-aula').first().waitFor();
  await page.getByRole('link', { name: 'Agenda' }).click();
  check('armazón: los ítems navegan', await texto('[data-qa=registro]') === 'ir:/agenda');
  await page.setViewportSize({ width: 1024, height: 768 });
  check('armazón: a 1024 px el menú sigue al costado y no hay desborde', await aside.isVisible() && await sinDesborde());
  await page.setViewportSize({ width: 375, height: 800 });
  const tapa = page.getByRole('button', { name: 'Abrir menú' }), movil = page.locator('dialog.fmr-nav-movil[open]');
  await tapa.waitFor();
  check('armazón: a 375 px hay barra superior, sin menú lateral ni desborde', await aside.count() === 0 && await sinDesborde());
  await tapa.click(); await movil.waitFor(); await page.waitForTimeout(300);
  const cajaMovil = await movil.boundingBox();
  check('armazón: el menú del celular entra en pantalla con el foco adentro', cajaMovil.x >= 0 && cajaMovil.x + cajaMovil.width <= 375
    && await page.evaluate(() => Boolean(document.activeElement?.closest('dialog.fmr-nav-movil'))));
  check('armazón: en el celular no se ofrece plegar', await movil.getByRole('button', { name: 'Plegar menú' }).count() === 0);
  if (capturas) await page.screenshot({ path: `${capturas}/armazon-375-menu.png` });
  await page.keyboard.press('Escape'); await movil.waitFor({ state: 'detached' });
  check('armazón: Escape cierra el menú y devuelve el foco al botón', await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Abrir menú');
  await tapa.click(); await movil.waitFor();
  await movil.getByRole('link', { name: 'Inicio', exact: true }).click(); await movil.waitFor({ state: 'detached' });
  check('armazón: navegar desde el celular cierra el menú', await texto('[data-qa=registro]') === 'ir:/inicio');
  await page.goto(`${url}armazon?rol=student`, { waitUntil: 'networkidle' });
  check('armazón: a 375 px el aviso del saldo llega con el menú cerrado', await page.locator('.fmr-aviso', { hasText: 'Ya usaste el 82 %' }).count() === 1);
  await tapa.click(); await movil.waitFor();
  // El aviso se muda al menú en el efecto que sigue a abrirlo: se espera, sin contar antes de tiempo.
  check('armazón: con el menú abierto el aviso se dibuja adentro', await movil.locator('.fmr-aviso').waitFor({ timeout: 3000 }).then(() => true, () => false));
  check('armazón: el menú de estudiante tiene Mi estudio y no Foxy AI', (await movil.locator('.fmr-nav-item .fmr-nav-txt').allTextContents()).join('|') === 'Inicio|Mis aulas|Mi estudio|Agenda|Notificaciones');
  await page.keyboard.press('Escape');
  // Inicio docente (/inicio, parte 4c.1): banda, «Por acompañar» y «Tus aulas» en los tres anchos, teclado y estados.
  const cruza = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  for (const width of [375, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${url}inicio`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600); // Foxy entra con una animación corta
    check(`inicio: a ${width} px no hay desborde`, await sinDesborde());
    const foxy = await page.locator('.fmr-inicio-foxy').boundingBox();
    const textos = await page.locator('.fmr-inicio-banda-txt > *').evaluateAll(nodos => nodos.map(nodo => { const caja = nodo.getBoundingClientRect(); return { x: caja.x, y: caja.y, width: caja.width, height: caja.height }; }));
    check(`inicio: a ${width} px Foxy no tapa el texto ni las acciones de la banda`, textos.every(caja => !cruza(caja, foxy)));
    const pestanas = await page.locator('.fmr-inicio-cabeza .fmr-pestanas').boundingBox(), tarjeta = await page.locator('.fmr-inicio-tarjeta').first().boundingBox();
    check(`inicio: a ${width} px las pestañas tienen su ancho y quedan dentro de su tarjeta`, pestanas.width >= 240 && pestanas.x >= tarjeta.x && pestanas.x + pestanas.width <= tarjeta.x + tarjeta.width + 0.5, `ancho ${pestanas.width}`);
    check(`inicio: a ${width} px se leen las dos pestañas enteras`, await page.locator('.fmr-inicio-cabeza [role=tab]').evaluateAll(tabs => tabs.every(tab => tab.scrollWidth <= tab.clientWidth && tab.getBoundingClientRect().right <= tab.parentElement.getBoundingClientRect().right + 0.5)));
    await page.locator('.fmr-inicio-sem-barra').waitFor();
    check(`inicio: a ${width} px el semáforo dibuja tres niveles y «Hoy» cinco días con el de hoy marcado`, await page.locator('.fmr-inicio-sem-seg').count() === 3
      && await page.locator('.fmr-inicio-semana a').count() === 5 && await page.locator('.fmr-inicio-semana a[aria-current=date]').textContent() === 'Vie 4 de diciembre, ver agenda, con eventos');
    check(`inicio: a ${width} px las filas del semáforo y los eventos no se salen de su tarjeta`, await page.locator('#inicio-semaforo-lista li, .fmr-inicio-evento').evaluateAll(filas =>
      filas.every(fila => fila.scrollWidth <= fila.clientWidth + 1 && fila.getBoundingClientRect().right <= fila.closest('.fmr-inicio-tarjeta').getBoundingClientRect().right + 0.5)));
    check(`inicio: a ${width} px el texto de cada fila tiene lugar para leerse`, await page.locator('.fmr-inicio-tarjeta .fmr-inicio-crece').evaluateAll(textos => textos.every(t => t.getBoundingClientRect().width >= 150)));
    const aulaSem = page.locator('.fmr-inicio-cabeza .fmr-sel').first();
    check(`inicio: a ${width} px el selector del semáforo llega al borde derecho de su encabezado`, await aulaSem.locator('[role=combobox]').evaluate(boton =>
      Math.abs(boton.getBoundingClientRect().right - boton.closest('.fmr-inicio-cabeza').getBoundingClientRect().right) <= 1));
    await aulaSem.locator('[role=combobox]').click();
    check(`inicio: a ${width} px la lista de aulas del semáforo queda dentro de su tarjeta`, await aulaSem.locator('[role=listbox]').evaluate(lista => {
      const caja = lista.getBoundingClientRect(), tarjeta = lista.closest('.fmr-inicio-tarjeta').getBoundingClientRect(); return caja.left >= tarjeta.left && caja.right <= tarjeta.right; }));
    if (capturas) await page.screenshot({ path: `${capturas}/inicio-docente-aulas-${width}.png` });
    await page.keyboard.press('Escape');
    if (width === 375) check('inicio: a 375 px la escena empieza debajo de las acciones', await page.locator('.fmr-inicio-banda').evaluate(banda => {
      const caja = banda.getBoundingClientRect(), escena = caja.width * 500 / 1179, acciones = banda.querySelector('.fmr-inicio-acciones').getBoundingClientRect();
      return acciones.bottom <= caja.bottom - escena; }));
    if (width === 375) check('inicio: a 375 px las columnas se apilan', await page.locator('.fmr-inicio-dos').evaluate(grilla => getComputedStyle(grilla).gridTemplateColumns.split(' ').length === 1));
    check(`inicio: a ${width} px el orden de Entregas queda dentro de su tarjeta`, await page.locator('.fmr-inicio-orden [role=combobox]').evaluate(boton => {
      const caja = boton.getBoundingClientRect(), tarjeta = boton.closest('.fmr-inicio-tarjeta').getBoundingClientRect(); return caja.width >= 150 && caja.left >= tarjeta.left && caja.right <= tarjeta.right; }));
    if (capturas) await page.screenshot({ path: `${capturas}/inicio-docente-${width}.png`, fullPage: true });
    if (width === 375) {
      await page.getByRole('combobox', { name: 'Ordenar entregas' }).click();
      await page.getByRole('option', { name: 'Más recientes primero' }).click();
      check('inicio: elegir «Más recientes primero» pide el otro orden de Entregas', await texto('[data-qa=registro]') === 'orden:review:desc' && /Más recientes primero/.test(await texto('.fmr-inicio-orden')));
    }
  }
  check('inicio: el título de la banda usa Bricolage Grotesque', (await css('.fmr-inicio-banda h1', 'font-family')).includes('Bricolage Grotesque'));
  check('inicio: la banda nombra las entregas y la clase de hoy', /3 entregas esperan tu devolución; la más antigua llegó el 2 de diciembre\. Hoy tenés «Clase con 3\.° A» a las 15:00\./.test(await texto('.fmr-inicio-rec')));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('.fmr-inicio-banda').getByRole('button', { name: 'Corregir entregas' }).focus();
  check('inicio: la acción principal enfocada muestra el aro', (await css('.fmr-inicio-banda .fmr-btn-primario', 'box-shadow')).includes('rgb(27, 58, 82)'));
  await page.keyboard.press('Enter');
  check('inicio: Corregir entregas se activa con Enter', await texto('[data-qa=registro]') === 'accion:corregir');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  check('inicio: Crear actividad sigue en el orden del teclado', await texto('[data-qa=registro]') === 'accion:crear-actividad');
  check('inicio: Preparar con Foxy es un enlace a Foxy AI', await page.getByRole('link', { name: 'Preparar con Foxy' }).getAttribute('href') === '/foxy-ai');
  await page.locator('#inicio-acompanar-tab-review').focus();
  await page.keyboard.press('ArrowRight');
  check('inicio: la flecha pasa a Consultas', await page.evaluate(() => document.activeElement?.id) === 'inicio-acompanar-tab-queries'
    && await page.locator('#inicio-acompanar-panel-queries').getByText('Tomás Ejemplo te consulta').isVisible());
  await page.keyboard.press('ArrowLeft');
  check('inicio: dos actividades, tres entregas y cada una con su botón', await page.locator('.fmr-inicio-grupo').count() === 2 && await page.getByRole('button', { name: /^Revisar / }).count() === 3);
  await page.getByRole('button', { name: 'Revisar Valentina Rodríguez Etcheverry' }).click();
  check('inicio: Revisar abre la entrega', await texto('[data-qa=registro]') === 'abrir:submissions');
  check('inicio: Tus aulas muestra tres de cuatro', await page.locator('.fmr-inicio-aula').count() === 3);
  await page.locator('.fmr-inicio-aula').first().click();
  check('inicio: un aula se abre por su destino', await texto('[data-qa=registro]') === 'abrir:classroom');
  const filtro = page.getByRole('combobox', { name: 'Filtrar por aula' });
  await filtro.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.locator('.fmr-inicio-sem-barra[aria-label^="1 con prioridad alta, 1"]').waitFor({ timeout: 3000 }).catch(() => {});
  check('inicio: el filtro de aula se maneja con teclado y cambia totales y lista', await filtro.textContent() === 'Matemática 0'
    && await page.locator('#inicio-semaforo-lista li').count() === 2 && await page.locator('.fmr-inicio-sem-seg').count() === 2);
  const verFicha = page.getByRole('button', { name: 'Ver ficha de Tomás Ejemplo en Matemática 0' });
  await verFicha.focus();
  await page.keyboard.press('Enter');
  await page.locator('dialog.fmr-dialogo[open]').waitFor();
  check('inicio: Ver ficha abre la ficha con el grupo', await page.locator('dialog.fmr-dialogo[open]').getByText('3.° A').isVisible());
  await page.keyboard.press('Escape');
  await page.locator('dialog.fmr-dialogo').waitFor({ state: 'detached' });
  check('inicio: Escape cierra la ficha y el foco vuelve a «Ver ficha»', await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Ver ficha de Tomás Ejemplo en Matemática 0');
  await page.getByRole('button', { name: 'Ver evento Clase con 3.° A' }).click();
  check('inicio: un evento de hoy se abre por su destino', await texto('[data-qa=registro]') === 'abrir:private-event');
  await page.goto(`${url}inicio?estado=error`, { waitUntil: 'networkidle' });
  check('inicio: con Entregas caído la banda no dice «al día» ni ofrece corregir', !/al día/.test(await texto('.fmr-inicio-rec'))
    && await page.getByRole('button', { name: 'Corregir entregas' }).count() === 0);
  await page.locator('#inicio-semaforo-titulo ~ *, [aria-labelledby=inicio-semaforo-titulo] [role=alert]').first().waitFor();
  check('inicio: con el seguimiento y la agenda caídos se ofrece reintentar, nunca un vacío', await page.locator('[aria-labelledby=inicio-semaforo-titulo] [role=alert]').getByText('No pudimos cargar el seguimiento.').isVisible()
    && await page.locator('[aria-labelledby=inicio-hoy-titulo] [role=alert]').getByText('No pudimos cargar tu agenda.').isVisible() && await page.getByText('No tenés nada agendado para hoy.').count() === 0);
  check('inicio: el contador de Entregas caído es «—»', await page.locator('#inicio-acompanar-tab-review').textContent() === 'Entregas —');
  await page.locator('#inicio-acompanar-panel-review').getByRole('button', { name: 'Reintentar' }).click();
  check('inicio: Reintentar pide sólo Entregas', await texto('[data-qa=registro]') === 'reintentar:review');
  await page.locator('[aria-labelledby=inicio-aulas-titulo]').getByRole('button', { name: 'Reintentar' }).click();
  check('inicio: Tus aulas reintenta por su cuenta', await texto('[data-qa=registro]') === 'reintentar:classrooms');
  await page.goto(`${url}inicio?estado=primera`, { waitUntil: 'networkidle' });
  check('inicio: la primera vez da la bienvenida y muestra los tres pasos', await page.getByRole('heading', { level: 1 }).textContent() === 'Te damos la bienvenida, Lucía'
    && await page.locator('.fmr-inicio-pasos li').count() === 3);
  await page.setViewportSize({ width: 375, height: 800 });
  check('inicio: la primera vez a 375 px no desborda', await sinDesborde());
  if (capturas) await page.screenshot({ path: `${capturas}/inicio-docente-primera-375.png`, fullPage: true });
  // Inicio del estudiante (/inicio-estudiante, parte 4d.1): banda, lo abierto, devoluciones y Mi estudio en los tres anchos.
  for (const width of [375, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${url}inicio-estudiante`, { waitUntil: 'networkidle' });
    check(`estudiante: a ${width} px no hay desborde`, await sinDesborde());
    const foxy = await page.locator('.fmr-inicio-foxy').boundingBox();
    const textos = await page.locator('.fmr-inicio-banda-txt > *').evaluateAll(nodos => nodos.map(nodo => { const caja = nodo.getBoundingClientRect(); return { x: caja.x, y: caja.y, width: caja.width, height: caja.height }; }));
    check(`estudiante: a ${width} px Foxy no tapa el texto ni las acciones de la banda`, textos.every(caja => !cruza(caja, foxy)));
    check(`estudiante: a ${width} px cada pendiente queda dentro de su tarjeta`, await page.locator('.fmr-inicio-pend').evaluateAll(filas => filas.every(fila =>
      fila.getBoundingClientRect().right <= fila.closest('.fmr-inicio-tarjeta').getBoundingClientRect().right + 0.5)));
    check(`estudiante: a ${width} px el texto de cada fila tiene lugar para leerse`, await page.locator('.fmr-inicio-tarjeta .fmr-inicio-crece').evaluateAll(t => t.every(n => n.getBoundingClientRect().width >= 150)));
    if (capturas) await page.screenshot({ path: `${capturas}/inicio-estudiante-${width}.png`, fullPage: true });
  }
  const tactil = await browser.newContext({ viewport: { width: 375, height: 900 }, hasTouch: true, isMobile: true });
  const conDedo = await tactil.newPage();
  await conDedo.goto(`${url}inicio-estudiante`, { waitUntil: 'networkidle' });
  check('estudiante: en una pantalla táctil cada botón de Inicio mide 44 px', await conDedo.locator(':is(.fmr-inicio-pend, .fmr-inicio-estudio) .fmr-btn').evaluateAll(botones =>
    botones.length > 0 && botones.every(boton => boton.getBoundingClientRect().height >= 44)));
  await tactil.close();
  check('estudiante: la banda cuenta lo abierto y nombra lo que cierra primero', /^4 actividades abiertas\. La que cierra primero es «TP 3: Ecuaciones con paréntesis»: vence el viernes 4 de diciembre a las 23:59\.$/.test(await texto('.fmr-inicio-rec')));
  check('estudiante: la banda usa la escena del estudiante', (await css('.fmr-inicio-banda', 'background-image')).includes('inicio-estudiante-1200.webp'));
  await page.locator('.fmr-inicio-banda').getByRole('button', { name: 'Seguir con el trabajo práctico' }).focus();
  await page.keyboard.press('Enter');
  check('estudiante: Seguir se activa con Enter y va a responder', await texto('[data-qa=registro]') === 'accion:seguir');
  await page.keyboard.press('Tab');
  check('estudiante: Repasar en Mi estudio es el siguiente en el teclado y es un enlace', await page.evaluate(() => document.activeElement?.getAttribute('href')) === '/carpetas-de-estudio');
  check('estudiante: la primera fila está marcada como la más cercana', await page.locator('.fmr-inicio-pend').first().evaluate(li => li.classList.contains('fmr-inicio-pend-cerca')));
  check('estudiante: el progreso del cuestionario es una barra accesible', await page.getByRole('progressbar', { name: /^Preguntas respondidas de Cuestionario/ }).getAttribute('aria-valuenow') === '3');
  check('estudiante: nunca dice cuántos archivos tiene el borrador', !/archivos? cargados?/.test(await texto('main')));
  await page.getByRole('button', { name: 'Continuar: Cuestionario sobre «El Eternauta» con un título que ocupa dos renglones' }).click();
  check('estudiante: Continuar abre la actividad para responder', await texto('[data-qa=registro]') === 'abrir:activity:respond');
  await page.getByRole('button', { name: 'Ver actividades del aula' }).click();
  check('estudiante: «Ver actividades del aula» lleva al listado', await texto('[data-qa=registro]') === 'listado');
  check('estudiante: Seguí donde dejaste cuenta preguntas, nunca aciertos', /Practicaste 5 preguntas el 3 de diciembre\. Foxy te sugiere repasar «Denominadores»\./.test(await texto('[aria-labelledby=inicio-estudio-titulo]'))
    && !/acert|correct|puntaje/i.test(await texto('[aria-labelledby=inicio-estudio-titulo]')));
  check('estudiante: sin devoluciones nuevas no aparece la tarjeta', await page.locator('#inicio-devoluciones-titulo').count() === 0);
  await page.goto(`${url}inicio-estudiante?estado=dia`, { waitUntil: 'networkidle' });
  check('estudiante: al día lo dice y muestra la devolución con su nota', /^Estás al día:/.test(await texto('.fmr-inicio-rec')) && await page.locator('.fmr-inicio-nota').textContent() === 'Nota 8,5');
  await page.getByRole('button', { name: /TP 1: Números enteros/ }).click();
  check('estudiante: una devolución se abre por su destino', await texto('[data-qa=registro]') === 'abrir:grade');
  await page.goto(`${url}inicio-estudiante?estado=error`, { waitUntil: 'networkidle' });
  check('estudiante: con pendientes caídos la banda no dice «al día» ni ofrece seguir', !/al día/.test(await texto('.fmr-inicio-rec')) && await page.getByRole('button', { name: /^Seguir con/ }).count() === 0);
  check('estudiante: cada tarjeta caída ofrece reintentar, nunca un vacío', await page.getByText('No pudimos cargar tus actividades.').isVisible() && await page.getByText('No pudimos cargar tus devoluciones.').isVisible()
    && await page.getByText('No pudimos cargar tu estudio.').isVisible() && await page.getByText('No te queda nada por entregar').count() === 0);
  await page.locator('[aria-labelledby=inicio-abierto-titulo]').getByRole('button', { name: 'Reintentar' }).click();
  check('estudiante: Reintentar pide sólo los pendientes', await texto('[data-qa=registro]') === 'reintentar:pending');
  await page.goto(`${url}inicio-estudiante?estado=primera`, { waitUntil: 'networkidle' });
  check('estudiante: la primera vez da la bienvenida, ofrece el código y una carpeta, y muestra los tres pasos', await page.getByRole('heading', { level: 1 }).textContent() === 'Te damos la bienvenida, Valentina'
    && await page.getByRole('button', { name: 'Ingresar con un código' }).isVisible() && await page.getByRole('link', { name: 'Crear una carpeta de estudio' }).getAttribute('href') === '/carpetas-de-estudio?crear=1'
    && await page.locator('.fmr-inicio-pasos li').count() === 3);
  await page.setViewportSize({ width: 375, height: 800 });
  check('estudiante: la primera vez a 375 px no desborda', await sinDesborde());
  // Chat común (/chat): se abre en el final; al enviar, la vista queda en el inicio del intercambio.
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto(`${url}chat`, { waitUntil: 'networkidle' });
    const hilo = page.locator('.fmr-chat-scroll'), pulsar = async nombre => { await page.getByRole('button', { name: nombre, exact: true }).click(); await page.waitForTimeout(80); };
    const arribaDe = () => hilo.evaluate(nodo => [...nodo.querySelectorAll('.fmr-chat-yo')].at(-1).getBoundingClientRect().top - nodo.getBoundingClientRect().top);
    const falta = () => hilo.evaluate(nodo => nodo.scrollHeight - nodo.clientHeight - nodo.scrollTop);
    check(`chat: a ${width} px una conversación se abre en el final`, await falta() <= 1);
    // Lo que oiría un lector: cada cambio de las zonas en vivo que están en el hilo.
    await hilo.evaluate(nodo => { window.oido = []; const zona = e => e.nodeType === 1 ? e.closest('[role=status],[aria-live]') : e.parentElement?.closest('[role=status],[aria-live]');
      new MutationObserver(cambios => cambios.forEach(c => { const z = zona(c.target); if (z?.textContent && window.oido.at(-1) !== z.textContent) window.oido.push(z.textContent); }))
        .observe(nodo, { subtree: true, childList: true, characterData: true }); });
    await pulsar('Enviar');
    await page.waitForTimeout(400); // termina la entrada del mensaje
    for (let i = 0; i < 12; i++) await pulsar('Crecer');
    const quieta = await arribaDe();
    check(`chat: a ${width} px la pregunta queda arriba y la respuesta sigue hacia abajo`, quieta >= 0 && quieta <= 24 && await falta() > 100, `a ${quieta} px, faltan ${await falta()}`);
    await pulsar('Crecer'); await pulsar('Terminar');
    const oido = await page.evaluate(() => window.oido);
    check(`chat: a ${width} px el lector oye que Foxy escribe y que terminó, sin la respuesta de a pedazos`, JSON.stringify(oido) === JSON.stringify(['Foxy está escribiendo…', 'Respuesta de Foxy lista para leer.']), oido.join(' | ').slice(0, 300));
    check(`chat: a ${width} px la vista no se mueve mientras llega el resto`, await arribaDe() === quieta && await page.getByRole('button', { name: 'Ver mensajes nuevos' }).count() === 0);
    await hilo.evaluate(nodo => { nodo.scrollTop += 60; }); await page.waitForTimeout(60);
    const leyendo = await hilo.evaluate(nodo => nodo.scrollTop); await pulsar('Crecer');
    check(`chat: a ${width} px seguir leyendo más abajo no devuelve la vista arriba`, await hilo.evaluate(nodo => nodo.scrollTop) === leyendo);
    await hilo.evaluate(nodo => { nodo.scrollTop = 0; }); await page.waitForTimeout(60); await pulsar('Crecer');
    check(`chat: a ${width} px quien lee la historia conserva su lugar`, await hilo.evaluate(nodo => nodo.scrollTop) === 0);
    await pulsar('Ver mensajes nuevos');
    check(`chat: a ${width} px «Ver mensajes nuevos» va al inicio del intercambio`, Math.abs(await arribaDe() - 16) <= 1);
  }
  await page.goto(`${url}chat`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Enviar', exact: true }).click(); await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Responder' }).click(); await page.waitForTimeout(500);
  const reposo = await page.locator('.fmr-chat-scroll').evaluate(nodo => [...nodo.querySelectorAll('.fmr-chat-yo')].at(-1).getBoundingClientRect().top - nodo.getBoundingClientRect().top);
  check('chat: una respuesta que llega entera deja la pregunta a 16 px, sin contar la animación', Math.abs(reposo - 16) <= 1, `a ${reposo} px`);
  await verificarEsquemas(page, url, check);
  await verificarAccesibilidad(page, url, check);
  check('sin errores en la consola', errors.length === 0, errors.join(' | ').slice(0, 300));
  if (process.argv[2]) { await page.goto(url, { waitUntil: 'networkidle' }); await page.setViewportSize({ width: 1024, height: 900 }); await page.locator('[data-qa=abrir-panel]').click(); await page.locator('.fmr-panel [role=combobox]').click(); await page.waitForTimeout(400); await page.screenshot({ path: process.argv[2] }); }
} finally {
  await browser?.close();
  // En Windows kill() sólo termina el proceso padre; next dev deja el servidor en un hijo.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' }); else server.kill();
}
const failed = results.filter(result => !result.ok).length;
console.log(`${results.length - failed} de ${results.length} comprobaciones pasan`);
process.exit(failed ? 1 : 0);
