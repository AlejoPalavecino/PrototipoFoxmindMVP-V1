import { createContext, useContext } from 'react';
import type { EstadoSaldo } from '../../../../shared-ui/rediseno/index.ts';

/** El saldo que ya escucha el menú, para que el chat lo muestre sin abrir otra conexión, y la forma de abrir su detalle. */
export type SaldoCompartido = { estado: EstadoSaldo; ver: () => void };
export const ContextoSaldo = createContext<SaldoCompartido | null>(null);
export const useSaldoCompartido = () => useContext(ContextoSaldo);
