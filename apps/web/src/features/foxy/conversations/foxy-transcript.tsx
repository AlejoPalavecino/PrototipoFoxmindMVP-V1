import { Fragment, type ReactNode } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { AccionesRespuesta, AnuncioRespuesta, Boton, EsperaChat, EstadoCarga, MensajeFoxy, MensajePropio, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxyLinea, FoxyMarkdown } from '../../../../../shared-ui/markdown';
import { readableText } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { FoxyCitation, FoxyTurn } from '../api/foxy-client.ts';
import type { ToolMode } from '../tools/foxy-tool-options.ts';
import type { FoxyChatState, FoxyChatActions } from './foxy-chat-view-types.ts';
import { formatFoxyModelMarkdown } from './foxy-markdown-format';
import { FoxyVisualTimeline, type FoxyVisualTranscript } from '../visuals/foxy-visual-timeline';
import { foxyPedido, foxyRequestDisplay } from './foxy-request-display.ts';
import { HojaPrevia } from '../tools/foxy-previa.tsx';
import { foxyVentanas, valoresIniciales } from '../tools/foxy-ventanas.ts';
import { ResultadoFoxy, type SumarPlanAgenda } from './foxy-resultado.tsx';
import { aiBudgetMessage } from '../../../../../../src/core/contracts/ai-budget-copy.ts';

function failureMessage(turn: FoxyTurn) {
  if (turn.state === 'STALE') return 'El contexto de esta consulta cambió. Revisá los temas y las fuentes antes de enviarla de nuevo.';
  const budget = aiBudgetMessage(turn.errorCode);
  if (budget) return budget;
  if (turn.errorCode === 'AI_INPUT_LIMIT') return 'El contexto supera el límite. Elegí menos temas o fuentes y volvé a enviar.';
  if (turn.errorCode === 'AI_RATE_LIMITED') return 'El proveedor de IA está recibiendo muchas solicitudes. Volvé a intentar en unos minutos.';
  return 'No se pudo completar esta respuesta. Podés revisar tu mensaje y hacer una nueva solicitud.';
}

/** Etapas que el estado del servidor prueba (FX-5): recibido, en cola, preparando. Sin porcentajes. */
export const etapasPropuesta = ['Pedido recibido', 'En cola', 'Preparando la propuesta'] as const;
/** Avisos que el servidor manda como código; el resto ya viene en palabras. */
const avisosFuentes: Record<string, string> = { DOCX_IMAGES_OMITTED: 'Word: se lee el texto; las imágenes no se interpretan.' };
const desde = (iso?: string) => { const at = iso ? Date.parse(iso) : NaN; return Number.isFinite(at) && at <= Date.now() && Date.now() - at < 3600000 ? at : undefined; };

/** Lo que escribió la persona. El de una herramienta entra en un renglón: cuál es, sobre qué y lo elegido; la nota va abajo. */
export function Pedido({ texto }: { texto: string }) {
  const pedido = foxyPedido(texto), shown = foxyRequestDisplay(texto);
  if (!pedido?.titulo) return <MensajePropio texto={shown.text} herramienta={shown.label ? { nombre: shown.label } : undefined} />;
  return <div className="fmr-chat-msg fmr-chat-yo fmr-foxy-yo"><div className="fmr-chat-burbuja">
    <b><FoxmindIcon name={foxyVentanas[pedido.id].icono} />{foxyVentanas[pedido.id].corto}</b><span><strong>{pedido.titulo}</strong> {pedido.resumen}</span>
    {pedido.nota && <p>{pedido.nota}</p>}
  </div></div>;
}

/** La hoja que se está armando, mientras Foxy trabaja: la misma forma que se vio en la ventana. */
function hojaDe(texto?: string) {
  const pedido = texto ? foxyPedido(texto) : null;
  return pedido && { tono: foxyVentanas[pedido.id].tono, lado: <div className="fmr-foxy-hojita" aria-hidden="true">
    <HojaPrevia id={pedido.id} valores={valoresIniciales(pedido.id, texto!, [], false)} titulo={pedido.titulo} /></div> };
}

/** Espera de un turno: la respuesta que ya llega se muestra mientras se escribe; una creación muestra sus etapas reales. */
export function FoxyEspera({ titulo, generando = false, enCola = false, enviando = false, since, parcial, pedido, onDetener }: {
  /** El pedido en curso: el de una herramienta muestra la hoja que se está armando. */ pedido?: string;
  titulo: string; generando?: boolean; enCola?: boolean; enviando?: boolean; since?: string; parcial?: string; onDetener?: () => void;
}) {
  if (parcial) return <MensajeFoxy>
    <div className="fmr-chat-parcial"><FoxyMarkdown markdown={formatFoxyModelMarkdown(parcial)} parcial /></div>
    {onDetener && <div className="fmr-acc"><Boton tamano="ch" variante="plano" onClick={onDetener}>Detener</Boton></div>}
  </MensajeFoxy>;
  return <EsperaChat titulo={titulo} etapas={generando ? etapasPropuesta : []} actual={enviando ? 0 : enCola ? 1 : 2} desde={desde(since)} onDetener={onDetener} {...hojaDe(pedido)} />;
}

