import { Fragment, type ReactNode } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { AccionesRespuesta, Boton, EsperaChat, EstadoCarga, MensajeFoxy, MensajePropio, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxyMarkdown } from '../../../../../shared-ui/markdown';
import type { FoxyCitation, FoxyTurn } from '../api/foxy-client.ts';
import type { ToolMode } from '../tools/foxy-tool-options.ts';
import type { FoxyChatState, FoxyChatActions } from './foxy-chat-view-types.ts';
import { formatFoxyModelMarkdown } from './foxy-markdown-format';
import { FoxyVisualTimeline, type FoxyVisualTranscript } from '../visuals/foxy-visual-timeline';
import { foxyRequestDisplay } from './foxy-request-display.ts';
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

/** Lo que escribió la persona. El de una herramienta muestra su nombre y lo pedido en una línea. */
function Pedido({ texto }: { texto: string }) {
  const shown = foxyRequestDisplay(texto);
  return <MensajePropio texto={shown.text} herramienta={shown.label ? { nombre: shown.label } : undefined} />;
}

/** Espera de un turno: la respuesta que ya llega se muestra mientras se escribe; una creación muestra sus etapas reales. */
export function FoxyEspera({ titulo, generando = false, enCola = false, enviando = false, since, parcial, onDetener }: {
  titulo: string; generando?: boolean; enCola?: boolean; enviando?: boolean; since?: string; parcial?: string; onDetener?: () => void;
}) {
  if (parcial) return <MensajeFoxy>
    <p className="fmr-solo-lector" role="status" aria-live="polite">Foxy está escribiendo…</p>
    <p className="fmr-chat-parcial">{parcial}</p>
    {onDetener && <div className="fmr-acc"><Boton tamano="ch" variante="plano" onClick={onDetener}>Detener</Boton></div>}
  </MensajeFoxy>;
  return <EsperaChat titulo={titulo} etapas={generando ? etapasPropuesta : []} actual={enviando ? 0 : enCola ? 1 : 2} desde={desde(since)} onDetener={onDetener} />;
}

/** Respuesta de Foxy: una creación lista se ve en su tarjeta dentro del hilo (9f.1); el resto es texto. */
function RespuestaFoxy({ turn, conversationId, catalogItems, onOpenResource, onActivityHandoff, onOtraVersion, otraDeshabilitada, fuentes, onCargarFuentes,
  onPlanAgenda, onNavigate, puedeActividad }: {
  turn: FoxyTurn; answer: NonNullable<FoxyTurn['answer']>; conversationId: string;
  catalogItems?: ReadonlyArray<{ turnId: string | null; title: string; destinations?: readonly { classroomName: string }[] }>;
  onOpenResource?: (conversationId: string, turnId: string) => void;
  onActivityHandoff?: (conversationId: string, turnId: string, mode: 'ACTIVITY' | 'RUBRIC' | 'LIBRARY') => void;
  onOtraVersion?: (turn: FoxyTurn) => void; otraDeshabilitada?: boolean;
  fuentes?: readonly FoxyCitation[]; onCargarFuentes?: () => void;
  onPlanAgenda?: SumarPlanAgenda; onNavigate?: (href: string) => void; puedeActividad?: boolean;
}) {
  const answer = turn.answer!;
  const creacion = turn.state === 'READY' && turn.purpose !== 'CHAT' && !!onOpenResource && !answer.missingInformation?.length && !!answer.markdown.trim();
  const item = catalogItems?.find(entry => entry.turnId === turn.id);
  return <MensajeFoxy>
    {creacion
      ? <ResultadoFoxy turn={turn} answer={answer} titulo={item?.title ?? answer.title} fuentes={fuentes} onCargarFuentes={onCargarFuentes}
        destinos={[...new Set((item?.destinations ?? []).map(destino => destino.classroomName))]}
        onAbrir={() => onOpenResource!(conversationId, turn.id)}
        onHandoff={onActivityHandoff && (mode => onActivityHandoff(conversationId, turn.id, mode))}
        onOtra={onOtraVersion && (() => onOtraVersion(turn))} otraDeshabilitada={otraDeshabilitada} onAgenda={onPlanAgenda} onIr={onNavigate} puedeActividad={puedeActividad} />
      : <>
        {turn.purpose !== 'CHAT' && <h4>{answer.title}</h4>}
        <FoxyMarkdown markdown={formatFoxyModelMarkdown(answer.markdown)} />
      </>}
    {answer.warnings?.map((warning, index) => <Nota key={index} tono="aviso">{avisosFuentes[warning] ?? warning}</Nota>)}
    {!!answer.missingInformation?.length && <Nota tono="info" como="div" titulo="Para seguir me falta">{answer.missingInformation.map((missing, index) => <p key={index}>{missing}</p>)}</Nota>}
    {turn.state === 'READY' && turn.purpose === 'CHAT' && !!answer.markdown.trim() && <AccionesRespuesta texto={answer.markdown.trim()}
      onOtra={onOtraVersion && (() => onOtraVersion(turn))} otraDeshabilitada={otraDeshabilitada}>
      {onActivityHandoff && puedeActividad && !answer.missingInformation?.length && <>
        <Boton tamano="ch" onClick={() => onActivityHandoff(conversationId, turn.id, 'ACTIVITY')}><FoxmindIcon name="edit" />Convertir en actividad</Boton>
        <Boton tamano="ch" onClick={() => onActivityHandoff(conversationId, turn.id, 'LIBRARY')}><FoxmindIcon name="book" />Guardar en la biblioteca</Boton>
      </>}
    </AccionesRespuesta>}
  </MensajeFoxy>;
}

