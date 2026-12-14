'use client';
import type { ReactNode } from 'react';
import { Nota } from './rediseno/Nota';

/** Envoltorio de `Nota`: error -> tono error (alerta); el resto -> tono aviso, el color cálido del aviso heredado. */
export function Notice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return <Nota como="div" tono={error ? 'error' : 'aviso'}>{children}</Nota>;
}
