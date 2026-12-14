import { creationPresentation, materialsInConversation } from '../../../../../shared-ui/creation-presentation';
import { useState, type ReactNode } from 'react';
import type { FoxyAspectRatio, FoxyVisualKind } from '../../../../../../src/core/domain/foxy/visual.ts';
import type { FoxyVisualJob } from '../api/foxy-client';
import { diagramBriefOf, diagramRequestHints, diagramRequestLabels, diagramRequestLine, diagramRequestOf,
  type FoxyDiagramRequest } from '../../../../../../src/core/domain/foxy/diagram-catalog.ts';
import styles from '../workspace/foxy-workspace.module.css';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { FoxyWait } from '../conversations/foxy-wait';
import { ChatByline, type ChatIdentity } from '../../../../../shared-ui/FoxyChatLayout';
import { isAiBudgetRejectionCode, type AiBudgetRejectionCode } from '../../../../../../src/core/contracts/ai-quota.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
type Props = {
  capabilities: Record<FoxyVisualKind, boolean>;
  topics?: { id: string; name: string }[];
  initialTopicIds?: string[];
  contextName?: string;
  materialCount?: number;
  kind: FoxyVisualKind;
  prompt: string;
  aspectRatio: FoxyAspectRatio;
  jobs: FoxyVisualJob[];
  selectedId: string | null;
  busy: boolean;
  error: string | null;
  pending?: unknown;
  actions: {
    setKind(value: FoxyVisualKind): void;
    setPrompt(value: string): void;
    setAspectRatio(value: FoxyAspectRatio): void;
    start(topicIds?: string[]): void;
    retry?(): void;
    refresh?(): void;
    cancel?(id: string): void;
    select?(id: string): void;
  };
  assetFileUrl(id: string, mode: 'preview' | 'download'): string;
  sharing?: ReactNode;
};
export function FoxyVisualWorkspace(props: Props) {
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [chosenTopics, setChosenTopics] = useState<string[] | null>(null);
  const topics = props.topics ?? [],
    topicIds = chosenTopics ?? props.initialTopicIds ?? topics.map(topic => topic.id);
  // F4: el tipo de esquema viaja en la primera línea del pedido; el cuadro de texto muestra sólo la descripción.
  const diagramType = props.kind === 'DIAGRAM' ? diagramRequestOf(props.prompt) : 'AUTO', brief = diagramBriefOf(props.prompt);
  const setBrief = (value: string) => props.actions.setPrompt(props.kind === 'DIAGRAM' ? diagramRequestLine(diagramType, value) : value);
  const selected = props.jobs.find(job => job.id === props.selectedId),
    valid =
      !!brief.trim() &&
      [...props.prompt].length <= 5000 &&
      !/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u.test(props.prompt);
  const preview = selected?.state === 'READY' ? props.assetFileUrl(selected.assetId, 'preview') : '';
  const safePreview =
    selected && preview === `/api/v1/foxy-ai/assets/${selected.assetId}/file?mode=preview` ? preview : '';
  const download = safePreview && selected?.state === 'READY' ? props.assetFileUrl(selected.assetId, 'download') : '';
  const safeDownload =
    selected && download === `/api/v1/foxy-ai/assets/${selected.assetId}/file?mode=download` ? download : '';
  return (
    <section
      className={`${styles.tool} ${styles.visualForm} fmr-foxy-vis-form`}
      aria-label="Generar recurso visual"
    >
      {safePreview && selected?.state === 'READY' ? (
        <section className={styles.visualPreview} aria-label="Vista previa del recurso visual">
          <h3>{selected.kind === 'IMAGE' ? 'Imagen generada' : 'Esquema generado'}</h3>
          <div className={styles.resourceActions}>
            <a className={claseBoton()} href={safePreview} target="_blank" rel="noopener noreferrer">
              Abrir en grande
            </a>
            {safeDownload && (
              <a className={claseBoton()} href={safeDownload}>
                Descargar imagen
              </a>
            )}
          </div>
          <img
            src={safePreview}
            alt={selected.kind === 'IMAGE' ? 'Vista previa de la imagen generada' : 'Vista previa del esquema generado'}
          />
          {props.sharing}
        </section>
      ) : null}
      {safePreview && (
        <button className={claseBoton()}
          type="button"
          aria-expanded={generatorOpen}
          aria-controls="foxy-visual-form"
          onClick={() => setGeneratorOpen(open => !open)}
        >
          Nuevo recurso visual
        </button>
      )}
      <form
        id="foxy-visual-form"
        className="fmr-foxy-form"
        hidden={!!safePreview && !generatorOpen}
        onSubmit={event => {
          event.preventDefault();
          if (
            (!safePreview || generatorOpen) &&
            !props.busy &&
            !props.pending &&
            props.capabilities[props.kind] &&
            valid
          )
            props.actions.start(topics.length ? topicIds : undefined);
        }}
      >
        {props.contextName && (
          <div className="fmr-foxy-vis-alcance">
            <FoxmindIcon name="book" />
            <div>
              <strong>{props.contextName}</strong>
              {props.materialCount !== undefined && <p>{materialsInConversation(props.materialCount)}</p>}
            </div>
          </div>
        )}
        <label>
          ¿Qué te gustaría preparar?
          <textarea
            autoFocus
            rows={5}
            maxLength={1500}
            placeholder="Por ejemplo: un esquema para explicar las ideas principales…"
            disabled={props.busy}
            value={brief}
            onChange={event => setBrief(event.target.value)}
          />
        </label>
        <button
          type="button"
          className={claseBoton({ variante: 'plano', tamano: 'ch' })}
          onClick={() =>
            setBrief('Prepará una explicación visual con un ejemplo cotidiano y sus ideas principales.')
          }
        >
          <FoxmindIcon name="spark" />
          Usar una idea para empezar
        </button>
        {topics.length > 0 && (
          <fieldset className="fmr-foxy-opciones">
            <legend>Temas que querés incluir</legend>
            <div>
              {topics.map(topic => (
                <label key={topic.id}>
                  <input
                    type="checkbox"
                    disabled={props.busy || !!props.pending}
                    checked={topicIds.includes(topic.id)}
                    onChange={() =>
                      setChosenTopics(
                        topicIds.includes(topic.id) ? topicIds.filter(id => id !== topic.id) : [...topicIds, topic.id],
                      )
                    }
                  />
                  {topic.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <fieldset className="fmr-foxy-opciones">
          <legend>¿Cómo querés mostrarlo?</legend>
          <div>
            {(['DIAGRAM', 'IMAGE'] as const).map(kind => (
              <label key={kind}>
                <input
                  type="radio"
                  name="foxy-visual-kind"
                  value={kind}
                  checked={props.kind === kind}
                  disabled={props.busy || !props.capabilities[kind]}
                  onChange={() => { props.actions.setKind(kind); if (kind === 'IMAGE' && diagramType !== 'AUTO') props.actions.setPrompt(brief); }}
                />
                {kind === 'DIAGRAM' ? 'Esquema' : 'Imagen de ejemplo'}
              </label>
            ))}
          </div>
        </fieldset>
        {props.kind === 'DIAGRAM' && (
          <fieldset className="fmr-foxy-opciones" disabled={props.busy}>
            <legend>Tipo de esquema</legend>
            <div>
              {(Object.keys(diagramRequestLabels) as FoxyDiagramRequest[]).map(type => (
                <label key={type}>
                  <input type="radio" name="foxy-diagram-type" value={type} checked={diagramType === type}
                    onChange={() => props.actions.setPrompt(diagramRequestLine(type, brief))} />
                  {diagramRequestLabels[type]}
                </label>
              ))}
            </div>
            <p>{diagramRequestHints[diagramType]}</p>
          </fieldset>
        )}
        {!props.capabilities[props.kind] && <p role="status">Este formato no está disponible en este momento.</p>}
      </form>
      {props.error ? (
        <div role="alert">
          <p>{props.error}</p>
          {props.pending && props.actions.retry ? (
            <button className={claseBoton()} type="button" disabled={props.busy} onClick={() => props.actions.retry?.()}>
              Reintentar solicitud
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export type FoxyVisualTranscript = {
  titles?: Record<string, string>;
  jobs: FoxyVisualJob[];
  pending?: { prompt: string } | null;
  error?: string | null;
  busy?: boolean;
  onStop: (id: string) => void;
  onRetry: () => void;
  onRefresh?: () => void;
  onOpen: (id: string) => void;
};

const budgetMessages: Record<AiBudgetRejectionCode, string> = {
  AI_MONTHLY_BUDGET_EXCEEDED:
    'El saldo mensual de IA disponible no alcanza para esta generación. Revisá tu cuota en la cabecera.',
  AI_GLOBAL_DAILY_BUDGET_EXCEEDED:
    'FoxMind alcanzó su límite diario general de IA. Volvé a intentar cuando se renueve.',
  AI_BUDGET_EXCEEDED: 'No se pudo reservar saldo de IA para este pedido. Volvé a intentar.',
};

function terminalVisualMessage(job: FoxyVisualJob) {
  if (job.state === 'CANCELLED') return 'Detuviste la propuesta. Podés preparar otra cuando quieras.';
  return isAiBudgetRejectionCode(job.errorCode)
    ? budgetMessages[job.errorCode]
    : 'No pudimos completar esta propuesta. Podés volver a prepararla desde Herramientas.';
}
export function FoxyVisualTimeline({
  titles,
  jobs,
  pending,
  error,
  busy,
  onStop,
  onRetry,
  onRefresh,
  onOpen,
  identity,
}: FoxyVisualTranscript & { identity?: ChatIdentity }) {
  const request = (prompt: string) => (
    <div className={`${styles.request} fmr-foxy-vis-pedido`}>
      <ChatByline user identity={identity} />
      <p>{prompt}</p>
    </div>
  );
  return (
    <div className="fmr-foxy-vis-hilo">
      {pending && (
        <article className={`${styles.turn} fmr-foxy-vis-turno`}>
          {request(pending.prompt)}
          {!error && <FoxyWait generating sending title="Preparando tu solicitud visual" />}
        </article>
      )}
      {jobs.map(job => (
        <article key={job.id} className={`${styles.turn} fmr-foxy-vis-turno`}>
          {job.prompt && request(job.prompt)}
          {job.state === 'QUEUED' || job.state === 'RUNNING' ? (
            <FoxyWait
              generating
              queued={job.state === 'QUEUED'}
              title={
                job.state === 'QUEUED'
                  ? 'Tu solicitud está en cola'
                  : job.kind === 'IMAGE'
                    ? 'Diseñando una imagen para explicarla'
                    : 'Diseñando tu esquema'
              }
              onStop={() => onStop(job.id)}
              disabled={busy}
            />
          ) : job.state === 'READY' ? (
            <div className="fmr-foxy-vis-listo">
              <img src="/brujula/foxy-logotipo-redondo.webp" width={36} height={36} alt="" />
              <div>
                <b>Foxy</b>
                <h3>{titles?.[job.id] ?? creationPresentation(job.kind).label}</h3>
                <button className={claseBoton({ variante: 'plano' })} type="button" onClick={() => onOpen(job.id)}>
                  <FoxmindIcon name={creationPresentation(job.kind).icon} />
                  {creationPresentation(job.kind).action}
                </button>
              </div>
            </div>
          ) : (
            <p role="status">{terminalVisualMessage(job)}</p>
          )}
        </article>
      ))}
      {error && (
        <div role="alert">
          <p>{error}</p>
          {pending ? (
            <button className={claseBoton()} type="button" disabled={busy} onClick={onRetry}>
              Reintentar solicitud
            </button>
          ) : (
            onRefresh && (
              <button className={claseBoton()} type="button" disabled={busy} onClick={onRefresh}>
                Volver a consultar
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
