import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import type { ChatIdentity } from '../../../../../../shared-ui/chat-identity.ts';
import { Notice } from '../../ui/estudio-nota.tsx';
import { Boton, EsperaChat, MensajeFoxy, MensajePropio, Nota } from '../../../../../../shared-ui/rediseno/index.ts';
import { FoxyMarkdown } from '../../../../../../shared-ui/markdown';
import { hojaDelPedido, PedidoEstudio, tituloEspera } from './study-pedido.tsx';
import type { StudyGenerationInput } from '../../model/study-generation.ts';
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
  onRevisar,
}: {
  identity?: ChatIdentity;
  generation: StudyGenerationPresentation;
  current?: { id: string };
  busy: boolean;
  active: boolean;
  chat: StudyChatPresentation;
  temas?: ReadonlyMap<string, string>;
  onRevisar?: (pedido: StudyGenerationInput) => void;
}) {
  const { pending, partial, operation, cancelling, canStop, stop } = chat;
  const local = generation.local;
  const visible = local && (!local.conversationId || !current || local.conversationId === current.id);
  return (
    <>
      {visible && local ? <>
        <PedidoEstudio pedido={local.data} temas={temas} />
        {local.phase === 'SENDING' || local.phase === 'SYNCING' ? (
          <EsperaChat
            titulo={local.phase === 'SYNCING' ? 'Abriendo tu propuesta guardada' : local.conversationId ? tituloEspera(local.data.kind) : 'Abriendo tu conversación'}
            {...hojaDelPedido(local.data, temas)}
            onDetener={local.phase === 'SENDING' && local.conversationId ? () => void generation.stop(local.requestId) : undefined}
            deteniendo={!!generation.cancelling} />
        ) : (
          <MensajeFoxy><div className="fmr-foxy-fallo"><Nota tono="aviso" como="div" rol="status">
            <p>
              {local.phase === 'UNCERTAIN'
                ? 'No pudimos confirmar cómo quedó tu pedido. Se conserva en esta pantalla tal como lo armaste.'
                : local.phase === 'CANCELLED'
                  ? 'Detuviste la preparación. Tu pedido se conserva tal como lo armaste.'
                  : local.error}
            </p>
          </Nota>
            <div className="fmr-acc">
              <Boton tamano="ch" variante="primario" disabled={busy || generation.submitting || !active} onClick={() => void generation.retryLocal()}>
                <FoxmindIcon name="refresh" />
                Volver a intentar
              </Boton>
              {onRevisar && local.phase !== 'UNCERTAIN' && <Boton tamano="ch" disabled={busy || !active} onClick={() => onRevisar(local.data)}>Revisar el pedido</Boton>}
            </div>
          </div></MensajeFoxy>
        )}
      </> : null}
      {generation.error && <Notice error>{generation.error}</Notice>}
      {pending && <>
        <MensajePropio texto={pending} />
        {partial ? <MensajeFoxy>
          <div aria-live="polite" aria-busy="true"><FoxyMarkdown markdown={partial} /></div>
          <div className="fmr-chat-espera-pie">
            <Boton tamano="ch" variante="plano" disabled={cancelling || !canStop} onClick={() => void stop()}>Detener</Boton>
          </div>
        </MensajeFoxy> : <EsperaChat titulo={operation === 'CHAT' ? 'Foxy está pensando' : 'Abriendo tu conversación'}
          onDetener={canStop ? () => void stop() : undefined} deteniendo={cancelling} />}
      </>}
    </>
  );
}
