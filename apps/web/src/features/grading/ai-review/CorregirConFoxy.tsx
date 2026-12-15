'use client';
import type { EvaluationRubric } from '../../../../../../src/core/domain/grading/evaluation-rubric.ts';
import type { GradingAiProposal, GradingAiRubricLevel } from '../../../../../../src/core/domain/grading/grading-ai.ts';
import { isAiBudgetRejectionCode, readAiMonthlyQuotaExhausted, type AiBudgetRejectionCode } from '../../../../../../src/core/contracts/ai-quota.ts';
import { Dialogo, claseBoton, fechaDeRenovacion } from '../../../../../shared-ui/rediseno/index.ts';
import type { GradingAiJob, GradingAiReviewOperations } from '../model/grading-operations.ts';
import { useCorregirConFoxy } from './use-corregir-con-foxy.ts';

const motivos: Record<AiBudgetRejectionCode | 'AI_TIMEOUT' | 'AI_INPUT_LIMIT' | 'AI_CANCELLED', string> = {
  AI_MONTHLY_BUDGET_EXCEEDED: 'Tu saldo de IA de este mes no alcanza para corregir esta entrega.',
  AI_GLOBAL_DAILY_BUDGET_EXCEEDED: 'FoxMind alcanzó su límite diario general de IA.',
  AI_BUDGET_EXCEEDED: 'No se pudo reservar saldo de IA para este pedido.',
  AI_TIMEOUT: 'Foxy tardó demasiado en corregir esta entrega.',
  AI_INPUT_LIMIT: 'La entrega es demasiado extensa para que Foxy la corrija.',
  AI_CANCELLED: 'El pedido se canceló antes de terminar.',
};
const niveles: Record<GradingAiRubricLevel, string> = { ACHIEVED: 'Logrado', IN_PROGRESS: 'En proceso', INITIAL: 'Inicial' };
const coma = (value: string) => value.replace('.', ',');
const plano = claseBoton({ variante: 'plano', tamano: 'ch' });

function motivo(job: GradingAiJob) {
  const code = job.error ?? '';
  const texto = isAiBudgetRejectionCode(code) || code in motivos ? motivos[code as keyof typeof motivos] : 'Foxy no pudo corregir esta entrega.';
  const quota = code === 'AI_MONTHLY_BUDGET_EXCEEDED' ? readAiMonthlyQuotaExhausted(job.quota) : undefined;
  return quota ? `${texto} Se renueva el ${fechaDeRenovacion(quota.renewsAt)}.` : texto;
}
function estado(job: GradingAiJob | null) {
  if (!job) return null;
  if (job.state === 'FAILED') return `${motivo(job)} Podés corregirla a mano o volver a pedirla.`;
  if (job.state === 'STALE') return 'La propuesta anterior quedó desactualizada. Podés pedir otra.';
  if (job.state === 'APPLIED') return 'Usaste la propuesta de Foxy: quedó como tu corrección privada. Cambiá lo que no compartas antes de publicar.';
  if (job.state === 'DISCARDED') return 'Descartaste la propuesta de Foxy.';
  return null;
}

/** La propuesta lista, en el mismo árbol que la tarjeta: nota, un nivel por criterio, puntos y devolución. */
function propuesta(proposal: GradingAiProposal, criteria: EvaluationRubric) {
  const marcas = proposal.schemaVersion === 'grading-proposal-v2' ? [...proposal.rubricMarks].sort((a, b) => a.criterionIndex - b.criterionIndex) : [];
  const puntos = proposal.questions.filter(question => question.points !== null);
  return <dl className="fmr-cor-foxy-propuesta">
    {proposal.overallGrade !== null ? <div><dt>Nota propuesta</dt><dd className="fmr-cor-foxy-nota">{coma(proposal.overallGrade)}<small> / 10</small></dd></div> : null}
    {marcas.length ? <div><dt>Niveles</dt><dd><ul>{marcas.map(mark => <li key={mark.criterionIndex}>
      <span>{criteria[mark.criterionIndex]?.name ?? `Criterio ${mark.criterionIndex + 1}`}</span><b>{niveles[mark.level]}</b></li>)}</ul></dd></div> : null}
    {puntos.length ? <div><dt>Puntos por pregunta</dt><dd><ul>{puntos.map(question => <li key={question.ref}>
      <span>{/^Q[1-9]\d*$/.test(question.ref) ? `Pregunta ${question.ref.slice(1)}` : question.ref}</span><b>{coma(question.points ?? '')}</b></li>)}</ul></dd></div> : null}
    <div><dt>Devolución</dt><dd className="fmr-h-multiline">{proposal.overallFeedback}</dd></div>
    {proposal.warnings.length ? <div><dt>Para revisar</dt><dd><ul>{proposal.warnings.map((warning, i) => <li key={i}>{warning}</li>)}</ul></dd></div> : null}
  </dl>;
}

