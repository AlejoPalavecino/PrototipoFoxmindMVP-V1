import type { ReactNode } from 'react';

/**
 * Aviso dentro de la página de Mi estudio, con el diseño del rediseño. Reemplaza al `Notice` del tema anterior sin cambiar
 * lo que dice ni cómo se anuncia: un error se lee como alerta y lo demás, como estado.
 */
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <div className={error ? 'fmr-estudio-nota fmr-estudio-nota-error' : 'fmr-estudio-nota'} role={error ? 'alert' : 'status'}>{children}</div>;
}
