import type { ReactNode } from 'react';
import { creationPresentation } from '../../../../../../shared-ui/creation-presentation';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { PapelFoxy, Rl } from '../../../../../../shared-ui/rediseno/herramientas/index.ts';
import { MensajePropio } from '../../../../../../shared-ui/rediseno/index.ts';
import type { StudyGenerationInput } from '../../model/study-generation.ts';
import { HojaEstudio } from '../../tools/study-previa.tsx';
import { fichaEstudio } from '../../tools/study-tool-catalog.ts';
import { esVentanaEstudio, partesEstudio, valoresDelPedido } from '../../tools/study-ventanas.ts';
import { textoTemas } from '../../workspace/study-carpeta';

type Pedido = Pick<StudyGenerationInput, 'kind' | 'message'> & Partial<StudyGenerationInput>;
export type NombresTemas = ReadonlyMap<string, string>;

/** Lo elegido en un pedido de herramienta, en una línea: «Tema y N más», o «Toda la carpeta». */
export const pedidoEnUnaLinea = (pedido: { topicIds?: readonly string[] }, temas: NombresTemas) =>
  textoTemas((pedido.topicIds ?? []).flatMap(id => temas.get(id) ?? []).map(title => ({ title })));

/** El pedido de una herramienta en el chat: cuál es, sobre qué y lo elegido; lo que se escribió va abajo. */
export function PedidoEstudio({ pedido, temas }: { pedido: Pedido; temas: NombresTemas }) {
  const ficha = fichaEstudio(pedido.kind);
  if (!ficha) { const { label, icon } = creationPresentation(pedido.kind); return <MensajePropio herramienta={{ nombre: label, icono: icon }} texto={pedidoEnUnaLinea(pedido, temas)} />; }
  const id = esVentanaEstudio(pedido.kind) ? pedido.kind : null, valores = id ? valoresDelPedido(id, pedido) : null;
  const elegido = id === 'IMAGE' ? partesEstudio(id, valores!, [], 0)[0]!.resumen : id ? partesEstudio(id, valores!, [], 1).at(-1)!.resumen : '';
  const titulo = id === 'IMAGE' ? temas.get(pedido.topicIds?.[0] ?? '') : pedidoEnUnaLinea(pedido, temas), nota = String(valores?.nota ?? '').trim();
  return <div className="fmr-chat-msg fmr-chat-yo fmr-foxy-yo"><div className="fmr-chat-burbuja">
    <b><FoxmindIcon name={ficha.icono} />{ficha.corto}</b><span>{titulo && <strong>{titulo}</strong>} {elegido}</span>
    {nota && <p>{nota}</p>}
  </div></div>;
}

const preparando: Readonly<Record<string, string>> = {
  EXPLANATION: 'tu explicación', NOTE: 'tu apunte', OUTLINE: 'tu esquema', IMAGE: 'tu imagen', QUIZ: 'tu práctica', EXERCISE: 'tus ejercicios', MOCK_EXAM: 'tu simulacro', REVIEW_PLAN: 'tu repaso',
};
export const tituloEspera = (kind: string) => `Foxy está preparando ${preparando[kind] ?? 'tu propuesta'}`;

/** La hoja que se está armando, mientras Foxy trabaja: la misma forma que se vio en la ventana. */
export function hojaDelPedido(pedido: Pedido, temas: NombresTemas): { tono?: string; lado?: ReactNode } {
  const ficha = fichaEstudio(pedido.kind);
  if (!ficha) return {};
  const titulo = pedidoEnUnaLinea(pedido, temas);
  return { tono: ficha.tono, lado: <div className="fmr-foxy-hojita" aria-hidden="true">
    {esVentanaEstudio(pedido.kind) ? <HojaEstudio id={pedido.kind} valores={valoresDelPedido(pedido.kind, pedido)} titulo={titulo} />
      : <PapelFoxy tipo={ficha.corto} titulo={titulo}>{[1, 2, 3, 4].map(n => <div key={n} className="fmr-foxy-pre"><b>{n}</b><span><Rl ws={[88, 54]} /></span></div>)}</PapelFoxy>}
  </div> };
}
