import type { Draft } from '../../../../../src/core/contracts/classrooms.ts';

/**
 * Lo que Inicio le pide a Mis aulas al navegar: abrir el borrador que acaba de crear o el ingreso con código.
 * Las actividades de un aula no lo necesitan: la pestaña va en la dirección (`/aulas/<id>/actividades`).
 * Vive en memoria y vale una vez: recargar o volver atrás no repite la acción, y otra cuenta o otro destino no lo ven.
 */
export type PedidoColeccion = { userId: string; destino: string } & (
  | { kind: 'draft'; draft: Draft }
  | { kind: 'join' }
);

let pendiente: PedidoColeccion | undefined;

export function dejarPedido(pedido: PedidoColeccion) { pendiente = pedido; }
export function verPedido(userId: string, destino: string) {
  return pendiente?.userId === userId && pendiente.destino === destino ? pendiente : undefined;
}
/** Lo llama quien recibió el pedido, una vez que lo usó. */
export function soltarPedido(pedido: PedidoColeccion) { if (pendiente === pedido) pendiente = undefined; }
