/** Textos chicos que repiten varias pantallas del rediseño. */

/** Sólo la palabra según la cantidad: «aula» o «aulas». */
export const palabra = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios);
/** Cantidad y palabra: «1 aula», «3 aulas». */
export const plural = (n: number, uno: string, varios: string) => `${n} ${palabra(n, uno, varios)}`;

/** Día y mes en que se renueva el saldo de IA, en la hora de Buenos Aires. */
export { aiRenewalDay as diaRenovacion } from '../../../src/core/domain/shared/renewal-day.ts';

/** Tiempo de espera, sólo pasados unos segundos para que una respuesta rápida no muestre un contador. */
export function tiempoEspera(desde: number, ahora: number) {
  const segundos = Math.max(0, Math.floor((ahora - desde) / 1000));
  if (segundos < 5) return '';
  return segundos < 60 ? `Van ${segundos} s` : `Van ${Math.floor(segundos / 60)} min ${String(segundos % 60).padStart(2, '0')} s`;
}
