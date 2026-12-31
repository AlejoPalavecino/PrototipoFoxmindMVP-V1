'use client';
import { readableLine } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { useEffect, useState, type ReactNode } from 'react';
import type { GradingResultsOperations } from '../model/grading-operations.ts';
import type { PublishedResultData } from '../../../../../../src/core/contracts/grading.ts';
import { BrujulaPublishedRubric } from '../ui/brujula-grading-rubric.tsx';
import { FeedbackSections, QuestionFeedback } from '../ui/FeedbackDisplay.tsx';
import { Boton, ConEscuchar, Dialogo, FilaArchivo, Nota, rediseñoFoxy } from '../../../../../shared-ui/rediseno/index.ts';

const coma = (valor: string) => valor.replace('.', ',');
const aviso = (texto: ReactNode, error = false) => <Nota tono={error ? 'error' : 'neutro'}>{texto}</Nota>;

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
  return <section className="fmr-cor-resultado" aria-label="Resultado publicado del intento">
    {data?.status !== 'published' && !receipt ? <h2>{audience === 'teacher' ? 'Calificación y devolución del estudiante' : 'Tu calificación y devolución'}</h2> : null}
    {error ? aviso(`${error} No se pudo consultar el resultado.`, true) : !data ? aviso('Cargando resultado…')
      : data.status === 'pending' ? <>{receipt}{aviso(`Resultado pendiente de publicación. ${pendiente[audience]}`)}{pendingContent}</> : <>
        <header className="fmr-act-tarjeta fmr-cor-publicada">
          <img src={rediseñoFoxy.exito.src} width={170} height={170} alt="" />
          <div>
            <h2>{audience === 'teacher' ? 'Calificación y devolución del estudiante' : data.grade.finalGrade === null ? 'Ya tenés tu devolución' : 'Ya tenés tu nota'}</h2>
            <p className="fmr-cor-nota-final">{data.grade.finalGrade === null ? <strong>Sin nota</strong> : <><strong>{data.grade.finalGrade.replace('.', ',')}</strong> / 10</>}</p>
            <p>{data.grade.isEffective ? 'Calificación vigente de esta actividad.' : 'Resultado histórico: no es la calificación vigente.'}</p>
            <small>Publicada el <time dateTime={data.grade.publishedAt}>{new Date(data.grade.publishedAt).toLocaleString('es-AR', { timeZone: zone, hourCycle: 'h23', dateStyle: 'medium',
              timeStyle: 'short' })}</time></small>
          </div>
        </header>
        <section className="fmr-act-tarjeta" aria-label="Devolución del docente"><h2>{audience === 'teacher' ? 'Devolución del docente' : 'Lo que te escribió tu docente'}</h2>
          <FeedbackSections value={data.grade.overallFeedback}/></section>
        {data.grade.rubricSnapshot?.length ? <BrujulaPublishedRubric snapshot={data.grade.rubricSnapshot} marks={data.grade.rubricMarks}/> : null}
        {data.attachments.length ? <section className="fmr-act-tarjeta" aria-label="Archivos entregados"><h2>Archivos entregados</h2>
          <ul className="fmr-archivos">{data.attachments.map(file => <FilaArchivo key={file.id} nombre={file.name}
            detalle={file.ready ? undefined : 'No disponible'} href={file.ready ? operations.fileUrl(file.id) : undefined} />)}</ul></section> : null}
        {data.questions.length || receipt ? <div className="fmr-res-acciones">
          {data.questions.length ? <Boton aria-haspopup="dialog" onClick={() => setPanel('answers')}>Ver respuestas y orientación por pregunta</Boton> : null}
          {receipt ? <Boton variante="plano" aria-haspopup="dialog" onClick={() => setPanel('receipt')}>Consultar comprobante de entrega</Boton> : null}
        </div> : null}
        {panel === 'answers' ? <Dialogo titulo="Respuestas y orientación por pregunta" ancho onClose={() => setPanel(null)} pie={<Boton variante="primario"
          onClick={() => setPanel(null)}>Listo</Boton>}>
          <ConEscuchar>{data.questions.map((q, index) => <article className="fmr-cor-pregunta" key={q.id}><header><strong>Pregunta {index + 1}</strong>
          <span className="fmr-act-etq">{coma(q.earned.denominator === '1' ? q.earned.numerator : `${q.earned.numerator}/${q.earned.denominator}`)} / {coma(q.points)} puntos</span></header>
            <p className="fmr-multilinea">{readableLine(q.prompt)}</p>
          <div className="fmr-cor-respuesta"><small>{audience === 'teacher' ? 'Respuesta del estudiante' : 'Tu respuesta'}</small>
          {q.type === 'DEVELOPMENT' ? <p className="fmr-multilinea">{q.answer.text || 'Sin respuesta'}</p>
            : <ul>{q.answer.selectedOptions.map(option => <li key={option.id}>{readableLine(option.text)}</li>)}</ul>}</div>
          {q.feedback ? <QuestionFeedback feedback={q.feedback} /> : null}</article>)}</ConEscuchar></Dialogo> : null}
        {panel === 'receipt' && receipt ? <Dialogo titulo="Comprobante de entrega" onClose={() => setPanel(null)}>{receipt}</Dialogo> : null}
      </>}
    <Boton variante="plano" tamano="ch" onClick={() => setRefresh(value => value + 1)}>Actualizar resultado</Boton>
  </section>;
}
