'use client';
import { useState } from 'react';
import type { AcademicTarget } from '../../../../../../src/core/contracts/notifications.ts';

/** Destino que abre Actividades: el que llega de afuera (Inicio, avisos, agenda) o el que pide la dirección con atrás y
 * adelante (7b). Un destino nuevo de afuera deja sin efecto el último pedido por la dirección. */
export function useDestinoPorRuta(target: AcademicTarget | null | undefined) {
  const [porRuta, setPorRuta] = useState<{ desde: AcademicTarget | null | undefined; destino: AcademicTarget } | null>(null);
  const destino = porRuta && porRuta.desde === target ? porRuta.destino : target;
  return [destino, (siguiente: AcademicTarget) => setPorRuta({ desde: target, destino: siguiente })] as const;
}
