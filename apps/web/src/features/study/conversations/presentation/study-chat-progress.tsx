import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { ChatByline, type ChatIdentity } from '../../../../../../shared-ui/FoxyChatLayout';
import { Notice } from '../../ui/estudio-nota.tsx';
import { FoxyTrabajando } from '../../../../../../shared-ui/rediseno/index.ts';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import type {
  StudyGenerationPresentation,
  StudyChatPresentation,
} from '../../workspace/study-chat-presentation';
export function StudyChatProgress({
  identity,
  generation,
  current,
  busy,
  active,
  chat,
}: {
  identity?: ChatIdentity;
  generation: StudyGenerationPresentation;
  current?: { id: string };
  busy: boolean;
  active: boolean;
  chat: StudyChatPresentation;
}) {
  const { pending, partial, operation, cancelling, canStop, stop } = chat;
  return (
    <>
      {' '}
      {generation.local &&
        (!generation.local.conversationId ||
          !current ||
          generation.local.conversationId === current.id) && (
          <>
            <article className="fmr-estudio-m-userMessage">
              <ChatByline user identity={identity} />
              <div className="fmr-estudio-m-prose">{generation.local.data.message}</div>
            </article>
            {generation.local.phase === 'SENDING' || generation.local.phase === 'SYNCING' ? (
              <div className="fmr-estudio-generation" role="status">
                <img src="/brujula/foxy-logotipo-redondo.webp" alt="Foxy" />
                <div>
                  <small>Foxy está trabajando en tu idea</small>
                  <strong>
                    {generation.local.phase === 'SYNCING'
                      ? 'Abriendo tu propuesta guardada'
                      : generation.local.conversationId
                        ? 'Preparando tu propuesta'
                        : 'Abriendo tu conversación'}
                  </strong>
                  <span className="fmr-estudio-generation-track" aria-hidden="true" />
                </div>
                {generation.local.phase === 'SENDING' && generation.local.conversationId && (
                  <button
                    disabled={!!generation.cancelling}
                    onClick={() => void generation.stop(generation.local!.requestId)}
                  >
                    {generation.cancelling ? 'Deteniendo…' : 'Detener'}
                  </button>
                )}
              </div>
            ) : (
              <section className="fmr-estudio-generation-notice" role="status">
                <p>
                  {generation.local.phase === 'UNCERTAIN'
                    ? 'No pudimos confirmar el estado de la solicitud. Tu indicación se conserva en esta pantalla.'
                    : generation.local.phase === 'CANCELLED'
                      ? 'La preparación se detuvo. Tu indicación se conserva.'
                      : generation.local.error}
                </p>
                <button
                  disabled={busy || generation.submitting || !active}
                  onClick={() => void generation.retryLocal()}
                >
                  <FoxmindIcon name="refresh" />
                  Reintentar
                </button>
              </section>
            )}
          </>
        )}
      {generation.error && <Notice error>{generation.error}</Notice>}
      {pending && (
        <>
          <article className="fmr-estudio-m-userMessage">
            <ChatByline user identity={identity} />
            <div className="fmr-estudio-m-prose">{pending}</div>
          </article>
          {partial ? (
            <article className="fmr-estudio-m-foxyMessage study-partial-answer" aria-live="polite" aria-busy="true">
              <ChatByline />
              <div className="fmr-estudio-m-prose"><FoxyMarkdown markdown={partial} /></div>
            </article>
          ) : (
            <FoxyTrabajando
              compacta
              demora
              titulo={operation === 'CHAT' ? 'Foxy está pensando' : 'Abriendo tu conversación'}
              detalle={operation === 'CHAT' ? 'La respuesta aparece acá a medida que se escribe.' : undefined}
            />
          )}
          <button
            className="fmr-estudio-m-stop"
            type="button"
            disabled={cancelling || !canStop}
            onClick={() => void stop()}
          >
            Detener
          </button>
        </>
      )}
    </>
  );
}
