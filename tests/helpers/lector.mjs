// Lo que una pantalla le entrega a un lector y a quien usa sólo el teclado (odd/tasks/accesibilidad.md, etapa 2).
// No reemplaza escuchar un lector real: comprueba nombres, títulos, tablas y foco, que es lo que se puede medir.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const NIVEL = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// Buenas prácticas de axe que un lector nota: con qué título empieza la pantalla, en qué orden siguen y qué zonas tiene.
const PRACTICAS = ['heading-order', 'page-has-heading-one', 'landmark-one-main', 'landmark-unique', 'empty-heading', 'empty-table-header', 'aria-dialog-name', 'aria-treeitem-name', 'region'];

/**
 * El nombre contiene lo que se ve (WCAG 2.5.3). axe compara con todo el texto del control, también con el detalle de una
 * tarjeta. Acá se acepta que ese detalle esté en la descripción (`aria-describedby`), y no cuentan los signos, las iniciales del avatar ni el atajo
 * de teclado, que el lector recibe por `aria-keyshortcuts`. El resto de lo que marca axe es una falla.
 */
const nombreContieneLoVisible = selector => {
  const e = document.querySelector(selector), limpio = texto => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const nombre = ` ${limpio(e.getAttribute('aria-label') ?? '')} `;
  const textos = raiz => { const lista = [], paseo = raiz && document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); while (paseo?.nextNode()) lista.push(limpio(paseo.currentNode.data)); return lista; };
  const descrito = ` ${(e.getAttribute('aria-describedby') ?? '').split(' ').flatMap(id => textos(document.getElementById(id))).filter(Boolean).join(' ')} `;
  const trozos = [], paseo = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  while (paseo.nextNode()) if (!paseo.currentNode.parentElement.closest('kbd, .fmr-solo-lector, .fmr-av, [class*="avatar"]') && limpio(paseo.currentNode.data)) trozos.push(limpio(paseo.currentNode.data));
  // Algo de lo visible tiene que estar en el nombre: una descripción sola no alcanza para nombrarlo por voz.
  // Una abreviatura («Lun») vale si el nombre dice la palabra entera («lunes»).
  const dice = trozo => nombre.includes(` ${trozo} `) || (/^\p{L}{3}$/u.test(trozo) && nombre.includes(` ${trozo}`));
  return trozos.some(dice) && trozos.every(trozo => dice(trozo) || descrito.includes(` ${trozo} `));
};

/** Violaciones de axe: WCAG 2.2 A y AA, y las buenas prácticas de arriba. */
export async function conAxe(page, { sin = [] } = {}) {
  await page.evaluate(axe);
  const halladas = await page.evaluate(async ([nivel, practicas, fuera]) => {
    const describir = resultado => resultado.violations.flatMap(({ id, nodes }) => nodes.map(nodo => ({ id, donde: nodo.target.join(' '), html: nodo.html.slice(0, 160) })));
    const nivelAA = await window.axe.run(document, { runOnly: { type: 'tag', values: nivel }, rules: Object.fromEntries(fuera.map(regla => [regla, { enabled: false }])) });
    const deMas = await window.axe.run(document, { runOnly: { type: 'rule', values: practicas.filter(regla => !fuera.includes(regla)) } });
    return [...describir(nivelAA), ...describir(deMas)];
  }, [NIVEL, PRACTICAS, sin]);
  const fallas = [];
  for (const { id, donde, html } of halladas) if (id !== 'label-content-name-mismatch' || !await page.evaluate(nombreContieneLoVisible, donde)) fallas.push(`${id}: ${donde} ${html}`);
  return fallas;
}

/** Lo que axe no mira: tablas sin título y nombres puestos donde el lector los ignora. */
export const medirLector = () => {
  const problemas = [], visible = e => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[aria-hidden="true"]');
  const que = e => `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ')[0]} «${(e.textContent ?? '').trim().slice(0, 40)}»`;
  for (const tabla of document.querySelectorAll('table, [role="table"], [role="grid"]'))
    if (visible(tabla) && !tabla.querySelector(':scope > caption')?.textContent.trim() && !tabla.getAttribute('aria-label') && !tabla.getAttribute('aria-labelledby') && !tabla.closest('[role="region"][aria-label]')) problemas.push(`tabla sin título: ${que(tabla)}`);
  for (const e of document.querySelectorAll('span[aria-label]:not([role]), div[aria-label]:not([role]), p[aria-label]:not([role]), small[aria-label]:not([role]), strong[aria-label]:not([role]), b[aria-label]:not([role]), i[aria-label]:not([role])'))
    if (visible(e)) problemas.push(`nombre en un elemento sin rol, que el lector no lee: ${que(e)} «${e.getAttribute('aria-label')}»`);
  return problemas;
};

