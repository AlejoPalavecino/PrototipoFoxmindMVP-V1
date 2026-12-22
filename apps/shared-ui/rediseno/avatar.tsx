/**
 * Iniciales de una persona. Con un solo texto (el nombre completo) toma la primera letra de las dos primeras palabras;
 * con varios (nombre y apellido) toma la primera letra de cada uno. Siempre en mayúscula y por carácter, no por unidad
 * de código, así que un emoji o una letra con acento no se parten.
 */
export function iniciales(...partes: readonly (string | null | undefined)[]) {
  const palabras = partes.length === 1 ? (partes[0] ?? '').trim().split(/\s+/u).slice(0, 2) : partes.map(parte => (parte ?? '').trim());
  return palabras.map(palabra => Array.from(palabra)[0] ?? '').join('').toLocaleUpperCase('es');
}

/** Uno de tres colores, siempre el mismo para el mismo nombre. El cuarto es del docente en el muro. */
export function colorPersona(...nombres: readonly (string | null | undefined)[]): 1 | 2 | 3 {
  const nombre = nombres.map(parte => (parte ?? '').trim()).filter(Boolean).join(' ');
  return ((Array.from(nombre).reduce((suma, letra) => suma + (letra.codePointAt(0) ?? 0), 0) % 3) + 1) as 1 | 2 | 3;
}

/** Círculo con las iniciales de una persona, igual en toda la aplicación. `clase` suma lo que cada pantalla necesite acomodar. */
export function Avatar({ nombres, clase, tamano }: { nombres: readonly (string | null | undefined)[]; clase?: string; tamano?: 'ch' | 'gr' }) {
  return <span className={['fmr-av', tamano && `fmr-av-${tamano}`, clase].filter(Boolean).join(' ')} data-color={colorPersona(...nombres)} aria-hidden="true">{iniciales(...nombres)}</span>;
}
