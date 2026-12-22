import { Fragment, useEffect, useEffectEvent, useState } from 'react';
import { creationPresentation } from '../../../../../shared-ui/creation-presentation';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { InteractiveDiagram } from '../../../../../shared-ui/interactive-diagram';
import { Boton, EsperaChat, EstadoCarga, MensajeFoxy, MensajePropio, Nota, TarjetaResultado, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { aiBudgetMessage } from '../../../../../../src/core/contracts/ai-budget-copy.ts';
import type { FoxyPrivateAssetInspection } from '../../../../../../src/core/domain/foxy/asset.ts';
import { diagramBriefOf, diagramRequestLabels, diagramRequestOf } from '../../../../../../src/core/domain/foxy/diagram-catalog.ts';
import type { FoxyDiagram } from '../../../../../../src/core/domain/foxy/visual.ts';
import type { FoxyVisualJob } from '../api/foxy-client';
import { readableDiagram } from './foxy-visual-reader';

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
  /** Lee la creación guardada para dibujar el esquema en su tarjeta. */
  leerCreacion?: (assetId: string, signal: AbortSignal) => Promise<FoxyPrivateAssetInspection>;
  assetFileUrl?: (id: string, mode: 'preview' | 'download') => string;
};

function terminalVisualMessage(job: FoxyVisualJob) {
  if (job.state === 'CANCELLED') return 'Detuviste la propuesta. Podés preparar otra cuando quieras.';
  return aiBudgetMessage(job.errorCode)
    ?? 'No pudimos completar esta propuesta. Podés volver a prepararla desde Herramientas.';
}
/** Las etapas que el servidor confirma para una propuesta visual (FX-5): recibido, en cola y preparando. */
const etapasVisual = ['Pedido recibido', 'En cola', 'Preparando la propuesta'] as const;

/** El pedido en una línea, como la maqueta: la herramienta (y el tipo de esquema elegido) y la descripción. */
function PedidoPropio({ prompt, kind }: { prompt: string; kind?: FoxyVisualJob['kind'] }) {
  const tipo = diagramRequestOf(prompt), herramienta = creationPresentation(kind ?? 'DIAGRAM');
  const nombre = tipo === 'AUTO' ? herramienta.label : `${herramienta.label} · ${diagramRequestLabels[tipo]}`;
  return <MensajePropio herramienta={{ nombre, icono: herramienta.icon }} texto={diagramBriefOf(prompt)} />;
}

/** El dibujo del esquema: se pide una sola vez, cuando la tarjeta aparece en el hilo. */
function DibujoEsquema({ assetId, leer }: { assetId: string; leer: NonNullable<FoxyVisualTranscript['leerCreacion']> }) {
  const [diagrama, setDiagrama] = useState<FoxyDiagram | null>(), [intento, setIntento] = useState(0);
  const leerCreacion = useEffectEvent(leer);
  useEffect(() => {
    const abort = new AbortController();
    void leerCreacion(assetId, abort.signal).then(info => { if (!abort.signal.aborted) setDiagrama(readableDiagram(info)); },
      () => { if (!abort.signal.aborted) setDiagrama(null); });
    return () => abort.abort();
  }, [assetId, intento]);
  if (diagrama) return <InteractiveDiagram diagram={diagrama} teacher />;
  if (diagrama === undefined) return <EstadoCarga texto="Cargando el esquema" />;
  return <Nota tono="aviso" rol="status">No pudimos mostrar el esquema acá. Lo guardado se conserva.{' '}
    <Boton tamano="ch" onClick={() => { setDiagrama(undefined); setIntento(valor => valor + 1); }}>Volver a cargar</Boton></Nota>;
}

/** Lo que dibujó Foxy, a la vista en su tarjeta: el esquema que se explora o la imagen guardada, sin otra caja. */
function ResultadoVisual({ job, titulo, onAbrir, leerCreacion, assetFileUrl }: {
  job: FoxyVisualJob; titulo?: string; onAbrir: () => void;
} & Pick<FoxyVisualTranscript, 'leerCreacion' | 'assetFileUrl'>) {
  const [fallo, setFallo] = useState(false);
  const imagen = job.kind === 'IMAGE', tarjeta = creationPresentation(job.kind), tipo = diagramRequestOf(job.prompt ?? '');
  const nombre = titulo ?? tarjeta.label;
  // Sólo la dirección propia del archivo privado: cualquier otra no se muestra.
  const propia = (mode: 'preview' | 'download') => {
    const url = assetFileUrl?.(job.assetId, mode);
    return url === `/api/v1/foxy-ai/assets/${job.assetId}/file?mode=${mode}` ? url : '';
  };
  const vista = imagen ? propia('preview') : '', descarga = propia('download');
  return <TarjetaResultado icono={tarjeta.icon} tipo={!imagen && tipo !== 'AUTO' ? diagramRequestLabels[tipo] : tarjeta.label} titulo={nombre} pie={<>
    <Boton tamano="ch" variante="primario" onClick={onAbrir}><FoxmindIcon name={tarjeta.icon} />{tarjeta.action}</Boton>
    {imagen && descarga && <a className={claseBoton({ tamano: 'ch' })} href={descarga} download><FoxmindIcon name="download" />Descargar imagen</a>}
  </>}>
    {imagen ? fallo ? <Nota tono="error" rol="alert">No pudimos cargar la imagen. Abrila para volver a intentar.</Nota>
      : vista && <figure className="fmr-res-img"><img src={vista} alt={nombre} onError={() => setFallo(true)} /><figcaption>{nombre}</figcaption></figure>
      : leerCreacion && <DibujoEsquema assetId={job.assetId} leer={leerCreacion} />}
  </TarjetaResultado>;
}

/** Los pedidos visuales del hilo, con las mismas piezas que el resto de los mensajes. */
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
  leerCreacion,
  assetFileUrl,
}: FoxyVisualTranscript) {
  return (
    <>
      {pending && <>
        <PedidoPropio prompt={pending.prompt} />
        {!error && <EsperaChat titulo="Preparando tu solicitud visual" etapas={etapasVisual} actual={0} />}
      </>}
      {jobs.map(job => {
        return <Fragment key={job.id}>
          {job.prompt && <PedidoPropio prompt={job.prompt} kind={job.kind} />}
          {job.state === 'QUEUED' || job.state === 'RUNNING' ? (
            <EsperaChat
              titulo={job.state === 'QUEUED' ? 'Tu solicitud está en cola' : job.kind === 'IMAGE' ? 'Diseñando una imagen para explicarla' : 'Diseñando tu esquema'}
              etapas={etapasVisual} actual={job.state === 'QUEUED' ? 1 : 2}
              onDetener={busy ? undefined : () => onStop(job.id)} />
          ) : <MensajeFoxy>
            {job.state === 'READY' ? (
              <ResultadoVisual job={job} titulo={titles?.[job.id]} onAbrir={() => onOpen(job.id)} leerCreacion={leerCreacion} assetFileUrl={assetFileUrl} />
            ) : <Nota tono="aviso" rol="status">{terminalVisualMessage(job)}</Nota>}
          </MensajeFoxy>}
        </Fragment>;
      })}
      {error && <MensajeFoxy>
        <Nota tono="error" rol="alert">{error}</Nota>
        {(pending || onRefresh) && <div className="fmr-acc"><Boton tamano="ch" disabled={busy} onClick={pending ? onRetry : onRefresh}>
          {pending ? 'Reintentar solicitud' : 'Volver a consultar'}</Boton></div>}
      </MensajeFoxy>}
    </>
  );
}