/** Recorre la pantalla con Tab: todo lo que se puede usar recibe el foco, se ve cuál lo tiene y no queda atrapado. */
export async function recorrerConTab(page, { maximo = 400 } = {}) {
  await page.evaluate(() => { document.activeElement?.blur?.(); getSelection()?.removeAllRanges(); window.scrollTo(0, 0); });
  const esperados = await page.evaluate(() => {
    const ambito = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document;
    const usables = [...ambito.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]')].filter(e => !e.disabled && !e.closest('fieldset:disabled')
      && e.tabIndex >= 0 && e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]') && e.tagName !== 'NEXTJS-PORTAL');
    const grupos = new Set();
    window.__porVisitar = new Set(usables.filter(e => {
      if (e.type !== 'radio') return true;
      const clave = `${e.name}|${e.form?.id ?? ''}`;
      const elegido = usables.find(otro => otro.type === 'radio' && otro.name === e.name && otro.checked);
      if (elegido ? elegido !== e : grupos.has(clave)) return false;
      grupos.add(clave); return true;
    }));
    return window.__porVisitar.size;
  });
  const sinMarca = new Set();
  let quieto = 0;
  for (let i = 0; i < Math.min(maximo, esperados + 30) && quieto < 3; i++) {
    await page.keyboard.press('Tab');
    const paso = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return { fuera: true };
      // Un campo de fecha recibe varios Tab seguidos: día, mes, año y su botón, cuyo foco dibuja el navegador.
      const fecha = ['date', 'time', 'datetime-local', 'month'].includes(e.type), repetido = window.__anterior === e; window.__anterior = e;
      window.__porVisitar.delete(e);
      // La marca puede estar en el propio elemento, en su etiqueta o en la caja que lo rodea.
      const cadena = [e, e.nextElementSibling, e.closest('label'), e.parentElement, e.parentElement?.parentElement].filter(Boolean);
      const marca = cadena.some(nodo => { const s = getComputedStyle(nodo); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (nodo !== e.parentElement?.parentElement && s.boxShadow !== 'none' && nodo.matches(':focus-visible, :focus-within')); });
      return { repetido: repetido && !fecha, marca: marca || (fecha && !e.matches(':focus')), que: `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ')[0]} «${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40)}»` };
    });
    if (paso.repetido) quieto++; else quieto = 0;
    if (!paso.fuera && !paso.marca) sinMarca.add(paso.que);
  }
  const faltan = await page.evaluate(() => [...window.__porVisitar].filter(e => e.isConnected && e.checkVisibility({ visibilityProperty: true }))
    .map(e => `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ')[0]} «${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40)}»`));
  return [...(quieto >= 3 ? ['el foco queda atrapado'] : []), ...faltan.map(que => `no llega con Tab: ${que}`), ...[...sinMarca].map(que => `foco sin marca: ${que}`)];
}

/** Espera a que termine lo que está entrando: a mitad de una transición, el contraste no es el que se lee. */
const quieta = page => page.evaluate(() => Promise.race([new Promise(listo => { setTimeout(listo, 1500); }),
  Promise.allSettled(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished))]).then(() => undefined));

/** Todo junto, para una pantalla ya cargada. */
export const revisarPantalla = async (page, opciones) => [...await quieta(page) ?? [], ...await conAxe(page, opciones), ...await page.evaluate(medirLector), ...await recorrerConTab(page, opciones)];

/** Llega con Tab hasta un control, como quien no usa el mouse, y devuelve si llegó. */
export async function llegarConTab(page, control, maximo = 250) {
  await control.waitFor();
  for (let i = 0; i <= maximo; i++) {
    if (await control.evaluate(e => e === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`No se llega con Tab a ${control}`);
}
/** Llega con Tab y lo activa con el teclado. */
export async function usar(page, control, tecla = 'Enter') { await llegarConTab(page, control); await page.keyboard.press(tecla); }

/**
 * Una ventana o un menú: se abre con Enter, recibe el foco, se cierra con Escape y devuelve el foco a quien la abrió.
 * Después se vuelve a abrir y se mide lo que muestra; un menú no, porque se cierra al salir con Tab.
 */
export async function revisarVentana(page, boton) {
  const capas = page.locator('dialog[open], [role=menu], [role=listbox], [popover]:popover-open'), fallas = [], habia = await capas.count();
  const abrir = async () => { await boton.focus(); await page.keyboard.press('Enter'); await capas.nth(habia).waitFor({ timeout: 8000 }); await page.waitForTimeout(350); };
  await abrir();
  if (!await capas.last().evaluate(capa => { const a = document.activeElement; return capa.contains(a) || a?.getAttribute('aria-expanded') === 'true'; })) fallas.push('el foco no entra');
  const menu = await capas.last().evaluate(capa => capa.matches('[role=menu], [role=listbox]'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(350);
  if (await capas.count() > habia) return [...fallas, 'Escape no la cierra'];
  if (!await boton.evaluate(e => e === document.activeElement)) fallas.push('el foco no vuelve al botón');
  if (menu) return fallas;
  await abrir(); fallas.push(...await revisarPantalla(page));
  await page.keyboard.press('Escape'); await page.waitForTimeout(350);
  return fallas;
}

/** Desde acá, guarda en `window.oido` lo que un lector anunciaría: cada texto nuevo de una zona en vivo. */
export const escuchar = page => page.evaluate(() => {
  window.oido = [];
  const zona = nodo => (nodo.nodeType === 1 ? nodo : nodo.parentElement)?.closest('[role=status], [role=alert], [aria-live]:not([aria-live=off])');
  new MutationObserver(cambios => { for (const cambio of cambios) {
    // Un aviso urgente se dice aunque llegue ya escrito; una zona tranquila, sólo si ya estaba en la página.
    const urgentes = [...cambio.addedNodes].flatMap(nodo => nodo.nodeType === 1 ? [...(nodo.matches('[role=alert]') ? [nodo] : []), ...nodo.querySelectorAll('[role=alert]')] : []);
    for (const texto of [zona(cambio.target), ...urgentes].map(nodo => nodo?.textContent.trim())) if (texto && window.oido.at(-1) !== texto) window.oido.push(texto);
  } }).observe(document.body, { subtree: true, childList: true, characterData: true });
});
