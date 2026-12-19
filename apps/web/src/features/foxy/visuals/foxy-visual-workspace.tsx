import { creationPresentation, materialsInConversation } from '../../../../../shared-ui/creation-presentation';
import { useState, type ReactNode } from 'react';
import type { FoxyAspectRatio, FoxyVisualKind } from '../../../../../../src/core/domain/foxy/visual.ts';
import type { FoxyVisualJob } from '../api/foxy-client';
import { diagramBriefOf, diagramRequestHints, diagramRequestLabels, diagramRequestLine, diagramRequestOf,
  type FoxyDiagramRequest } from '../../../../../../src/core/domain/foxy/diagram-catalog.ts';
import styles from '../workspace/foxy-workspace.module.css';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import type { ChatIdentity } from '../../../../../shared-ui/FoxyChatLayout';
import { aiBudgetMessage } from '../../../../../../src/core/contracts/ai-budget-copy.ts';
import { isAiBudgetRejectionCode, type AiBudgetRejectionCode } from '../../../../../../src/core/contracts/ai-quota.ts';
import { EsperaChat, MensajeFoxy, MensajePropio, TarjetaResultado, TildeOpcion, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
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
        <fieldset className="fmr-tarjetas fmr-foxy-vis-tarjetas">
          <legend>¿Cómo querés mostrarlo?</legend>
          <div>
            {(['DIAGRAM', 'IMAGE'] as const).map(kind => (
              <label key={kind} className="fmr-opcion">
                <input
                  type="radio"
                  name="foxy-visual-kind"
                  value={kind}
                  aria-label={kind === 'DIAGRAM' ? 'Esquema' : 'Imagen de ejemplo'}
                  checked={props.kind === kind}
                  disabled={props.busy || !props.capabilities[kind]}
                  onChange={() => { props.actions.setKind(kind); if (kind === 'IMAGE' && diagramType !== 'AUTO') props.actions.setPrompt(brief); }}
                />
                <span className="fmr-opcion-ic" aria-hidden="true"><FoxmindIcon name={kind === 'DIAGRAM' ? 'layers' : 'spark'} /></span>
                <span><strong>{kind === 'DIAGRAM' ? 'Esquema' : 'Imagen de ejemplo'}</strong>
                  <small>{kind === 'DIAGRAM' ? 'Para explorar, practicar y presentar.' : 'Una ilustración que acompaña la explicación.'}</small></span>
                <TildeOpcion />
              </label>
            ))}
          </div>
        </fieldset>
        {props.kind === 'DIAGRAM' && (
          <fieldset className="fmr-tarjetas fmr-foxy-vis-tipos" disabled={props.busy}>
            <legend>Tipo de esquema</legend>
            <div>
              {(Object.keys(diagramRequestLabels) as FoxyDiagramRequest[]).map(type => (
                <label key={type} className="fmr-opcion">
                  <input type="radio" name="foxy-diagram-type" value={type} aria-label={diagramRequestLabels[type]} checked={diagramType === type}
                    onChange={() => props.actions.setPrompt(diagramRequestLine(type, brief))} />
                  <span><strong>{diagramRequestLabels[type]}</strong><small>{diagramRequestHints[type]}</small></span>
                  <TildeOpcion />
                </label>
              ))}
            </div>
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

function terminalVisualMessage(job: FoxyVisualJob) {
  if (job.state === 'CANCELLED') return 'Detuviste la propuesta. Podés preparar otra cuando quieras.';
  return aiBudgetMessage(job.errorCode)
    ?? 'No pudimos completar esta propuesta. Podés volver a prepararla desde Herramientas.';
}
/** Las etapas que el servidor confirma para una propuesta visual (FX-5): recibido, en cola y preparando. */
const etapasVisual = ['Pedido recibido', 'En cola', 'Preparando la propuesta'] as const;

/** El pedido en una línea, como la maqueta: la herramienta (y el tipo de esquema elegido) y la descripción. */
function PedidoVisual({ prompt, kind }: { prompt: string; kind?: FoxyVisualJob['kind'] }) {
  const tipo = diagramRequestOf(prompt), herramienta = creationPresentation(kind ?? 'DIAGRAM');
  const nombre = tipo === 'AUTO' ? herramienta.label : `${herramienta.label} · ${diagramRequestLabels[tipo]}`;
  return <MensajePropio herramienta={{ nombre, icono: herramienta.icon }} texto={diagramBriefOf(prompt)} />;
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
}: FoxyVisualTranscript & { identity?: ChatIdentity }) {
  return (
    <div className="fmr-foxy-vis-hilo">
      {pending && <>
        <PedidoVisual prompt={pending.prompt} />
        {!error && <EsperaChat titulo="Preparando tu solicitud visual" etapas={etapasVisual} actual={0} />}
      </>}
      {jobs.map(job => {
        const tarjeta = creationPresentation(job.kind);
        return <div key={job.id} className="fmr-foxy-vis-turno">
          {job.prompt && <PedidoVisual prompt={job.prompt} kind={job.kind} />}
          {job.state === 'QUEUED' || job.state === 'RUNNING' ? (
            <EsperaChat
              titulo={job.state === 'QUEUED' ? 'Tu solicitud está en cola' : job.kind === 'IMAGE' ? 'Diseñando una imagen para explicarla' : 'Diseñando tu esquema'}
              etapas={etapasVisual} actual={job.state === 'QUEUED' ? 1 : 2}
              onDetener={busy ? undefined : () => onStop(job.id)} />
          ) : <MensajeFoxy>
            {job.state === 'READY' ? (
              <TarjetaResultado icono={tarjeta.icon} tipo={tarjeta.label} titulo={titles?.[job.id] ?? tarjeta.label}
                pie={<button className={`${claseBoton({ variante: 'primario', tamano: 'ch' })} fmr-foxy-vis-abrir`} type="button" onClick={() => onOpen(job.id)}>
                  <FoxmindIcon name={tarjeta.icon} />{tarjeta.action}</button>}>
                <p>{job.kind === 'IMAGE' ? 'Abrila para verla en grande, descargarla o publicarla.' : 'Abrilo para explorarlo, ponerte a prueba, presentarlo o bajarlo como imagen o PDF.'}</p>
              </TarjetaResultado>
            ) : <p className="fmr-chat-aviso" role="status">{terminalVisualMessage(job)}</p>}
          </MensajeFoxy>}
        </div>;
      })}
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
