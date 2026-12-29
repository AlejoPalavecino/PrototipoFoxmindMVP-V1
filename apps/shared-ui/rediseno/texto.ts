/** Textos chicos que repiten varias pantallas del rediseño. */

/** Sólo la palabra según la cantidad: «aula» o «aulas». */
export const palabra = (n: number, uno: string, varios: string) => (n === 1 ? uno : varios);
/** Cantidad y palabra: «1 aula», «3 aulas». */
export const plural = (n: number, uno: string, varios: string) => `${n} ${palabra(n, uno, varios)}`;

/** «Unidad 3: La luz». Si el nombre ya trae su número («Unidad 3: La luz», «Unidad III»), no lo repite. */
export function rotuloUnidad(numero: number, nombre?: string | null, separador = ': ') {
  const limpio = nombre?.trim() ?? '';
  if (!limpio) return `Unidad ${numero}`;
  return /^unidad\s+(?:n[°º.]?\s*)?(?:\d+|[ivx]+)(?![\p{L}\d])/iu.test(limpio) ? limpio : `Unidad ${numero}${separador}${limpio}`;
}

/** Día y mes en que se renueva el saldo de IA, en la hora de Buenos Aires. */
export { aiRenewalDay as diaRenovacion } from '../../../src/core/domain/shared/renewal-day.ts';

/** Tiempo de espera, sólo pasados unos segundos para que una respuesta rápida no muestre un contador. */
export function tiempoEspera(desde: number, ahora: number) {
  const segundos = Math.max(0, Math.floor((ahora - desde) / 1000));
  if (segundos < 5) return '';
  return segundos < 60 ? `Van ${segundos} s` : `Van ${Math.floor(segundos / 60)} min ${String(segundos % 60).padStart(2, '0')} s`;
}

/** «Hoy», «Ayer» o «Lunes 14 de diciembre»; lo que no guardó su fecha queda en «Antes». */
export function tituloDia(iso: string | undefined, ahora = new Date()) {
  const fecha = new Date(iso ?? '');
  if (Number.isNaN(fecha.getTime())) return 'Antes';
  const ayer = new Date(ahora); ayer.setDate(ahora.getDate() - 1);
  if (fecha.toDateString() === ahora.toDateString()) return 'Hoy';
  if (fecha.toDateString() === ayer.toDateString()) return 'Ayer';
  const texto = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', ...(fecha.getFullYear() === ahora.getFullYear() ? {} : { year: 'numeric' }) }).format(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
