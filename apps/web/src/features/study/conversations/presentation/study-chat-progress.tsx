import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import type { ChatIdentity } from '../../../../../../shared-ui/FoxyChatLayout';
import { Notice } from '../../ui/estudio-nota.tsx';
import { EsperaChat, MensajeFoxy, MensajePropio } from '../../../../../../shared-ui/rediseno/index.ts';
import { creationPresentation } from '../../../../../../shared-ui/creation-presentation';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { pedidoEnUnaLinea } from './study-message-list';
import type {
  StudyGenerationPresentation,
  StudyChatPresentation,
} from '../../workspace/study-chat-presentation';

/** Lo que se está enviando o preparando: el pedido propio y la espera común del chat, o la respuesta mientras se escribe. */
export function StudyChatProgress({
  generation,
  current,
  busy,
  active,
  chat,
  temas = new Map(),
}: {
  identity?: ChatIdentity;
  generation: StudyGenerationPresentation;
  current?: { id: string };
  busy: boolean;
  active: boolean;
  chat: StudyChatPresentation;
  temas?: ReadonlyMap<string, string>;
}) {
  const { pending, partial, operation, cancelling, canStop, stop } = chat;
  const local = generation.local;
  const visible = local && (!local.conversationId || !current || local.conversationId === current.id);
  const herramienta = local && creationPresentation(local.data.kind);
  return (
    <>
      {visible && local && herramienta ? <>
        <MensajePropio herramienta={{ nombre: herramienta.label, icono: herramienta.icon }}
          texto={local.data.topicIds ? pedidoEnUnaLinea(local.data, temas) : local.data.message} />
        {local.phase === 'SENDING' || local.phase === 'SYNCING' ? (
          <EsperaChat
            titulo={local.phase === 'SYNCING' ? 'Abriendo tu propuesta guardada' : local.conversationId ? 'Foxy está preparando tu propuesta' : 'Abriendo tu conversación'}
            onDetener={local.phase === 'SENDING' && local.conversationId ? () => void generation.stop(local.requestId) : undefined}
            deteniendo={!!generation.cancelling} />
        ) : (
          <section className="fmr-estudio-generation-notice" role="status">
            <p>
              {local.phase === 'UNCERTAIN'
                ? 'No pudimos confirmar el estado de la solicitud. Tu indicación se conserva en esta pantalla.'
                : local.phase === 'CANCELLED'
                  ? 'La preparación se detuvo. Tu indicación se conserva.'
                  : local.error}
            </p>
            <button disabled={busy || generation.submitting || !active} onClick={() => void generation.retryLocal()}>
              <FoxmindIcon name="refresh" />
              Reintentar
            </button>
          </section>
        )}
      </> : null}
      {generation.error && <Notice error>{generation.error}</Notice>}
      {pending && <>
        <MensajePropio texto={pending} />
        {partial ? <MensajeFoxy>
          <div className="fmr-estudio-m-prose study-partial-answer" aria-live="polite" aria-busy="true"><FoxyMarkdown markdown={partial} /></div>
          <div className="fmr-chat-espera-pie">
            <button className="fmr-estudio-m-stop" type="button" disabled={cancelling || !canStop} onClick={() => void stop()}>Detener</button>
          </div>
        </MensajeFoxy> : <EsperaChat titulo={operation === 'CHAT' ? 'Foxy está pensando' : 'Abriendo tu conversación'}
          onDetener={canStop ? () => void stop() : undefined} deteniendo={cancelling} />}
      </>}
    </>
  );
}
