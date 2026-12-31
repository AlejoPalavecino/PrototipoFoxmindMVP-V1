// Preferencias de accesibilidad en el navegador real (odd/tasks/accesibilidad.md): el script que corre antes de dibujar
// la página, lo que cada atributo le hace a la capa, y que el texto ampliado no desborde las páginas de la galería.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { verificarPanel } from './verificar-panel.mjs';
import { ACCESSIBILITY_STORAGE_KEY, accessibilityScript } from '../../../apps/web/src/application/server/accessibility-script.ts';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
/** Violaciones conocidas, por página de la galería y regla: cuántos elementos. Sólo puede achicarse. */
export const LINEA_BASE_AXE = new URL('./axe-linea-base.json', import.meta.url);
// El idioma y el título los pone _document.tsx y cada página de la aplicación; la galería no los tiene.
const REGLAS_DE_LA_APLICACION = ['html-has-lang', 'document-title'];
const NIVEL = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Corre axe con las reglas de WCAG 2.2 AA sobre cada página de la galería, a dos anchos, y compara con la línea base. */
async function verificarAxe(page, url, check) {
  const base = JSON.parse(readFileSync(LINEA_BASE_AXE, 'utf8')).paginas;
  const encontrado = {};
  for (const ruta of ['', 'armazon', 'inicio', 'inicio-estudiante', 'chat', 'esquemas']) {
    const pagina = `/${ruta}`, cuenta = {}, donde = {};
    for (const ancho of [375, 1280]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto(url + ruta, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(axe);
      const violaciones = await page.evaluate(([nivel, fuera]) => window.axe.run(document, { runOnly: { type: 'tag', values: nivel }, rules: Object.fromEntries(fuera.map(regla => [regla, { enabled: false }])) })
        .then(resultado => resultado.violations.map(violacion => ({ regla: violacion.id, elementos: violacion.nodes.map(nodo => nodo.target.join(' ')) }))), [NIVEL, REGLAS_DE_LA_APLICACION]);
      // Un mismo elemento puede fallar en los dos anchos: cuenta el peor.
      for (const { regla, elementos } of violaciones) if (elementos.length > (cuenta[regla] ?? 0)) { cuenta[regla] = elementos.length; donde[regla] = elementos; }
    }
    encontrado[pagina] = cuenta;
    const esperado = base[pagina] ?? {};
    const de_mas = Object.keys(cuenta).filter(regla => cuenta[regla] > (esperado[regla] ?? 0));
    const de_menos = Object.keys(esperado).filter(regla => (cuenta[regla] ?? 0) < esperado[regla]);
    check(`accesibilidad: axe no encuentra violaciones nuevas de WCAG 2.2 AA en ${pagina}`, de_mas.length === 0,
      de_mas.map(regla => `${regla}: ${cuenta[regla]} (línea base ${esperado[regla] ?? 0}) → ${donde[regla].slice(0, 4).join(' · ')}`).join(' | '));
    check(`accesibilidad: la línea base de axe de ${pagina} está al día`, de_menos.length === 0,
      de_menos.map(regla => `${regla}: ${cuenta[regla] ?? 0}, la línea base dice ${esperado[regla]}; achicala`).join(' | '));
  }
  return encontrado;
}

// La galería no usa _document.tsx: se guarda la elección y se corre el mismo script que la aplicación pone en <head>.
async function elegir(page, preferencias) {
  await page.evaluate(([clave, valor, script]) => {
    for (const atributo of [...document.documentElement.attributes]) if (atributo.name.startsWith('data-fm-')) document.documentElement.removeAttribute(atributo.name);
    if (valor) localStorage.setItem(clave, valor); else localStorage.removeItem(clave);
    new Function(script)();
  }, [ACCESSIBILITY_STORAGE_KEY, preferencias ? JSON.stringify(preferencias) : null, accessibilityScript]);
  await page.waitForTimeout(150);
}

// Lo que puede elegirse, de a una y todo junto, que es el caso más exigente.
const COMBINACIONES = {
  'de fábrica': {}, 'texto al 130 %': { textSize: '130' }, 'texto al 150 %': { textSize: '150' }, 'contraste alto': { contrast: 'high' }, 'fuente legible': { font: 'legible' },
  'fuente para dislexia': { font: 'dyslexia' }, 'espaciado amplio': { spacing: 'wide' }, 'todo junto': { textSize: '150', contrast: 'high', font: 'dyslexia', spacing: 'wide' },
};
const PAGINAS = ['', 'armazon', 'inicio', 'inicio-estudiante', 'chat', 'esquemas'];

/** Qué desborda la página, qué texto se corta, cuál queda de a una o dos letras por renglón, cuál se sale de su control y qué control mide menos de 24 px. */
export const medirPagina = () => {
  const nombre = e => `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ').slice(0, 2).join('.')} «${(e.textContent || '').trim().slice(0, 28)}»`;
  const cortado = new Set(), afuera = new Set(), chico = new Set(), apilado = new Set();
  for (const e of document.querySelectorAll('.fmr *')) {
    const estilo = getComputedStyle(e), caja = e.getBoundingClientRect();
    if (!caja.width || estilo.visibility === 'hidden' || e.closest('svg, .fmr-solo-lector, [aria-hidden="true"], details:not([open]) > :not(summary)')) continue;
    if (e.matches('button, a, input, select, textarea, [role="tab"], summary') && estilo.display !== 'inline' && (caja.width < 24 || caja.height < 24)) chico.add(`${nombre(e)} ${Math.floor(caja.width)}×${Math.floor(caja.height)}`);
    if (![...e.childNodes].some(nodo => nodo.nodeType === 3 && nodo.textContent.trim())) continue;
    const renglones = document.createRange(); renglones.selectNodeContents(e);
    if (e.textContent.trim().length > 8 && renglones.getBoundingClientRect().width < parseFloat(estilo.fontSize) * 2.2 && caja.height > parseFloat(estilo.fontSize) * 5) apilado.add(nombre(e));
    if (['hidden', 'clip'].includes(estilo.overflowX)) { if (estilo.position !== 'absolute' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) cortado.add(nombre(e)); continue; }
    const control = e.closest('button, a, [class*="ficha"]');
    if (!control || getComputedStyle(control).display === 'inline') continue;
    const rango = document.createRange(); rango.selectNodeContents(e);
    const texto = rango.getBoundingClientRect(), marco = control.getBoundingClientRect();
    if (texto.right > marco.right + 2 || texto.left < marco.left - 2 || texto.bottom > marco.bottom + 3) afuera.add(nombre(e));
  }
  return { sobra: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth), cortado: [...cortado], afuera: [...afuera], chico: [...chico], apilado: [...apilado] };
};