/**
 * «Corregir con Foxy» (REQ-005): Foxy propone y el docente aprueba. Usar la propuesta la guarda como corrección privada;
 * nada se publica hasta que el docente lo confirma. Sin servicio o sin nota, el editor no muestra la tarjeta.
 */
export function CorregirConFoxy({ operations, revision, criteria, studentName, dirty, disabled, onApplied, onBusyChange }: {
  operations: GradingAiReviewOperations; revision: string; criteria: EvaluationRubric; studentName: string; dirty: boolean;
  disabled: boolean; onApplied: (result: unknown) => Promise<void>; onBusyChange?: (busy: boolean) => void;
}) {
  const { job, loading, busy, error, confirm, setConfirm, request, decide, refresh, running } = useCorregirConFoxy({ operations, revision, onApplied, onBusyChange });
  const lista = job?.state === 'READY' && job.proposal ? job.proposal : null, bloqueado = busy || disabled;
  const nota = estado(job);
  return <section className="fmr-cor-foxy" data-estado={lista ? 'lista' : running ? 'corriendo' : undefined}
    aria-label="Corregir con Foxy" aria-busy={loading || busy || running}>
    <header><img src="/brand/foxy-mark-128.webp" alt="" width={40} height={40} />
      <div><strong>{lista ? 'Propuesta de Foxy' : 'Corregir con Foxy'}</strong>
        <p>{lista ? 'Revisá la nota, los niveles y la devolución. Si la usás, se guarda como tu corrección privada: no se publica nada.'
          : 'Lee la entrega, la compara con la consigna y la rúbrica y te propone la nota y la devolución. Vos aprobás: no se publica nada.'}</p></div>
    </header>
    {error ? <p className="fmr-res-aviso" data-tipo="error" role="alert">{error} La corrección manual sigue disponible.</p> : null}
    {loading ? <p role="status">Consultando a Foxy…</p>
      : running ? <><p role="status">Foxy está corrigiendo la entrega de {studentName}. No se publica nada: después lo revisás vos.</p>
        <button type="button" className={plano} disabled={busy} onClick={refresh}>Actualizar</button></>
      : lista ? <>{propuesta(lista, criteria)}
        <div className="fmr-res-acciones">
          <button type="button" className={plano} disabled={bloqueado} onClick={() => setConfirm('discard')}>Descartar</button>
          <button type="button" className={claseBoton({ variante: 'primario', tamano: 'ch' })} disabled={bloqueado}
            onClick={() => dirty ? setConfirm('apply') : void decide('apply')}>Usar la propuesta</button>
        </div></>
      : <>{nota ? <p role="status" data-tipo={job?.state === 'FAILED' ? 'error' : undefined}>{nota}</p> : null}
        <button type="button" className={claseBoton({ variante: 'primario' })} disabled={bloqueado} onClick={() => void request()}>
          <img src="/brand/foxy-mark-128.webp" alt="" width={20} height={20} />{busy ? 'Pidiendo a Foxy…' : 'Corregir con Foxy'}</button>
        <p className="fmr-cor-foxy-o">o corregí a mano acá abajo</p></>}
    {confirm ? <Dialogo titulo={confirm === 'apply' ? '¿Usar la propuesta de Foxy?' : '¿Descartar la propuesta de Foxy?'} onClose={() => { if (!busy) setConfirm(null); }}>
      <p>{confirm === 'apply' ? 'Tus cambios sin guardar se reemplazan por la propuesta. La corrección sigue privada hasta que la publiques.'
        : 'La propuesta se descarta sin cambiar tu corrección. No se puede deshacer, pero podés pedir otra.'}</p>
      {error ? <p className="fmr-res-aviso" data-tipo="error" role="alert">{error}</p> : null}
      <div className="fmr-res-acciones">
        <button type="button" className={plano} disabled={busy} onClick={() => setConfirm(null)}>Cancelar</button>
        <button type="button" className={claseBoton({ variante: 'primario', tamano: 'ch' })} disabled={bloqueado}
          onClick={() => void decide(confirm)}>{confirm === 'apply' ? 'Usar la propuesta' : 'Descartar la propuesta'}</button>
      </div>
    </Dialogo> : null}
  </section>;
}
