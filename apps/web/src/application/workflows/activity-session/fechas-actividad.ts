const capital = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Día y hora como la maqueta: «Vie 11 dic · 16:15», en la hora del aula. */
export function diaHora(instant: string, zone: string) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('es-AR', { timeZone: zone, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(instant)).map(parte => [parte.type, parte.value.replaceAll('.', '')]));
  return `${capital(partes.weekday!)} ${partes.day} ${partes.month} · ${partes.hour}:${partes.minute}`;
}

export const cierre = (instant: string | null | undefined, zone: string) => instant ? `Cierra ${diaHora(instant, zone)}` : 'Sin fecha límite';

/** Qué pasa con una entrega que llega después del cierre. Sin fecha límite no hay nada que avisar. */
export const despuesDelCierre = (instant: string | null | undefined, aceptaTardias: boolean) => !instant ? ''
  : aceptaTardias ? 'Después del cierre se acepta como tardía.' : 'Después del cierre no se aceptan entregas.';
