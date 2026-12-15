import type { ReactNode } from 'react';
import { Nota } from '../../../../../shared-ui/rediseno/index.ts';

/**
 * Aviso dentro de la página de Mi estudio, con el diseño del rediseño. Reemplaza al `Notice` del tema anterior sin cambiar
 * lo que dice ni cómo se anuncia: un error se lee como alerta y lo demás, como estado. Mapeo: error -> tono error; el resto
 * -> tono aviso (el fondo cálido que tenía `fmr-estudio-nota`).
 */
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <Nota como="div" tono={error ? 'error' : 'aviso'}>{children}</Nota>;
}
