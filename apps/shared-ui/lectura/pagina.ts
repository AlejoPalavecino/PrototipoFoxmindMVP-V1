import { paraDecir, partirOraciones } from './oraciones.ts';

/** Una oración para leer: qué dice la voz y dónde está en la pantalla. Sin `rango` (una imagen), se marca el bloque. */
export type Oracion = { texto: string; rango: Range | null; bloque: Element };

/** Lo que es de la pantalla y no del contenido. Una respuesta tapada tampoco se lee: adelantaría lo que hay que pensar. */
const AFUERA = 'button, input, select, textarea, svg, canvas, script, style, nav, summary, [hidden], [aria-hidden="true"], .fmr-solo-lector, [data-no-leer], dialog';
const ESQUEMA = '.fmr-esq', LISTA = 'details.fmr-esq-lista';
type Punto = { nodo: Text; desde: number; largo: number };

class Lectura {
  readonly oraciones: Oracion[] = [];
  private texto = '';
  private puntos: Punto[] = [];
  private bloque: Element | null = null;
  private antes = '';

  sumar(nodo: Text, bloque: Element, conRenglones: boolean) {
    const partes = conRenglones ? nodo.data.split(/(?<=\n)/u) : [nodo.data];
    let desde = 0;
    for (const parte of partes) {
      this.bloque ??= bloque;
      this.puntos.push({ nodo, desde, largo: parte.length });
      this.texto += parte;
      desde += parte.length;
      if (conRenglones && parte.endsWith('\n')) this.cerrar();
    }
  }
  /** Se dice delante de lo próximo: el número de un punto o la columna de una celda. */
  anteponer(texto: string) { this.antes = texto; }
  imagen(imagen: HTMLImageElement) {
    this.cerrar();
    const texto = paraDecir(imagen.alt);
    if (!texto) return;
    this.oraciones.push({ texto: `${this.antes}Imagen: ${texto}`, rango: null, bloque: imagen });
    this.antes = '';
  }
  cerrar() {
    const { texto, puntos, bloque } = this;
    this.texto = ''; this.puntos = []; this.bloque = null;
    if (!bloque) return;
    for (const [desde, hasta] of partirOraciones(texto)) {
      const rango = document.createRange();
      rango.setStart(...lugar(puntos, desde, false));
      rango.setEnd(...lugar(puntos, hasta, true));
      this.oraciones.push({ texto: this.antes + paraDecir(texto.slice(desde, hasta)), rango, bloque });
      this.antes = '';
    }
  }
}

function lugar(puntos: Punto[], posicion: number, fin: boolean): [Text, number] {
  for (const { nodo, desde, largo } of puntos) {
    if (fin ? posicion <= largo : posicion < largo) return [nodo, desde + posicion];
    posicion -= largo;
  }
  const ultimo = puntos.at(-1)!;
  return [ultimo.nodo, ultimo.desde + ultimo.largo];
}

function delante(elemento: Element): string {
  const padre = elemento.parentElement;
  if (elemento.tagName === 'LI' && padre instanceof HTMLOListElement)
    return `${padre.start + [...padre.children].filter(hijo => hijo.tagName === 'LI').indexOf(elemento)}: `;
  if (elemento instanceof HTMLTableCellElement && elemento.tagName === 'TD') {
    const columna = elemento.closest('table')?.tHead?.rows[0]?.cells[elemento.cellIndex]?.textContent?.trim();
    return columna ? `${paraDecir(columna)}: ` : '';
  }
  return '';
}

function recorrer(elemento: Element, lectura: Lectura, bloque: Element) {
  if (elemento.matches(AFUERA)) return;
  if (elemento.matches(ESQUEMA)) {
    // El dibujo dice con posición y flechas lo que la lista dice con palabras. En «Ponete a prueba» no hay lista, y no se lee.
    lectura.cerrar();
    for (const parte of elemento.querySelector(LISTA)?.children ?? []) recorrer(parte, lectura, elemento);
    return lectura.cerrar();
  }
  if (elemento instanceof HTMLDetailsElement && !elemento.open) return;
  if (elemento instanceof HTMLImageElement) return lectura.imagen(elemento);
  if (elemento.tagName === 'BR') return lectura.cerrar();
  // Los nombres de las columnas se dicen con cada celda.
  if (elemento.tagName === 'THEAD' && elemento.closest('table')?.tBodies[0]?.rows.length) return;
  const estilo = getComputedStyle(elemento);
  if (estilo.display === 'none' || estilo.visibility === 'hidden') return;
  const propio = !/^(?:inline|contents|ruby)/u.test(estilo.display), conRenglones = estilo.whiteSpace.startsWith('pre') || estilo.whiteSpace === 'break-spaces';
  if (propio) { lectura.cerrar(); bloque = bloque.matches(ESQUEMA) ? bloque : elemento; }
  const antes = delante(elemento);
  if (antes) lectura.anteponer(antes);
  // El epígrafe que repite la descripción de la imagen no se dice dos veces.
  const imagen = elemento.tagName === 'FIGCAPTION' ? elemento.parentElement?.querySelector('img') : null;
  if (!imagen || imagen.alt.trim() !== elemento.textContent?.trim()) for (const hijo of elemento.childNodes) {
    if (hijo instanceof Text) lectura.sumar(hijo, bloque, conRenglones); else if (hijo instanceof Element) recorrer(hijo, lectura, bloque);
  }
  if (propio) lectura.cerrar();
  // Un punto o una celda sin texto no le deja su número o su columna a lo que sigue.
  if (antes) lectura.anteponer('');
}

/**
 * Las oraciones de lo que se ve: todo lo marcado con `data-leer` dentro de `raiz`, en el orden de la pantalla. Se lee lo ya
 * dibujado, sin signos de formato, y no el texto guardado: así la voz dice lo mismo que se ve.
 */
export function leerPagina(raiz: Element): Oracion[] {
  const lectura = new Lectura(), ventana = raiz.closest('dialog');
  for (const parte of raiz.querySelectorAll('[data-leer]')) {
    // Ya la leyó la que la contiene, es de otra lectura, o es la copia que abre «Ver en grande».
    const dentroDeOtra = parte.parentElement!.closest('[data-leer]');
    if ((dentroDeOtra && raiz.contains(dentroDeOtra)) || parte.closest('[data-lectura]') !== raiz || parte.closest('dialog') !== ventana || !parte.checkVisibility()) continue;
    recorrer(parte, lectura, parte);
    lectura.cerrar();
  }
  return lectura.oraciones;
}