/** Respuesta de Foxy: una creación lista se ve en su tarjeta dentro del hilo (9f.1); el resto es texto. */
function RespuestaFoxy({ turn, conversationId, catalogItems, onOpenResource, onLlevar, onOtraVersion, onAjuste, onCambiar, otraDeshabilitada, fuentes, onCargarFuentes,
  onPlanAgenda, onNavigate, puedeActividad }: {
  turn: FoxyTurn; answer: NonNullable<FoxyTurn['answer']>; conversationId: string;
  catalogItems?: ReadonlyArray<{ turnId: string | null; title: string; destinations?: readonly { classroomName: string }[] }>;
  onOpenResource?: (conversationId: string, turnId: string) => void;
  onLlevar?: (conversationId: string, turnId: string, destino: 'act' | 'mat') => void;
  onOtraVersion?: (turn: FoxyTurn) => void; onAjuste?: (turn: FoxyTurn, pedido: string) => void; onCambiar?: (turn: FoxyTurn) => void; otraDeshabilitada?: boolean;
  fuentes?: readonly FoxyCitation[]; onCargarFuentes?: () => void;
  onPlanAgenda?: SumarPlanAgenda; onNavigate?: (href: string) => void; puedeActividad?: boolean;
}) {
  const answer = turn.answer!;
  const creacion = turn.state === 'READY' && turn.purpose !== 'CHAT' && !!onOpenResource && !answer.missingInformation?.length && !!answer.markdown.trim();
  const item = catalogItems?.find(entry => entry.turnId === turn.id), faltan = answer.missingInformation ?? [];
  // Cuando no alcanza la información, el servidor repite el mismo texto como respuesta: se muestra una sola vez.
  const repetido = !!faltan.length && !faltan.join(' ').localeCompare(answer.markdown.trim().replace(/\s*\n+\s*/gu, ' '));
  return <MensajeFoxy>
    {creacion
      ? <ResultadoFoxy turn={turn} answer={answer} titulo={item?.title ?? answer.title} fuentes={fuentes} onCargarFuentes={onCargarFuentes}
        destinos={[...new Set((item?.destinations ?? []).map(destino => destino.classroomName))]}
        onAbrir={() => onOpenResource!(conversationId, turn.id)}
        onLlevar={onLlevar && puedeActividad ? () => onLlevar(conversationId, turn.id, 'act') : undefined}
        onOtra={onOtraVersion && (() => onOtraVersion(turn))} onAjuste={onAjuste && (pedido => onAjuste(turn, pedido))} onCambiar={onCambiar && foxyPedido(turn.message) ? () => onCambiar(turn)
          : undefined}
        otraDeshabilitada={otraDeshabilitada} onAgenda={onPlanAgenda} onIr={onNavigate} />
      : <>
        {turn.purpose !== 'CHAT' && <h4><FoxyLinea texto={answer.title} /></h4>}
        {!repetido && <FoxyMarkdown markdown={formatFoxyModelMarkdown(answer.markdown)} />}
      </>}
    {answer.warnings?.map((warning, index) => <Nota key={index} tono="aviso">{avisosFuentes[warning] ?? <FoxyLinea texto={warning} />}</Nota>)}
    {!!faltan.length && <Nota tono="info" como="div" titulo="Con estas fuentes no me alcanza">
      {faltan.map((missing, index) => <p key={index} data-leer=""><FoxyLinea texto={missing} /></p>)}
      {onCambiar && foxyPedido(turn.message) && <Boton tamano="ch" disabled={otraDeshabilitada} onClick={() => onCambiar(turn)}>
        <FoxmindIcon name="book" />Cambiar las fuentes o el pedido</Boton>}
    </Nota>}
    {turn.state === 'READY' && turn.purpose === 'CHAT' && !!answer.markdown.trim() && <AccionesRespuesta texto={readableText(formatFoxyModelMarkdown(answer.markdown))}
      onOtra={onOtraVersion && (() => onOtraVersion(turn))} otraDeshabilitada={otraDeshabilitada}>
      {onLlevar && puedeActividad && !answer.missingInformation?.length && <Boton tamano="ch" onClick={() => onLlevar(conversationId, turn.id, 'act')}>
        <FoxmindIcon name="school" />Llevar al aula</Boton>}
    </AccionesRespuesta>}
  </MensajeFoxy>;
}

