'use client';
import { useState, type ReactNode } from 'react';
import type { RediseñoFoxyKey } from './assets';
import { Dialogo } from './capas';
import { Boton } from './formulario';

export type PedidoConfirmacion = {
  titulo: string; mensaje: ReactNode;
  /** Texto de la acción que sigue adelante. Por defecto, «Continuar». */
  confirmar?: string;
  /** Texto de la salida que no cambia nada. Por defecto, «Seguir editando». */
  seguir?: string;
  /** Escena de Foxy del diálogo. Por defecto, Foxy pensando. */
  foxy?: RediseñoFoxyKey;
};

/**
 * Confirmación del navegador reemplazada por con `Dialogo`. `preguntar` abre el diálogo y corre `accion` sólo si se
 * confirma; Escape, la cruz, «Seguir» y el fondo no hacen nada. Quien lo usa pinta `dialogo` dentro de su árbol `.fmr`.
 * Con `esperar` la respuesta llega como promesa, para el código que no pinta nada.
 */
export function useConfirmar() {
  const [abierto, setAbierto] = useState<{ pedido: PedidoConfirmacion; resolver: (acepta: boolean) => void } | null>(null);
  const responder = (acepta: boolean) => { abierto?.resolver(acepta); setAbierto(null); };
  const esperar = (pedido: PedidoConfirmacion) => new Promise<boolean>(resolver => setAbierto({ pedido, resolver }));
  const preguntar = (pedido: PedidoConfirmacion, accion: () => void) => { void esperar(pedido).then(acepta => { if (acepta) accion(); }); };
  const dialogo = abierto ? (
    <Dialogo alerta={abierto.pedido.foxy ?? 'pensando'} titulo={abierto.pedido.titulo} cerrarAfuera={false} onClose={() => responder(false)} pie={<>
      <Boton onClick={() => responder(false)}>{abierto.pedido.seguir ?? 'Seguir editando'}</Boton>
      <Boton variante="primario" onClick={() => responder(true)}>{abierto.pedido.confirmar ?? 'Continuar'}</Boton>
    </>}>
      <p>{abierto.pedido.mensaje}</p>
    </Dialogo>
  ) : null;
  return { preguntar, esperar, dialogo };
}
