import Link from 'next/link';
import { createContext, useContext, type ReactNode } from 'react';
import { claseBoton } from '../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../shared-ui/index.ts';

/** La dirección de Foxy (`/foxy-ai` o `/foxy-ai/<conversación>`) desde la que se abrió la actividad; `null` si no vino de Foxy. */
export const VolverFoxyContext = createContext<string | null>(null);

export const useVolverFoxy = (): string | null => useContext(VolverFoxyContext);

/** La fila de vueltas de una actividad: «Volver a Foxy» cuando vino de Foxy, y lo que se le pase (Actividades). */
export function VueltasActividad({ children }: { children: ReactNode }) {
  const foxy = useVolverFoxy();
  return <div className="fmr-act-vueltas">
    {foxy ? <Link className={claseBoton({ tamano: 'ch' })} href={foxy}><FoxmindIcon name="arrow-left" />Volver a Foxy</Link> : null}
    {children}
  </div>;
}
