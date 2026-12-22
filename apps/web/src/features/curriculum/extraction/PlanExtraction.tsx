'use client';
import type { PlanExtractionState } from './use-plan-extraction.ts';
import { ExtractionEditor } from './ExtractionEditor.tsx';
import { extractionMessage } from './extraction-messages.ts';
import { AiProgress } from '../../../../../shared-ui/index.ts';
import { Boton, Nota } from '../../../../../shared-ui/rediseno/index.ts';

export function PlanExtraction({ extraction, hasUnits, review, hideIntro = false }: {
  extraction: PlanExtractionState; hasUnits: boolean; review: boolean; hideIntro?: boolean;
}) {
  const { view, message, busy, apply, retry, refresh, cancel } = extraction;
  const pending = view && ['QUEUED', 'RUNNING'].includes(view.state);
  const failed = extraction.messageError || view?.state === 'FAILED';
  const avisos = <>
    {message ? <p>{message}</p> : pending ? null
      : !view ? <p>El análisis comienza cuando el plan está aprobado y guardado.</p> : null}
    {view?.state === 'FAILED' && <p>{extractionMessage(view.error)}</p>}
    {view?.state === 'STALE' && <p>Esta propuesta ya no corresponde al plan actual. Continuá manualmente o volvé a abrir el borrador.</p>}
    {view?.state === 'APPLIED' && <p>Las unidades revisadas están guardadas. Podés seguir editándolas antes de crear el aula.</p>}
    {view?.state === 'READY' && !review && <p>Tu propuesta está lista. Revisala en el paso El recorrido.</p>}
  </>;
  const hayAviso = Boolean(message || (!view && !pending) || ['FAILED', 'STALE', 'APPLIED'].includes(view?.state ?? '') || (view?.state === 'READY' && !review));
  return <section className="fmr-asist-analisis" aria-label="Unidades sugeridas a partir del plan" aria-busy={busy}>
    {!hideIntro && view?.state !== 'APPLIED' ? <div><h4>Del plan a tus unidades</h4>
    <p>Foxy analiza tu plan para sugerir unidades y temas. Vos los revisás y decidís cuáles usar antes de crear el aula.</p></div> : null}
    {pending ? <AiProgress state={view.state as 'QUEUED' | 'RUNNING'} task="plan" /> : null}
    {hayAviso ? <Nota como="div" tono={failed ? 'error' : view?.state === 'APPLIED' ? 'ok' : 'info'}>{avisos}</Nota> : null}
    {view?.state === 'READY' && view.proposal && <div hidden={!review}><ExtractionEditor key={view.id}
      proposal={view.proposal} hasUnits={hasUnits} busy={busy} apply={apply} /></div>}
    <div className="fmr-asist-analisis-acciones">
      {view?.state === 'FAILED' && view.retryable && <Boton disabled={busy} onClick={() => void retry()}>Volver a analizar el plan</Boton>}
      {pending && message && <Boton disabled={busy} onClick={() => void refresh()}>Consultar análisis</Boton>}
      {view && view.state !== 'APPLIED' && <Boton variante="plano" disabled={busy} onClick={cancel}>Continuar manualmente</Boton>}
    </div>
  </section>;
}
