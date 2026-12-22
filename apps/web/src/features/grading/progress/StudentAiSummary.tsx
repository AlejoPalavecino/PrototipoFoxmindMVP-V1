'use client';
import { useEffect, useState } from 'react';
import type { StudentSummaryOperations, StudentSummary, StudentSummaryFinding } from '../model/grading-operations.ts';
import { FoxyTrabajando, Nota, claseBoton, type TonoNota } from '../../../../../shared-ui/rediseno/index.ts';
import { isAiBudgetRejectionCode } from '../../../../../../src/core/contracts/ai-quota.ts';
import { aiBudgetMessage } from '../../../../../../src/core/contracts/ai-budget-copy.ts';

type Finding = StudentSummaryFinding;
type Summary = StudentSummary;
const messages: Record<Summary['state'], string> = {
  AVAILABLE: 'Todavía no se pidió una lectura con la evidencia actual.',
  PENDING: 'La lectura está pedida y se va a generar en unos minutos.',
  RUNNING: 'El análisis se está generando.',
  READY: 'Análisis disponible.',
  INSUFFICIENT_EVIDENCE: 'Todavía no hay evidencia suficiente para generar un análisis.',
  STALE: 'La evidencia cambió desde el último análisis. El informe puede estar desactualizado.',
  FAILED: 'No se pudo generar el análisis. Intentalo nuevamente más tarde.',
  DISABLED: 'El análisis con IA no está habilitado.',
};

const tonos: Partial<Record<Summary['state'], TonoNota>> = { STALE: 'aviso', FAILED: 'aviso' };

function Findings({ title, items, references }: { title: string; items: Finding[]; references: Map<string, string> }) {
  return <section><h4>{title}</h4>{items.length ? <ul>{items.map((item, index) =>
    <li key={index}><p>{item.text}</p>{item.evidenceRefs.length ?
      <small>Referencias de evidencia: {item.evidenceRefs.map(ref => references.has(ref) ? `${ref}: ${references.get(ref)}` : ref).join(', ')}</small> : null}</li>,
  )}</ul> : <p>Sin hallazgos registrados.</p>}</section>;
}

function Analysis({ data }: { data: Summary }) {
  const references = new Map((data.state === 'READY' ? data.evidenceReferences ?? [] : []).map(item => [item.ref, item.title]));
  return <>
    {data.state === 'PENDING' || data.state === 'RUNNING' ? <FoxyTrabajando compacta titulo="Foxy está leyendo la ficha" detalle={messages[data.state]} />
      : <Nota tono={tonos[data.state] ?? 'neutro'}>{(data.state === 'FAILED' && aiBudgetMessage(data.error, data.quota)) || messages[data.state]}</Nota>}
    {data.report && (data.state === 'READY' || data.state === 'STALE') ? <div className="fmr-prog-lectura-texto">
      {data.generatedAt ? <small>Actualizado: {new Date(data.generatedAt).toLocaleString('es-AR')}</small> : null}
      <p>{data.report.overview}</p>
      <Findings title="Fortalezas" items={data.report.strengths} references={references} />
      <Findings title="Necesidades de apoyo" items={data.report.supportNeeds} references={references} />
      <Findings title="Próximos pasos para acompañar" items={data.report.recommendations} references={references} />
      <section><h4>Límites del análisis</h4>{data.report.limitations.length ?
        <ul>{data.report.limitations.map((limit, index) => <li key={index}>{limit}</li>)}</ul> :
        <p>Sin límites adicionales registrados.</p>}</section>
    </div> : data.generatedAt ? <p className="fmr-prog-tenue">Actualizado: {new Date(data.generatedAt).toLocaleString('es-AR')}</p> : null}
    <p className="fmr-prog-aclara">El análisis orienta con datos de entregas, puntualidad y notas publicadas. Revisá el trabajo del estudiante antes de decidir cómo acompañarlo.</p>
  </>;
}

export function StudentAiSummary({ operations, classroomId, studentId }: {
  operations: StudentSummaryOperations; classroomId: string; studentId: string;
}) {
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState<Summary | null>(null), [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [asking, setAsking] = useState(false);
  // AU-10: la lectura sólo se genera a pedido del docente, con su saldo de IA.
  const ask = () => {
    setAsking(true); setError('');
    void operations.request()
      .then(value => setData(value))
      .catch((e: Error) => setError(e.message))
      .finally(() => setAsking(false));
  };
  const canAsk = !!data && (data.state === 'AVAILABLE' || data.state === 'STALE' || (data.state === 'FAILED' && !isAiBudgetRejectionCode(data.error)));
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setData(null); setError('');
    void operations.load(controller.signal)
      .then(value => { if (!controller.signal.aborted) setData(value); })
      .catch((e: Error) => { if (!controller.signal.aborted) setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [operations, classroomId, studentId, refresh]);
  // «Lectura de Foxy» de la maqueta: sección propia, con «Pedir lectura» a la vista cuando hay algo para pedir.
  return <section className="fmr-prog-lectura" aria-label="Lectura de Foxy" aria-busy={loading || asking}>
    <header>
      <div>
        <h3>Lectura de Foxy</h3>
        <p>Resume esta ficha y sugiere por dónde empezar.{canAsk ? ' Usa parte de tu saldo mensual de IA.' : ''}</p>
      </div>
      <span>
        {canAsk ? <button type="button" className={claseBoton({ variante: 'primario', tamano: 'ch' })} disabled={loading || asking} onClick={ask}>
          {asking ? 'Pidiendo la lectura…' : 'Pedir lectura'}</button> : null}
        <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })} disabled={loading || asking} onClick={() => setRefresh(value => value + 1)}>Volver a consultar</button>
      </span>
    </header>
    {loading ? <p className="fmr-prog-tenue" role="status">Cargando análisis…</p> : null}
    {error ? <Nota tono="error">No se pudo cargar el análisis.{' '}
      <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={() => setRefresh(value => value + 1)}>Reintentar</button></Nota> : null}
    {asking ? <FoxyTrabajando compacta titulo="Foxy está leyendo la ficha" detalle="Enviando tu pedido." /> : data ? <Analysis data={data} /> : null}
  </section>;
}
