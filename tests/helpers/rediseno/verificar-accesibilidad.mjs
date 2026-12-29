// Preferencias de accesibilidad en el navegador real (odd/tasks/accesibilidad.md): el script que corre antes de dibujar
// la página, lo que cada atributo le hace a la capa, y que el texto ampliado no desborde las páginas de la galería.
import { ACCESSIBILITY_STORAGE_KEY, accessibilityScript } from '../../../apps/web/src/application/server/accessibility-script.ts';

// La galería no usa _document.tsx: se guarda la elección y se corre el mismo script que la aplicación pone en <head>.
async function elegir(page, preferencias) {
  await page.evaluate(([clave, valor, script]) => {
    for (const atributo of [...document.documentElement.attributes]) if (atributo.name.startsWith('data-fm-')) document.documentElement.removeAttribute(atributo.name);
    if (valor) localStorage.setItem(clave, valor); else localStorage.removeItem(clave);
    new Function(script)();
  }, [ACCESSIBILITY_STORAGE_KEY, preferencias ? JSON.stringify(preferencias) : null, accessibilityScript]);
  await page.waitForTimeout(150);
}

export async function verificarAccesibilidad(page, url, check) {
  const medir = () => page.evaluate(() => ({
    raiz: parseFloat(getComputedStyle(document.documentElement).fontSize),
    titulo: parseFloat(getComputedStyle(document.querySelector('.fmr h1')).fontSize),
    atributos: [...document.documentElement.attributes].filter(atributo => atributo.name.startsWith('data-fm-')).map(atributo => `${atributo.name}=${atributo.value}`),
    foxy: parseFloat(getComputedStyle(document.querySelector('.fmr-foxy-trabajando img')).animationDuration),
    sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url, { waitUntil: 'networkidle' });
  await elegir(page, null);
  const fabrica = await medir();
  check('accesibilidad: sin nada guardado no hay atributos y la raíz mide lo de siempre', fabrica.atributos.length === 0 && fabrica.raiz === 16 && fabrica.foxy > 0.1, JSON.stringify(fabrica));
  await elegir(page, { textSize: '130', motion: 'reduced', contrast: 'oscuro' });
  const elegido = await medir();
  check('accesibilidad: el script pone los atributos de lo elegido y descarta lo que no está en el catálogo',
    elegido.atributos.join(' ') === 'data-fm-text-size=130 data-fm-motion=reduced', elegido.atributos.join(' '));
  check('accesibilidad: al 130 % crecen la raíz y los títulos', Math.abs(elegido.raiz - 20.8) < 0.01 && Math.abs(elegido.titulo / fabrica.titulo - 1.3) < 0.01, JSON.stringify(elegido));
  check('accesibilidad: «reducido» apaga la animación de Foxy', elegido.foxy < 0.001, String(elegido.foxy));
  // Los esquemas a 375 px todavía desbordan con el texto ampliado (H5 de la propuesta): se arreglan en la etapa 1.
  for (const ruta of ['', 'armazon', 'inicio', 'inicio-estudiante', 'chat']) {
    for (const ancho of [375, 1280]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto(url + ruta, { waitUntil: 'networkidle' });
      await elegir(page, { textSize: '150' });
      const { sobra } = await medir().catch(() => page.evaluate(() => ({ sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth })));
      check(`accesibilidad: /${ruta} al 150 % a ${ancho} px sin desborde horizontal`, sobra <= 0, `sobra ${sobra}px`);
    }
  }
  await page.goto(url, { waitUntil: 'networkidle' });
  await elegir(page, null);
}
