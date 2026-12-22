// Esquemas en el navegador real: cada tipo se dibuja sin desborde, se recorre con el teclado, se practica y sale en PDF.
import { diagramSamples, largeDiagramSamples } from '../diagram-samples.mjs';

export async function verificarEsquemas(page, url, check) {
  const abrir = nombre => page.goto(`${url}esquemas?d=${nombre}`, { waitUntil: 'networkidle' });
  const foco = nombre => page.evaluate(atributo => document.activeElement?.getAttribute(atributo), nombre);
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    for (const nombre of [...Object.keys(diagramSamples), ...Object.keys(largeDiagramSamples), 'clasico', 'apunte', 'editor']) {
      await abrir(nombre);
      const medida = await page.evaluate(() => {
        const cajas = [...document.querySelectorAll('.fmr-esq-mapa .fmr-esq-n')].map(caja => caja.getBoundingClientRect());
        const encimadas = cajas.filter((a, i) => cajas.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
        return { sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth, encimadas: encimadas.length };
      });
      check(`esquemas: ${nombre} a ${width} px sin desborde ni cajas encimadas`, medida.sobra <= 0 && medida.encimadas === 0, JSON.stringify(medida));
    }
  }
  await abrir('PROCESO_7');
  await page.locator('[data-i="0"]').focus();
  await page.keyboard.press('ArrowRight');
  check('esquemas: la flecha avanza el proceso y lleva el foco', await foco('data-i') === '1' && await page.getByText('Paso 2 de 7').isVisible());

  await abrir('TREE');
  await page.getByRole('button', { name: 'Ponete a prueba' }).click();
  const huecos = await page.locator('[data-h]').count();
  for (let paso = 0; paso < huecos; paso++) { await page.locator('[data-b]:not(:disabled)').first().click(); await page.waitForTimeout(80); }
  check('esquemas: al llenar el último casillero el foco va a «Comprobar»', await foco('data-comprobar') !== null);
  await page.keyboard.press('Enter');
  check('esquemas: Enter comprueba y muestra el resultado', await page.getByText(/^Acertaste \d de \d$/u).isVisible());

  await abrir('CAUSAS_CRUZADAS');
  await page.getByRole('button', { name: 'Presentar' }).click();
  await page.getByText('Paso 1 de 9').waitFor();
  await page.keyboard.press('End');
  check('esquemas: Fin muestra todo al presentar', await page.getByText('Paso 9 de 9').isVisible() && await page.locator('dialog .fmr-esq-espera').count() === 0);
  await page.keyboard.press('Escape');
  check('esquemas: Escape termina la presentación', await page.locator('dialog[open]').count() === 0);

  await abrir('MAPA_7');
  await page.getByRole('button', { name: 'Ver el PDF' }).click();
  await page.locator('dialog iframe').waitFor({ timeout: 60000 });
  check('esquemas: la vista previa dice cuántas hojas tiene el PDF',
    await page.getByText(/· \d+ hojas? A4/u).waitFor({ timeout: 20000 }).then(() => true, () => false));
}