/**
 * Hilo de Foxy con las piezas del chat común (corte 9, parte 9a): mensajes propios, respuestas y la espera con etapas reales.
 * Devuelve un fragmento: la cáscara (`ChatCascara`) ya es el contenedor con desplazamiento.
 */
export function renderFoxyTranscript({ state, pendingVisible, visualTimeline, welcome, catalogItems, onOpenResource, onActivityHandoff, puedeActividad, onOtraVersion, onPlanAgenda, onNavigate,
  controller,
  attachmentCount, pendingText, setText, onSources, enabled, mode, unread, onJump }: {
  state: FoxyChatState; pendingVisible: boolean; visualTimeline?: FoxyVisualTranscript;
  /** La bienvenida de un chat vacío, la misma que la de uno nuevo. */
  welcome?: ReactNode;
  catalogItems?: ReadonlyArray<{ turnId: string | null; title: string; destinations?: readonly { classroomName: string }[] }>;
  onOpenResource?: (conversationId: string, turnId: string) => void;
  onActivityHandoff?: (conversationId: string, turnId: string, mode: 'ACTIVITY' | 'RUBRIC' | 'LIBRARY') => void;
  /** Quien enseña tiene un aula activa: se ofrece «Convertir en actividad» en el plan de clase. */
  puedeActividad?: boolean;
  /** «Otra versión» (FX-9): repite el pedido del turno, con sus temas y fuentes; consume saldo. */
  onOtraVersion?: (turn: FoxyTurn) => void;
  /** «Sumar a la agenda» del plan de clase (FX-8) y la navegación a Agenda. */
  onPlanAgenda?: SumarPlanAgenda; onNavigate?: (href: string) => void;
  controller: FoxyChatActions; attachmentCount: number; pendingText?: string;
  setText: (text: string) => void; onSources: (turn: FoxyTurn) => void; enabled: boolean; mode: ToolMode | null;
  /** Llegaron mensajes mientras se leía más arriba (`useChatFollow`). */
  unread?: boolean; onJump?: () => void;
}) {
  const canStop = !state.busy, detener = () => void controller.cancel?.();
  const unreadActive = state.activeTurn && !state.turns.some(turn => turn.id === state.activeTurn?.id) ? state.activeTurn : null;
  const retomar = (message: string) => <div className="fmr-acc"><Boton tamano="ch" variante="plano" onClick={() => setText(message)}>Retomar mensaje</Boton></div>;
  const entries: { key: string; at: string; body: ReactNode }[] = state.turns.map(turn => ({
    key: turn.id, at: turn.createdAt,
    body: <>
      <Pedido texto={turn.message} />
      {turn.answer ? <RespuestaFoxy turn={turn} answer={turn.answer} conversationId={state.current?.id ?? ''} catalogItems={catalogItems}
        onOpenResource={state.current ? onOpenResource : undefined} onActivityHandoff={onActivityHandoff} puedeActividad={puedeActividad}
        onOtraVersion={onOtraVersion} otraDeshabilitada={state.busy || !!state.pending || !!state.activeTurn}
        fuentes={state.citations?.[turn.id]} onCargarFuentes={turn.classroomSources || attachmentCount > 0
          ? () => void controller.loadCitations?.(turn.id, state.current?.id) : undefined}
        onPlanAgenda={onPlanAgenda} onNavigate={onNavigate} />
        : turn.state === 'CANCELLED' ? <MensajeFoxy><p role="status">Detuviste la respuesta.</p>{retomar(turn.message)}</MensajeFoxy>
          : turn.state === 'FAILED' || turn.state === 'STALE' ? <MensajeFoxy><Nota tono="aviso" rol="status">{failureMessage(turn)}</Nota>{retomar(turn.message)}</MensajeFoxy>
            : !state.pollError && <FoxyEspera enCola={turn.state === 'QUEUED'} generando={turn.purpose !== 'CHAT'} since={turn.createdAt}
              parcial={turn.state === 'RUNNING' && turn.purpose === 'CHAT' ? turn.partialMarkdown : undefined}
              titulo={turn.state === 'QUEUED' ? 'Tu solicitud está en cola' : turn.purpose === 'CHAT' ? 'Conectando las ideas' : 'Dándole forma a la propuesta'}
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
      {!state.pollError && <FoxyEspera titulo={unreadActive.state === 'QUEUED' ? 'Tu solicitud está en cola' : pendingVisible && !state.error ? 'Leyendo tu pregunta' : 'Conectando las ideas'}
        onDetener={canStop ? detener : undefined} />}
    </>,
  });
  const vacio = !entries.length && !state.activeTurn && !pendingVisible && !visualTimeline?.pending && !visualTimeline?.error;
  return <>
    <p className="fmr-solo-lector" role="status">{!state.activeTurn && !state.pending && state.turns.at(-1)?.state === 'READY' ? 'Respuesta de Foxy lista para leer.' : ''}</p>
    {state.nextAfterSequence !== null && <div className="fmr-acc"><Boton tamano="ch" ocupado={state.busy} onClick={() => void controller.loadMore()}>Más mensajes</Boton></div>}
    {vacio && welcome}
    {entries.map(({ key, body }) => <Fragment key={key}>{body}</Fragment>)}
    {pendingVisible && (!unreadActive || state.error) && <>
      {pendingText && <Pedido texto={pendingText} />}
      {state.error ? <MensajeFoxy><Nota tono="aviso" rol="status">Envío sin confirmar. Tu mensaje se conserva. Usá «Reintentar envío».</Nota></MensajeFoxy>
        : !state.pollError && <FoxyEspera titulo={state.pending ? 'Enviando tu mensaje' : state.activeTurn?.state === 'QUEUED' ? 'Tu solicitud está en cola' : 'Leyendo tu pregunta'}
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
