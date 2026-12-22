import type { FoxyPurpose, SendFoxyMessage } from '../../../../../../src/core/domain/foxy/foxy-ai.ts';
import { siHaySaldo } from '../../../../../shared-ui/rediseno/index.ts';
import type { FoxyCreation, FoxyTurn } from '../api/foxy-client.ts';

type Turno = Pick<FoxyTurn, 'id' | 'purpose' | 'message'>;
type Selection = SendFoxyMessage['selection'];
type Options = {
  /** Con el saldo agotado se abre su detalle, que dice cuándo se renueva, y no se envía nada. */
  saldo?: Parameters<typeof siHaySaldo>[0];
  locked: boolean;
  conversationId: string | undefined;
  selection: Selection | null | undefined;
  turns: readonly Pick<FoxyTurn, 'sequence'>[];
  items: readonly FoxyCreation[] | undefined;
  controller: {
    resolveToolSelection(topicIds: string[], base?: Selection): Promise<Selection | undefined> | undefined;
    send(purpose: FoxyPurpose, text: string, selection: Selection): Promise<unknown> | unknown;
  };
  /** Los temas guardados ya no valen: se abre la ventana de la herramienta con el pedido, para elegirlos de nuevo. */
  repetir: (item: FoxyCreation) => void;
  enviado: (message: { text: string; after: number; conversationId: string } | null) => void;
};

/**
 * «Otra versión» (corte 9, parte 9f.1, FX-9): el mismo pedido, con los temas y fuentes con que se creó; consume saldo.
 * Sin catálogo usa la selección vigente del chat.
 */
export async function pedirOtraVersion(turn: Turno, options: Options) {
  let pedido: Promise<void> | undefined;
  siHaySaldo(options.saldo, () => { pedido = repetirPedido(turn, options); });
  await pedido;
}

async function repetirPedido(turn: Turno, options: Options) {
  if (options.locked || !options.conversationId) return;
  const item = options.items?.find(entry => entry.turnId === turn.id);
  const base = item?.selection ?? options.selection ?? { topicIds: [], sourceIds: [] };
  const selection = await options.controller.resolveToolSelection(base.topicIds, base);
  if (!selection) {
    if (item) options.repetir(item);
    return;
  }
  options.enviado({ text: turn.message, after: Math.max(0, ...options.turns.map(entry => entry.sequence)), conversationId: options.conversationId });
  const result = await options.controller.send(turn.purpose, turn.message, selection);
  if (result !== 'accepted' && result !== 'uncertain') options.enviado(null);
}