/**
 * Hilo de Foxy con las piezas del chat común (corte 9, parte 9a): mensajes propios, respuestas y la espera con etapas reales.
 * Devuelve un fragmento: la cáscara (`ChatCascara`) ya es el contenedor con desplazamiento.
 */
export function renderFoxyTranscript({ state, pendingVisible, visualTimeline, welcome, catalogItems, onOpenResource, onLlevar, puedeActividad, onOtraVersion, onAjuste, onCambiar,
  onPlanAgenda, onNavigate,
  controller,
  attachmentCount, pendingText, setText, onSources, enabled, mode, unread, onJump }: {
  state: FoxyChatState; pendingVisible: boolean; visualTimeline?: FoxyVisualTranscript;
  /** La bienvenida de un chat vacío, la misma que la de uno nuevo. */
  welcome?: ReactNode;
  catalogItems?: ReadonlyArray<{ turnId: string | null; title: string; destinations?: readonly { classroomName: string }[] }>;
  onOpenResource?: (conversationId: string, turnId: string) => void;
  onLlevar?: (conversationId: string, turnId: string, destino: 'act' | 'mat') => void;
  /** Quien enseña tiene un aula activa: se ofrece «Llevar al aula». */
  puedeActividad?: boolean;
  /** «Otra versión» (FX-9): repite el pedido del turno, con sus temas y fuentes; consume saldo. */
  onOtraVersion?: (turn: FoxyTurn) => void;
  /** Un ajuste corto: el mismo pedido con otro valor; consume saldo. */
  onAjuste?: (turn: FoxyTurn, pedido: string) => void;
  /** Abre la ventana de la herramienta con el pedido de ese turno. */
  onCambiar?: (turn: FoxyTurn) => void;
  /** «Sumar a la agenda» del plan de clase (FX-8) y la navegación a Agenda. */
  onPlanAgenda?: SumarPlanAgenda; onNavigate?: (href: string) => void;
  controller: FoxyChatActions; attachmentCount: number; pendingText?: string;
  setText: (text: string) => void; onSources: (turn: FoxyTurn) => void; enabled: boolean; mode: ToolMode | null;
  /** Llegaron mensajes mientras se leía más arriba (`useChatFollow`). */
  unread?: boolean; onJump?: () => void;
}) {
  const canStop = !state.busy, detener = () => void controller.cancel?.();
  const unreadActive = state.activeTurn && !state.turns.some(turn => turn.id === state.activeTurn?.id) ? state.activeTurn : null;
  // El pedido de una herramienta se retoma en su ventana, con lo elegido; un mensaje escrito vuelve al redactor.
  const retomar = (turn: FoxyTurn) => <div className="fmr-acc">{onCambiar && foxyPedido(turn.message)
    ? <Boton tamano="ch" variante="primario" onClick={() => onCambiar(turn)}>Revisar el pedido</Boton>
    : <Boton tamano="ch" variante="plano" onClick={() => setText(turn.message)}>Retomar mensaje</Boton>}</div>;
  const entries: { key: string; at: string; body: ReactNode }[] = state.turns.map(turn => ({
    key: turn.id, at: turn.createdAt,
    body: <>
      <Pedido texto={turn.message} />
      {turn.answer ? <RespuestaFoxy turn={turn} answer={turn.answer} conversationId={state.current?.id ?? ''} catalogItems={catalogItems}
        onOpenResource={state.current ? onOpenResource : undefined} onLlevar={onLlevar} puedeActividad={puedeActividad}
        onOtraVersion={onOtraVersion} onAjuste={onAjuste} onCambiar={onCambiar} otraDeshabilitada={state.busy || !!state.pending || !!state.activeTurn}
        fuentes={state.citations?.[turn.id]} onCargarFuentes={turn.classroomSources || attachmentCount > 0
          ? () => void controller.loadCitations?.(turn.id, state.current?.id) : undefined}
        onPlanAgenda={onPlanAgenda} onNavigate={onNavigate} />
        : turn.state === 'CANCELLED' ? <MensajeFoxy><p role="status">Detuviste la respuesta.</p>{retomar(turn)}</MensajeFoxy>
          : turn.state === 'FAILED' || turn.state === 'STALE' ? <MensajeFoxy><div className="fmr-foxy-fallo"><Nota tono="aviso" rol="status">{failureMessage(turn)}</Nota>{retomar(turn)}</div>
            </MensajeFoxy>
            : !state.pollError && <FoxyEspera enCola={turn.state === 'QUEUED'} generando={turn.purpose !== 'CHAT'} since={turn.createdAt}
              parcial={turn.state === 'RUNNING' && turn.purpose === 'CHAT' ? turn.partialMarkdown : undefined}
              pedido={turn.message} titulo={turn.state === 'QUEUED' ? 'Tu solicitud está en cola' : turn.purpose === 'CHAT' ? 'Conectando las ideas' : 'Dándole forma a la propuesta'}
              onDetener={canStop ? detener : undefined} />}
      {turn.state === 'READY' && (turn.classroomSources || attachmentCount > 0 || !!state.citations?.[turn.id]?.length) &&
        <div className="fmr-acc fmr-foxy-fuentes"><Boton tamano="ch" variante="plano" aria-haspopup="dialog" onClick={() => onSources(turn)}>
          <FoxmindIcon name="book" />{turn.classroomSources ? `Plan de estudio · ${turn.classroomSources.used.length} fuentes` : 'Materiales de esta respuesta'}
        </Boton></div>}
    </>,
  }));
  if (visualTimeline) {
    for (const job of visualTimeline.jobs) {
      entries.push({ key: 'visual:' + job.id, at: job.createdAt,
        body: <FoxyVisualTimeline {...visualTimeline} jobs={[job]} pending={null} error={null} /> });
    }
  }
  entries.sort((a, b) => (a.at ?? '').localeCompare(b.at ?? ''));
  // El recibo ya identifica el turno: la espera sigue montada cuando llega la primera lectura completa.
  if (unreadActive) entries.push({ key: unreadActive.id, at: '',
    body: <>
      {pendingVisible && !state.error && pendingText && <Pedido texto={pendingText} />}
      {!state.pollError && <FoxyEspera pedido={pendingText} titulo={unreadActive.state === 'QUEUED' ? 'Tu solicitud está en cola'
        : pendingVisible && !state.error ? 'Leyendo tu pregunta' : 'Conectando las ideas'}
        onDetener={canStop ? detener : undefined} />}
    </>,
  });
  const vacio = !entries.length && !state.activeTurn && !pendingVisible && !visualTimeline?.pending && !visualTimeline?.error;
  return <>
    <AnuncioRespuesta conversacion={state.current?.id} trabajando={!!state.activeTurn || !!state.pending}
      escribiendo={state.turns.some(turn => turn.state === 'RUNNING' && turn.purpose === 'CHAT' && !!turn.partialMarkdown)}
      lista={state.turns.at(-1)?.state === 'READY'} />
    {state.nextAfterSequence !== null && <div className="fmr-acc"><Boton tamano="ch" ocupado={state.busy} onClick={() => void controller.loadMore()}>Más mensajes</Boton></div>}
    {vacio && welcome}
    {entries.map(({ key, body }) => <Fragment key={key}>{body}</Fragment>)}
    {pendingVisible && (!unreadActive || state.error) && <>
      {pendingText && <Pedido texto={pendingText} />}
      {state.error ? <MensajeFoxy><Nota tono="aviso" rol="status">Envío sin confirmar. Tu mensaje se conserva. Usá «Reintentar envío».</Nota></MensajeFoxy>
        : !state.pollError && <FoxyEspera pedido={pendingText}
          titulo={state.pending ? 'Enviando tu mensaje' : state.activeTurn?.state === 'QUEUED' ? 'Tu solicitud está en cola' : 'Leyendo tu pregunta'}
          onDetener={state.activeTurn && canStop ? detener : undefined} />}
    </>}
    {state.pollError && state.activeTurn && <MensajeFoxy>
      <Nota tono="aviso" rol="status">{state.pollError}</Nota>
      <div className="fmr-acc">
        <Boton tamano="ch" onClick={() => controller.refreshActiveTurn?.()}>Volver a consultar</Boton>
        <Boton tamano="ch" variante="plano" disabled={!canStop} onClick={detener}>Detener</Boton>
      </div>
    </MensajeFoxy>}
    {state.busy && !pendingVisible && !state.activeTurn && <EstadoCarga texto="Cargando conversación" />}
    {visualTimeline && (visualTimeline.pending || visualTimeline.error) && <FoxyVisualTimeline {...visualTimeline} jobs={[]} />}
    {unread && onJump && <div className="fmr-foxy-nuevos"><Boton tamano="ch" variante="primario" onClick={onJump}>Ver mensajes nuevos</Boton></div>}
    {!enabled && <Nota tono="error" rol="status">
      {mode === 'DIAGRAM' ? 'La generación de esquemas no está disponible en este momento.' : 'La generación de texto no está disponible en este momento.'}
    </Nota>}
  </>;
}
