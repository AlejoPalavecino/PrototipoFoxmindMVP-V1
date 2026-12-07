// Movimiento con teclado que comparten pestañas, menú y desplegable.

/** Índice al que lleva una tecla de navegación; `null` si la tecla no mueve. */
export function moverIndice(actual: number, total: number, tecla: string, { ciclico = true }: { ciclico?: boolean } = {}): number | null {
  if (total <= 0) return null;
  if (tecla === 'Home') return 0;
  if (tecla === 'End') return total - 1;
  const paso = tecla === 'ArrowRight' || tecla === 'ArrowDown' ? 1 : tecla === 'ArrowLeft' || tecla === 'ArrowUp' ? -1 : 0;
  if (!paso) return null;
  const destino = actual + paso;
  return ciclico ? (destino + total) % total : Math.min(Math.max(destino, 0), total - 1);
}

const plano = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Primer elemento, después de `desde`, cuya etiqueta empieza con la letra. Da la vuelta. */
export function buscarPorLetra(etiquetas: readonly string[], letra: string, desde: number): number | null {
  const buscada = plano(letra);
  for (let paso = 1; paso <= etiquetas.length; paso++) {
    const indice = (desde + paso) % etiquetas.length;
    if (plano(etiquetas[indice]).startsWith(buscada)) return indice;
  }
  return null;
}
