/**
 * Iniciales de una persona. Con un solo texto (el nombre completo) toma la primera letra de las dos primeras palabras;
 * con varios (nombre y apellido) toma la primera letra de cada uno. Siempre en mayúscula y por carácter, no por unidad
 * de código, así que un emoji o una letra con acento no se parten.
 */
export function iniciales(...partes: readonly (string | null | undefined)[]) {
  const palabras = partes.length === 1 ? (partes[0] ?? '').trim().split(/\s+/u).slice(0, 2) : partes.map(parte => (parte ?? '').trim());
  return palabras.map(palabra => Array.from(palabra)[0] ?? '').join('').toLocaleUpperCase('es');
}

/** Círculo con las iniciales de una persona. La clase la pone quien lo usa: cada pantalla dibuja el suyo. */
export function Avatar({ nombres, clase }: { nombres: readonly (string | null | undefined)[]; clase?: string }) {
  return <span className={clase} aria-hidden="true">{iniciales(...nombres)}</span>;
}
