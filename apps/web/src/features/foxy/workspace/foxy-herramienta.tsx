import type { FoxySelection } from '../../../../../../src/core/domain/foxy/foxy-ai.ts';
import type { ChatAttachment } from '../../../../../../src/core/contracts/chat-attachments';
import { Dialogo, EstadoCarga, type SaldoVentana } from '../../../../../shared-ui/rediseno/index.ts';
import type { FoxyContextPreview } from '../context/foxy-context-picker';
import type { FoxyChatState } from '../conversations/foxy-chat-view-types';
import { materialesDe, materialesDeBorrador } from '../tools/foxy-fuentes-ventana';
import { FoxyVentana, type FuentesPedido } from '../tools/foxy-ventana';
import { foxyVentanas, type FoxyVentanaId } from '../tools/foxy-ventanas.ts';
import { temasDelPlan, useAulaBorrador } from '../tools/use-temas-borrador.ts';

const vacia: FoxySelection = { topicIds: [], sourceIds: [] }, todaElAula: FoxySelection = { ...vacia, mode: 'ALL_CLASSROOM' };

/**
 * Los temas y las fuentes del pedido. Con toda el aula y sólo algunos temas, se acotan las fuentes a esos temas; si son más de las que
 * entran en un pedido, Foxy lee el aula completa: los temas igual van escritos en el pedido.
 */
export async function seleccionPedido({ enAula, borrador, conTemas, temaIds, fuentes, repetida, resolver }: {
  enAula: boolean; borrador: boolean; conTemas: boolean; temaIds: string[]; fuentes?: FuentesPedido; repetida?: FoxySelection;
  resolver: (temaIds: string[], base?: FoxySelection) => Promise<FoxySelection | undefined>;
}): Promise<FoxySelection | undefined> {
  if (!enAula) return vacia;
  if (Array.isArray(fuentes)) return conTemas ? resolver(temaIds, { topicIds: [], sourceIds: fuentes }) : { topicIds: [], sourceIds: fuentes };
  if (borrador && !conTemas) return todaElAula;
  if (fuentes === 'AULA') return await resolver(temaIds, todaElAula) ?? todaElAula;
  return resolver(temaIds, borrador ? todaElAula : repetida);
}

/** La herramienta abierta, con lo que hay en el aula de la conversación o, si todavía no se creó, en la que se eligió. */
export function FoxyHerramienta({ id, pedidoInicial, repetida, borrador, aulaId, contexto, state, adjuntos, previewContext, saldo, cargarFuentes, onSubir, onPreparar, onClose }: {
  id: FoxyVentanaId; pedidoInicial: string; repetida?: FoxySelection;
  /** La conversación todavía no existe: el aula se lee aparte. */
  borrador: boolean; aulaId: string | null; contexto: string;
  state: Pick<FoxyChatState, 'curriculum' | 'selection' | 'sources' | 'busy' | 'error'>; adjuntos: readonly ChatAttachment[];
  previewContext?: (id: string, signal: AbortSignal) => Promise<FoxyContextPreview>; saldo?: SaldoVentana | null;
  cargarFuentes?: () => Promise<unknown> | void; onSubir: (id: string, archivo: File) => Promise<void>;
  onPreparar: (pedido: string, temaIds: string[], fuentes?: FuentesPedido) => Promise<boolean>; onClose: () => void;
}) {
  const aula = useAulaBorrador(borrador ? aulaId : null, previewContext);
  if (borrador && !aula) return <Dialogo titulo={foxyVentanas[id].nombre} onClose={onClose}><EstadoCarga texto="Consultando los temas del aula" /></Dialogo>;
  const vigente = repetida ?? state.selection, completa = borrador || !vigente || vigente.mode === 'ALL_CLASSROOM';
  const delPlan = temasDelPlan(state.curriculum?.units), pagina = state.sources?.MATERIAL;
  return <FoxyVentana id={id} saldo={saldo} pedidoInicial={pedidoInicial} contexto={contexto} temas={borrador ? aula!.temas : delPlan}
    temaIdsIniciales={completa ? undefined : vigente.topicIds.filter(tema => delPlan.some(item => item.id === tema))}
    fuentesIniciales={completa || !vigente.sourceIds.length ? undefined : vigente.sourceIds}
    fuentes={{ conAula: !!aulaId, materiales: borrador ? materialesDeBorrador(aula!.materiales) : materialesDe(pagina?.items ?? []),
      adjuntos: adjuntos.map(item => ({ id: item.id, titulo: item.name })), hayMas: !borrador && !!pagina?.next, onCargar: borrador ? undefined : cargarFuentes, onSubir }}
    ocupado={state.busy} error={state.error} onPreparar={onPreparar} onClose={onClose} />;
}
