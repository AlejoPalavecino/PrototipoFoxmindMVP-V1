import type { Oracion } from './pagina.ts';

/** El nombre de la marca en las hojas de estilo: `::highlight(fmr-oracion)`. */
export const MARCA = 'fmr-oracion';
let anterior: Oracion | null = null, desplazada = 0;

const puedeMarcar = () => typeof Highlight === 'function' && typeof CSS !== 'undefined' && 'highlights' in CSS;
const caja = ({ rango, bloque }: Oracion) => {
  const propia = rango?.getBoundingClientRect();
  return propia && propia.height > 0 ? propia : bloque.getBoundingClientRect();
};
function zonaQueSeDesplaza(elemento: Element): Element {
  for (let padre = elemento.parentElement; padre && padre !== document.body; padre = padre.parentElement)
    if (padre.scrollHeight > padre.clientHeight + 1 && /auto|scroll/u.test(getComputedStyle(padre).overflowY)) return padre;
  return document.scrollingElement ?? document.documentElement;
}
/** La barra fija que tapa ese punto, si no es la ventana donde está la propia oración. */
function barraEn(x: number, y: number, bloque: Element): DOMRect | null {
  for (let nodo = document.elementFromPoint(x, y); nodo && !nodo.contains(bloque); nodo = nodo.parentElement)
    if (/sticky|fixed/u.test(getComputedStyle(nodo).position)) return nodo.getBoundingClientRect();
  return null;
}
/** Desde dónde y hasta dónde se ve la zona, sin contar las barras fijas de arriba y de abajo. */
function visibleEn(zona: Element, oracion: Oracion): [arriba: number, abajo: number] {
  const propia = zona === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : zona.getBoundingClientRect();
  const { left, width } = caja(oracion), x = Math.min(window.innerWidth - 1, Math.max(0, left + width / 2));
  let arriba = Math.max(0, propia.top), abajo = Math.min(window.innerHeight, propia.bottom);
  for (let barra; (barra = barraEn(x, arriba + 1, oracion.bloque)) && barra.bottom > arriba + 1 && barra.bottom < abajo;) arriba = barra.bottom;
  for (let barra; (barra = barraEn(x, abajo - 1, oracion.bloque)) && barra.top < abajo - 1 && barra.top > arriba;) abajo = barra.top;
  return [arriba, abajo];
}
const seVe = (oracion: Oracion, zona: Element) => {
  const { top, bottom } = caja(oracion), [arriba, abajo] = visibleEn(zona, oracion);
  return bottom > arriba && top < abajo;
};

/** La página acompaña a la voz sin pelear con la persona: si se fue a mirar otra parte, no la trae de vuelta. */
function acompanar(oracion: Oracion) {
  const zona = zonaQueSeDesplaza(oracion.bloque), previa = anterior;
  // Un desplazamiento propio puede no haber terminado cuando empieza la oración siguiente: no es que la persona se fue.
  if (previa?.bloque.isConnected && performance.now() - desplazada > 1_500 && !seVe(previa, zona)) return;
  const { top, bottom } = caja(oracion), [arriba, abajo] = visibleEn(zona, oracion), aire = (abajo - arriba) * .1;
  if (top >= arriba + aire && bottom <= abajo - aire) return;
  const quieto = document.documentElement.dataset.fmMotion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  desplazada = performance.now();
  zona.scrollBy({ top: top - (arriba + aire * 2), behavior: quieto ? 'instant' : 'smooth' });
}

/**
 * Marca la oración que suena. Con la marca del navegador no se toca lo que dibujó React; donde no existe, o si no hay texto
 * a la vista (una imagen, un esquema), se marca el bloque entero.
 */
export function mostrarOracion(oracion: Oracion | null) {
  anterior?.bloque.removeAttribute('data-sonando');
  if (puedeMarcar()) CSS.highlights.delete(MARCA);
  if (oracion) {
    if (oracion.rango?.getClientRects().length && puedeMarcar()) CSS.highlights.set(MARCA, new Highlight(oracion.rango));
    else oracion.bloque.setAttribute('data-sonando', '');
    acompanar(oracion);
  }
  anterior = oracion;
}
