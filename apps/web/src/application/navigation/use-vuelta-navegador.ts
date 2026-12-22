import { useEffect, useState } from 'react';
import { rutaAula } from './aula-rutas.ts';

/**
 * Atrás y Adelante: Next dibuja cada navegación como una transición de React, y si el historial se mueve mientras otra
 * está pendiente, cancela las dos. El aula puede no llegar a ver la pestaña intermedia y recibir otra vez la de antes,
 * sin enterarse de la vuelta. El `popstate` del navegador sí llega siempre: con él, el aula toma la pestaña de la
 * dirección real.
 */
export function useVueltaDelNavegador() {
  const [vuelta, setVuelta] = useState<{ tab?: string; visit: number }>({ visit: 0 });
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const volver = () => setVuelta(anterior => ({ tab: rutaAula(window.location.pathname + window.location.search)?.tab, visit: anterior.visit + 1 }));
    window.addEventListener('popstate', volver);
    return () => window.removeEventListener('popstate', volver);
  }, []);
  return vuelta;
}
