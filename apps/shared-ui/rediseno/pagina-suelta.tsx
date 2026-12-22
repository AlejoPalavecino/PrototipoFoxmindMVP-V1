import type { ReactNode } from 'react';
import { rediseñoFoxy, type RediseñoFoxyKey } from './assets';

/** Página sin menú: mientras se comprueba la sesión, cuando algo falla antes de entrar o cuando la dirección no existe. */
export function PaginaSuelta({ foxy, titulo, children, acciones, principalId }: {
  foxy: RediseñoFoxyKey; titulo: string; children?: ReactNode; acciones?: ReactNode; principalId?: string;
}) {
  const escena = rediseñoFoxy[foxy];
  return <main id={principalId} className="fmr-suelta" tabIndex={-1}>
    <img src={escena.src} width={escena.width} height={escena.height} alt="" />
    <h1>{titulo}</h1>
    {children && <p>{children}</p>}
    {acciones && <div>{acciones}</div>}
  </main>;
}

/** La espera o la falla de la sesión, igual en todas las pantallas. */
export function PaginaSesion({ error, onReintentar, ingresar, principalId }: { error?: string; onReintentar: ReactNode; ingresar: ReactNode; principalId?: string }) {
  if (!error) return <main id={principalId} className="fmr-suelta" tabIndex={-1} role="status">
    <img src={rediseñoFoxy.pensando.src} width={rediseñoFoxy.pensando.width} height={rediseñoFoxy.pensando.height} alt="" />
    <p>Comprobando tu sesión…</p>
    <div>{ingresar}</div>
  </main>;
  return <PaginaSuelta principalId={principalId} foxy="puf" titulo="No pudimos abrir FoxMind" acciones={<>{onReintentar}{ingresar}</>}><span role="alert">{error}</span></PaginaSuelta>;
}