async function verificarCombinaciones(page, url, check) {
  const tareas = PAGINAS.flatMap(ruta => [375, 1280].map(ancho => ({ ruta, ancho }))), fallas = Object.fromEntries(Object.keys(COMBINACIONES).map(nombre => [nombre, []]));
  // Cuatro páginas a la vez, cada una con su contexto: la elección guardada de una no llega a la otra.
  await Promise.all(Array.from({ length: 4 }, async () => {
    const contexto = await page.context().browser().newContext(), propia = await contexto.newPage();
    for (let tarea; (tarea = tareas.shift());) {
      await propia.setViewportSize({ width: tarea.ancho, height: 900 });
      await propia.goto(url + tarea.ruta, { waitUntil: 'networkidle' });
      await propia.evaluate(axe);
      for (const [nombre, preferencias] of Object.entries(COMBINACIONES)) {
        await elegir(propia, preferencias);
        await propia.evaluate(() => Promise.all([...document.fonts].filter(fuente => fuente.status === 'loading').map(fuente => fuente.loaded)).then(() => document.fonts.ready));
        await propia.waitForTimeout(250);
        const { sobra, ...listas } = await propia.evaluate(medirPagina);
        // Los nombres largos con puntos suspensivos son del diseño de fábrica; cuando el texto ocupa más, bajan de renglón.
        const problemas = [...(sobra ? [`desborda ${sobra}px`] : []), ...Object.entries(listas).flatMap(([que, donde]) => donde.length ? [`${que}: ${donde.slice(0, 4).join(', ')}`] : [])];
        if (preferencias.contrast === 'high') problemas.push(...await propia.evaluate(() => window.axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast-enhanced'] }, rules: { 'color-contrast-enhanced': { enabled: true } } })
          .then(({ violations }) => violations.flatMap(({ nodes }) => nodes.map(nodo => `texto a menos de 7:1: ${nodo.target.join(' ')}`)))));
        if (problemas.length) fallas[nombre].push(`/${tarea.ruta} a ${tarea.ancho} px → ${problemas.slice(0, 4).join(' | ')}`);
      }
    }
    await contexto.close();
  }));
  for (const [nombre, donde] of Object.entries(fallas))
    check(`accesibilidad: con ${nombre}, ninguna página desborda, corta texto ni tiene controles de menos de 24 px`, donde.length === 0, donde.join(' ;; '));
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
  await verificarCombinaciones(page, url, check);
  await verificarPanel(page, url, check, axe);
  await page.goto(url, { waitUntil: 'networkidle' });
  await elegir(page, null);
  const encontrado = await verificarAxe(page, url, check);
  if (process.env.AXE_MOSTRAR) console.log(`AXE ${JSON.stringify(encontrado)}`);
}
