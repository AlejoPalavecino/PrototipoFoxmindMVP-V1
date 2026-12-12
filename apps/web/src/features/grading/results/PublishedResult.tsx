'use client';
import { useEffect, useState, type ReactNode } from 'react';
import type { GradingResultsOperations } from '../model/grading-operations.ts';
import type { PublishedResultData } from '../../../../../../src/core/contracts/grading.ts';
import { BrujulaPublishedRubric } from '../ui/brujula-grading-rubric.tsx';
import { FeedbackGrade, FeedbackSections, QuestionFeedback } from '../ui/FeedbackDisplay.tsx';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

const aviso = (texto: ReactNode, error = false) => <p className="fmr-res-aviso" data-tipo={error ? 'error' : undefined} role={error ? 'alert' : 'status'}>{texto}</p>;

const pendiente = {
  teacher: 'La entrega está recibida. Revisala y publicá la devolución cuando esté lista para el estudiante.',
  student: 'Tu entrega está recibida; cuando el docente publique la devolución, la vas a encontrar acá y en tus notificaciones.',
};

export function PublishedResult({ operations, roomId, attemptId, zone, pendingContent, receipt, audience = 'student' }: {
  operations: GradingResultsOperations; roomId: string; attemptId: string; zone?: string; pendingContent?: ReactNode; receipt?: ReactNode; audience?: 'teacher' | 'student';
}) {
  const [data, setData] = useState<PublishedResultData | null>(null), [error, setError] = useState(''), [refresh, setRefresh] = useState(0);
  const [panel, setPanel] = useState<'answers' | 'receipt' | null>(null);
  useEffect(() => {
    const controller = new AbortController(); setData(null); setError(''); setPanel(null);
    void operations.load(controller.signal)
      .then(next => { if (!controller.signal.aborted) setData(next); }).catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [operations, roomId, attemptId, refresh]);
  return <section className={`fmr-h-result fmr-cor-resultado${audience === 'student' ? ' parity-student-result' : ''}`} aria-label="Resultado publicado del intento">
    {data?.status !== 'published' && !receipt ? <h4>{audience === 'teacher' ? 'Calificación y devolución del estudiante' : 'Tu calificación y devolución'}</h4> : null}
    {error ? aviso(`${error} No se pudo consultar el resultado.`, true) : !data ? aviso('Cargando resultado…')
      : data.status === 'pending' ? <>{receipt}{aviso(`Resultado pendiente de publicación. ${pendiente[audience]}`)}{pendingContent}</> : <>
        <FeedbackGrade grade={data.grade.finalGrade} title="Calificación publicada">
          <span className="fmr-act-etq" data-tono="ok"><FoxmindIcon name="check"/>Devolución publicada</span>
          <p>{data.grade.isEffective ? 'Calificación vigente de esta actividad.' : 'Resultado histórico: no es la calificación vigente.'}</p>
          <small>Publicada el <time dateTime={data.grade.publishedAt}>{new Date(data.grade.publishedAt).toLocaleString('es-AR', { timeZone: zone, hourCycle: 'h23', dateStyle: 'medium', timeStyle: 'short' })}</time></small></FeedbackGrade>
        <div className="fmr-cor-resumen">
          <section className="fmr-act-tarjeta" aria-label="Devolución del docente"><h5>Devolución del docente</h5>
            <FeedbackSections value={data.grade.overallFeedback}/></section>
          {data.grade.rubricSnapshot?.length ? <BrujulaPublishedRubric snapshot={data.grade.rubricSnapshot} marks={data.grade.rubricMarks}/> : null}
        </div>
        {data.questions.length || receipt ? <div className="fmr-res-acciones">
          {data.questions.length ? <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })} aria-haspopup="dialog" onClick={() => setPanel('answers')}>Ver respuestas y orientación por pregunta</button> : null}
          {receipt ? <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })} aria-haspopup="dialog" onClick={() => setPanel('receipt')}>Consultar comprobante de entrega</button> : null}
        </div> : null}
        {panel === 'answers' ? <Dialogo titulo="Respuestas y orientación por pregunta" onClose={() => setPanel(null)}>{data.questions.map((q, index) => <article className="fmr-cor-pregunta" key={q.id}><header><h5>Pregunta {index + 1}</h5>
          <span>{q.earned.denominator === '1' ? q.earned.numerator : `${q.earned.numerator}/${q.earned.denominator}`} / {q.points.replace('.', ',')} puntos</span></header><p className="fmr-h-multiline">{q.prompt}</p>
          <h6>{audience === 'teacher' ? 'Respuesta del estudiante' : 'Tu respuesta'}</h6>
          {q.type === 'DEVELOPMENT' ? <p className="fmr-h-multiline">{q.answer.text || 'Sin respuesta'}</p>
            : <ul>{q.answer.selectedOptions.map(option => <li key={option.id}>{option.text}</li>)}</ul>}
          {q.feedback ? <QuestionFeedback feedback={q.feedback} /> : null}</article>)}</Dialogo> : null}
        {data.attachments.length ? <><h5>Archivos entregados</h5><ul>{data.attachments.map(file => <li key={file.id}>{file.ready
          ? <a href={operations.fileUrl(file.id)} target="_blank" rel="noreferrer">Descargar {file.name}</a> : `${file.name} · No disponible`}</li>)}</ul></> : null}
        {panel === 'receipt' && receipt ? <Dialogo titulo="Comprobante de entrega" onClose={() => setPanel(null)}>{receipt}</Dialogo> : null}
      </>}
    <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })} onClick={() => setRefresh(value => value + 1)}>Actualizar resultado</button>
  </section>;
}
