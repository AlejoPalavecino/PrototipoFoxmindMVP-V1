import type { ReactNode } from 'react';
import { dibujosEstudio } from './dibujos-estudio.tsx';
import { dibujosDocentes } from './foxy-dibujos.tsx';

export type FoxyDibujoId = keyof typeof dibujosDocentes | keyof typeof dibujosEstudio;
const dibujos: Readonly<Record<FoxyDibujoId, ReactNode>> = { ...dibujosDocentes, ...dibujosEstudio };

/** El dibujo de una opción: el propio del campo o el general de su valor. */
export const dibujoDe = (campo: string, valor: string): FoxyDibujoId | undefined =>
  ([`${campo}.${valor}`, valor] as const).find((clave): clave is FoxyDibujoId => Object.hasOwn(dibujos, clave));

/** Decorativo: el nombre de la opción va siempre al lado. */
export function FoxyDibujo({ id }: { id: FoxyDibujoId }) {
  return <svg className="fmr-foxy-dib" viewBox="0 0 64 44" aria-hidden="true" focusable="false">{dibujos[id]}</svg>;
}
