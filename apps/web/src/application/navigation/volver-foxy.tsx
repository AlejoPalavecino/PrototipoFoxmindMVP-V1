import { createContext, useContext } from 'react';

/** La dirección de Foxy (`/foxy-ai` o `/foxy-ai/<conversación>`) desde la que se abrió la actividad; `null` si no vino de Foxy. */
export const VolverFoxyContext = createContext<string | null>(null);

export const useVolverFoxy = (): string | null => useContext(VolverFoxyContext);
