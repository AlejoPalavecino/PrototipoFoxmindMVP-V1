/**
 * Agrupa lo que se escribe en el campo del código como XXXX-XXXX (corte 5, parte 5b.1). Es sólo presentación: la API
 * normaliza y decide (`normalizeAccessCodeInput`). Un código anterior de 6 dígitos queda junto para no confundirlo con
 * uno nuevo a medio escribir.
 */
export function agruparCodigo(valor: string): string {
  const limpio = valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (limpio.length <= 4 || /^[0-9]{5,6}$/.test(limpio)) return limpio;
  return `${limpio.slice(0, 4)}-${limpio.slice(4)}`;
}
