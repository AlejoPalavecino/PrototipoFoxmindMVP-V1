'use client';
import { useEffect, useRef, useState } from 'react';
import type { GradingEditingOperations, GradingPublicationOperations, GradingAiReviewOperations, GradeCorrectionsOperations } from '../model/grading-operations.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Avatar, Dialogo, EstadoVista, claseBoton, Nota, useAvisosSiHay } from '../../../../../shared-ui/rediseno/index.ts';
import { PublishedGradeCorrection } from '../publication/PublishedGradeCorrection.tsx';
import { CorregirConFoxy } from '../ai-review/CorregirConFoxy.tsx';
import { BrujulaRubricScoring, BrujulaPublishedRubric, liveRubricSuggestion, rubricInputs, validRubricScore } from '../ui/brujula-grading-rubric.tsx';

import { FeedbackGrade, FeedbackSections, QuestionFeedback } from '../ui/FeedbackDisplay.tsx';
import { feedbackSections, serializeFeedback } from '../ui/overall-feedback.ts';
import { useGradingDraft } from './use-grading-draft.ts';
import { useGradingPersistence } from './use-grading-persistence.ts';

const aviso = (texto: string, tipo?: 'error' | 'aviso') => <Nota tono={tipo ?? 'neutro'}>{texto}</Nota>;
const plano = claseBoton({ variante: 'plano', tamano: 'ch' });

export function GradingEditor({ operations, publication, aiReview, aiAvailable = false, corrections, roomId, attemptId, onClose, onChanged, onPrevious, onNext, onHistory, onReopen, posicion }: {
  operations: GradingEditingOperations; publication: GradingPublicationOperations; aiReview: GradingAiReviewOperations;
  /** «Corregir con Foxy» sólo se ofrece con el servicio disponible (REQ-005). */
  aiAvailable?: boolean; corrections: GradeCorrectionsOperations; roomId: string; attemptId: string; onClose: () => void; onChanged: () => Promise<void>;
  onPrevious?: () => void; onNext?: () => void; onHistory?: () => void; onReopen?: () => void;
  /** Lugar de esta entrega entre las que se recorren con Anterior y Siguiente: «Entrega 2 de 7». */
  posicion?: { actual: number; total: number };
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);
  const { data, clear, overall, setOverall, feedback, setFeedback, marks, setMarks, override, setOverride,
    points, setPoints, comments, setComments, dirty, confirming, setConfirming, leave, setLeave, restore,
    change: changeDraft, leaveEditor } = useGradingDraft();
  const { load, run, busy, error, saved, setSaved } = useGradingPersistence(operations, restore, clear);
  const [aiBusy, setAiBusy] = useState(false);
  const avisar = useAvisosSiHay();
  const loadedAttempt = data?.attempt.id;
  const published = data?.grade.isPublished;
  useEffect(() => { if (loadedAttempt) heading.current?.focus(); }, [loadedAttempt, published]);
  const change = () => { setSaved(false); changeDraft(); }, writable = !!data?.canSave && !busy && !aiBusy;
  const criteria = data?.grade.rubricSnapshot ?? data?.activity.evaluationRubric ?? [];
  // Sin nota (AT-12): la corrección es sólo la devolución; nunca se carga rúbrica ni nota.
  const sinNota = data?.activity.gradingMode === 'UNGRADED';
  const hasRubric = !sinNota && criteria.length > 0;
  const supportsFinal = !!data && !sinNota && (hasRubric || 'finalGradeOverride' in data.grade || 'calculatedGrade' in data.grade);
  const suggested = liveRubricSuggestion(criteria, marks);
  const calculated = data?.grade.calculatedGrade !== undefined ? data.grade.calculatedGrade : data?.grade.finalGrade;
  const displayedFinal = override ?? calculated ?? '';
  const validInputs = Object.values(marks).every(value => !value || validRubricScore(value)) && (!override || validRubricScore(override));
  const canPublish = !!data?.canSave && (!sinNota || !!data.grade.overallFeedback?.trim()) && !!data.grade.id && !data.grade.pending && !dirty && !busy && !aiBusy;

  // Sin nota, la devolución es lo único que se publica: deja de ser opcional.
  const general = sinNota ? 'Devolución general' : 'Devolución general opcional';
  const storedFeedback = serializeFeedback(feedback);
  const feedbackLength = [...(storedFeedback ?? '')].length;
  const canNavigate = !busy && !aiBusy;
  const activeQuestion = data?.activity.questions[questionIndex];
  const submittedAt = data?.attempt.submittedAt;
  const savedNotes = data?.activity.questions.flatMap((question, index) => question.feedback?.trim()
    ? [{ number: index + 1, id: question.id, prompt: question.prompt, feedback: question.feedback }] : []) ?? [];

  return <section className="fmr-h-grading fmr-corregir" aria-label="Corrección privada del intento">
    <header className="fmr-res-barra"><button type="button" className="fmr-res-volver" disabled={!canNavigate} aria-label="Volver al historial" onClick={() => leaveEditor(onClose)}><FoxmindIcon name="arrow-left"/></button>
      <div><strong>Corregir entrega</strong><small>{data?.activity.title}</small></div>
      {posicion || onPrevious || onNext ? <nav className="fmr-cor-pasar" aria-label="Navegar entre entregas">
        {posicion ? <span className="fmr-cor-contador">Entrega {posicion.actual} de {posicion.total}</span> : null}
        {onPrevious ? <button type="button" className={plano} disabled={!canNavigate} onClick={() => leaveEditor(onPrevious)}><FoxmindIcon name="arrow-left"/>Anterior</button> : null}
        {onNext ? <button type="button" className={plano} disabled={!canNavigate} onClick={() => leaveEditor(onNext)}>Siguiente<FoxmindIcon name="arrow-right"/></button> : null}
      </nav> : null}</header>
    <div className="fmr-cor-nav fmr-cor-acciones" role="group" aria-label="Acciones de la corrección">
      <button type="button" className={plano} disabled={busy || aiBusy} onClick={() => leaveEditor(() => void run(() => load()))}>Recargar corrección</button>
      {onReopen ? <button type="button" className={plano} disabled={!canNavigate} onClick={() => leaveEditor(onReopen)}>Habilitar otro intento</button> : null}
      {onHistory ? <button type="button" className={plano} disabled={!canNavigate} onClick={() => leaveEditor(onHistory)}>Ver intentos de este estudiante</button> : null}
    </div>
    {error && !confirming ? aviso(`${error} Tus cambios no se han confirmado. Revisá los datos o recargá la corrección.`, 'error') : null}
    {!data ? error ? <button type="button" className={plano} disabled={busy} onClick={() => void run(() => load())}>Recargar corrección</button> : aviso('Cargando corrección…') : <>
      <header className="fmr-cor-cab">
        <div className="fmr-cor-persona"><Avatar clase="fmr-cor-iniciales" nombres={[data.attempt.firstName, data.attempt.lastName]} />
          <div><h4 ref={heading} tabIndex={-1}>Entrega de {data.attempt.firstName} {data.attempt.lastName}</h4>
          <p>{data.activity.title} · Intento {data.attempt.number}</p>
          {submittedAt ? <p>Recibida el <time dateTime={submittedAt}>{new Date(submittedAt).toLocaleString('es-AR', {
            timeZone: data.activity.zone, hourCycle: 'h23', dateStyle: 'medium', timeStyle: 'short',
          })}</time>{data.attempt.submittedLate ? ' · Fuera de plazo' : ''}</p> : null}
        </div></div>
        <span className="fmr-act-etq" data-tono={data.grade.isPublished ? 'ok' : 'info'}>
          <FoxmindIcon name={data.grade.isPublished ? 'check' : 'lock'}/>{data.grade.isPublished ? 'Publicada' : 'Corrección privada'}
        </span>
      </header>
      {data.archived ? <EstadoVista estado="archivada">Aula archivada · la corrección es de solo consulta.</EstadoVista> : null}
      {sinNota ? aviso('Esta actividad es sin nota: la entrega recibe sólo una devolución escrita.') : null}
      <div className="fmr-cor-columnas">
        <div className="fmr-cor-izquierda">
        <section className="fmr-act-tarjeta fmr-cor-trabajo" aria-label="Trabajo entregado">
          <h5><FoxmindIcon name="file"/>Trabajo entregado</h5>
          {data.activity.objective || data.activity.instructions ? <button type="button" className={plano}
            aria-haspopup="dialog" onClick={() => setGuideOpen(true)}>Consigna y objetivo de la actividad</button> : null}
          {data.activity.type === 'ASSIGNMENT' || data.attempt.attachments.length ? <section className="fmr-cor-entregado">
            {data.attempt.practicalResponse ? <div className="fmr-cor-respuesta"><small>Respuesta escrita</small>
              <p className="fmr-h-multiline">{data.attempt.practicalResponse}</p></div> : null}
            {data.attempt.attachments.length ? <ul>{data.attempt.attachments.map(file => <li key={file.id}>{file.ready
              ? <a href={operations.fileUrl(file.id)} target="_blank" rel="noreferrer">Descargar {file.name}</a> : `${file.name} · No disponible`}</li>)}</ul> : null}
            {!data.attempt.practicalResponse && !data.attempt.attachments.length ? <p>Sin texto ni archivos adjuntos.</p> : null}
          </section> : null}
          {data.activity.questions.length ? <nav className="fmr-res-navegar" aria-label="Respuestas del estudiante">
            {data.activity.questions.map((question, index) => <button key={question.id} type="button"
              aria-label={`Pregunta ${index + 1}`} aria-current={index === questionIndex ? 'step' : undefined}
              onClick={() => setQuestionIndex(index)}>{index + 1}</button>)}
          </nav> : null}
          {activeQuestion ? <article className="fmr-cor-pregunta" key={activeQuestion.id}>
            <h5>Pregunta {questionIndex + 1} · {activeQuestion.points.replace('.', ',')} puntos disponibles</h5>
            <p className="fmr-h-multiline">{activeQuestion.prompt}</p>
            <div className="fmr-cor-respuesta"><small>Respuesta del estudiante</small>
              {activeQuestion.type === 'DEVELOPMENT' ? <p className="fmr-h-multiline">{activeQuestion.answer.text || 'Sin respuesta'}</p>
                : <ul>{activeQuestion.options.map(option => <li key={option.id}>{option.text}{activeQuestion.answer.optionIds.includes(option.id) ? ' · Seleccionada' : ''}{option.correct ? ' · Clave correcta' : ''}</li>)}</ul>}
            </div>
            {activeQuestion.manual ? <label className="fmr-cor-campo">Puntos de la pregunta {questionIndex + 1}
              <input aria-label={`Puntos de la pregunta ${questionIndex + 1}`} inputMode="decimal" placeholder="Pendiente"
                value={(points[activeQuestion.id] ?? '').replace('.', ',')} disabled={!writable}
                onChange={e => { setPoints(previous => ({ ...previous, [activeQuestion.id]: e.target.value.replace(',', '.') })); change(); }} />
            </label> : <p>Puntos automáticos: {activeQuestion.earned
              ? activeQuestion.earned.denominator === '1' ? activeQuestion.earned.numerator : `${activeQuestion.earned.numerator}/${activeQuestion.earned.denominator}`
              : 'Pendiente'}</p>}
            {data.grade.isPublished ? activeQuestion.feedback ? <QuestionFeedback feedback={activeQuestion.feedback} /> : null
              : <label>Devolución de la pregunta {questionIndex + 1}<textarea aria-label={`Devolución de la pregunta ${questionIndex + 1}`}
                  maxLength={5000} value={comments[activeQuestion.id] ?? ''} disabled={!writable}
                  onChange={e => { setComments(previous => ({ ...previous, [activeQuestion.id]: e.target.value })); change(); }} /></label>}
          </article> : null}
        </section>
        <section className="fmr-act-tarjeta fmr-cor-devolucion" aria-label="Devolución para el estudiante">
          <h5>Devolución para el estudiante</h5>
          {data.grade.isPublished ? <FeedbackSections value={data.grade.overallFeedback} /> : <>
            {feedbackSections.map(([key, label]) => <label key={key}>
              {key === 'general' ? general : label}
              <textarea aria-label={key === 'general' ? general : label} rows={2} value={feedback[key]} disabled={!writable} aria-describedby="grading-feedback-limit"
                aria-invalid={feedbackLength > 5000 || undefined}
                onChange={e => { setFeedback(previous => ({ ...previous, [key]: e.target.value })); change(); }} />
            </label>)}
            <small id="grading-feedback-limit">Devolución general y secciones · {feedbackLength} / 5000 caracteres</small>
            {feedbackLength > 5000 ? aviso('Acortá la devolución antes de guardar. Se cuentan los títulos de las secciones.', 'error') : null}
          </>}
        </section>
        </div>

        {sinNota && !data.grade.isPublished ? null : <aside className="fmr-cor-lado" aria-label="Corrección y devolución">
          <h5><FoxmindIcon name="edit"/>Evaluación</h5>
          {aiAvailable && data.canSave && !sinNota && !data.grade.isPublished ? <CorregirConFoxy operations={aiReview} revision={data.revision}
            criteria={criteria} studentName={data.attempt.firstName} dirty={dirty} disabled={busy}
            onBusyChange={setAiBusy} onApplied={async () => { await load(); setSaved(true); await onChanged(); }} /> : null}

          <div className="fmr-cor-panel">
          {data.grade.isPublished ? <FeedbackGrade grade={data.grade.finalGrade} title="Calificación publicada" /> : sinNota ? null
            : <section className="fmr-cor-nota" aria-label="Valoración final">
              <h5>Nota final</h5>
              <p className="fmr-cor-nota-grande" aria-hidden="true">{(supportsFinal ? displayedFinal : data.activity.type === 'ASSIGNMENT' ? overall : calculated ?? '').replace('.', ',') || '—'}<small> / 10</small></p>
              {hasRubric ? <div className="fmr-cor-sugerencia">
                <span>Podés usar la nota ponderada o ingresar otra.</span>
                <button type="button" className={plano} disabled={!writable || suggested === null}
                  onClick={() => { if (suggested !== null) { setOverride(suggested); change(); } }}>Usar nota sugerida</button>
              </div> : null}
              {!hasRubric && data.activity.type !== 'ASSIGNMENT' ? <p>
                {calculated === null || calculated === undefined ? 'La nota por puntos aparece cuando se completan los puntajes.'
                  : `Nota calculada por puntos · ${calculated.replace('.', ',')} / 10`}
                {dirty ? ' Guardá para actualizar el cálculo.' : ''}
              </p> : null}
              {supportsFinal ? <label className="fmr-cor-campo fmr-cor-final">Tu nota · 0 a 10<input aria-label="Nota final" inputMode="decimal"
                disabled={!writable} aria-invalid={!!override && !validRubricScore(override) || undefined}
                value={displayedFinal.replace('.', ',')} placeholder="Pendiente"
                onChange={event => { setOverride(event.target.value.replace(',', '.')); change(); }}/></label>
                : data.activity.type === 'ASSIGNMENT' ? <label className="fmr-cor-campo fmr-cor-final">Calificación general · 0 a 10
                  <input aria-label="Calificación general" inputMode="decimal" placeholder="Pendiente" value={overall.replace('.', ',')}
                    disabled={!writable} onChange={e => { setOverall(e.target.value.replace(',', '.')); change(); }} />
                </label> : null}
              {supportsFinal && override !== null ? <div><p>Nota definida por vos.</p>
                <button type="button" className={plano} disabled={!writable} onClick={() => { setOverride(null); change(); }}>Usar nota calculada</button>
              </div> : null}
              {!!override && !validRubricScore(override) ? <p role="alert">Ingresá una nota de 0 a 10, con hasta dos decimales.</p> : null}
              <small>{data.grade.finalGrade === null ? 'Calificación pendiente de corrección manual' : `Nota guardada: ${data.grade.finalGrade.replace('.', ',')}`}</small>
            </section>}

          {data.grade.isPublished ? <BrujulaPublishedRubric snapshot={data.grade.rubricSnapshot} marks={data.grade.rubricMarks}/>
            : hasRubric ? <BrujulaRubricScoring criteria={criteria} marks={marks} disabled={!writable}
              onChange={(index, score) => { setMarks(previous => ({ ...previous, [index]: score })); change(); }}/> : null}

          </div>
          {data.grade.isPublished ? <PublishedGradeCorrection operations={corrections} roomId={roomId} attemptId={attemptId}
            onChanged={async () => { await load(); await onChanged(); }} /> : null}
        </aside>}
      </div>
      <footer className="fmr-cor-pie">
        {data.grade.isPublished ? <EstadoVista estado="consulta">Calificación publicada · solo consulta.</EstadoVista>
          : <p role="status">{saved ? 'Corrección privada guardada. No se ha publicado.'
            : dirty ? 'Hay cambios sin guardar.' : 'Corrección privada: el estudiante no ve esta calificación.'}</p>}
        <div className="fmr-res-acciones">
          {data.canSave ? <button type="button" className={claseBoton({})} disabled={busy || aiBusy || !validInputs || feedbackLength > 5000} onClick={() => void run(async () => {
            const next = await operations.save( { revision: data.revision, overallGrade: data.activity.type === 'ASSIGNMENT' && !sinNota ? overall || null : null,
              overallFeedback: storedFeedback, ...(hasRubric ? { rubricMarks: rubricInputs(criteria, marks) } : {}),
              ...(supportsFinal ? { finalGradeOverride: override || null } : {}), questions: data.activity.questions.map(q => ({ questionId: q.id, points: q.manual ? points[q.id] || null : null, feedback: comments[q.id] || null })) });
            restore(next); setSaved(true); await onChanged();
            avisar?.({ tipo: 'ok', titulo: 'Borrador guardado', texto: 'El estudiante todavía no ve esta corrección.' });
          })}>{busy ? 'Guardando…' : 'Guardar borrador'}</button> : null}
          {data.canSave ? <button type="button" className={claseBoton({ variante: 'primario' })} disabled={!canPublish} onClick={() => setConfirming(true)}>Publicar devolución</button> : null}
        </div>
      </footer>
      {guideOpen ? <Dialogo titulo="Consigna y objetivo de la actividad" onClose={() => setGuideOpen(false)}>
        {data.activity.objective ? <p className="fmr-h-multiline">{data.activity.objective}</p> : null}
        {data.activity.instructions ? <p className="fmr-h-multiline">{data.activity.instructions}</p> : null}
      </Dialogo> : null}
      {confirming && (sinNota || data.grade.finalGrade !== null) ? <Dialogo titulo="Así verá la devolución el estudiante" onClose={() => { if (!busy) setConfirming(false); }}>
        <section aria-label="Confirmar publicación de calificación" className="fmr-cor-confirmar">
          <FeedbackGrade grade={sinNota ? null : data.grade.finalGrade} title="Calificación"><p>Vista previa de la corrección guardada</p></FeedbackGrade>
          <FeedbackSections value={data.grade.overallFeedback} />
          <BrujulaPublishedRubric snapshot={data.grade.rubricSnapshot} marks={data.grade.rubricMarks}/>
          {savedNotes.length ? <section aria-label="Orientaciones por pregunta"><h5>Orientaciones por pregunta</h5><ol className="fmr-cor-notas">
            {savedNotes.map(note => <li key={note.id} value={note.number}><p className="fmr-h-multiline">{note.prompt}</p>
              <QuestionFeedback feedback={note.feedback}/></li>)}
          </ol></section> : null}
          {error ? aviso(error, 'error') : null}
          {aviso(sinNota ? 'Al publicar, el estudiante verá esta devolución. No lleva nota ni cuenta para promedios.'
            : 'Al publicar, el estudiante verá esta nota y devolución. La nota reemplaza la vigente de esta actividad, aunque sea menor.')}
          <div className="fmr-res-acciones"><button type="button" className={plano} disabled={busy} onClick={() => setConfirming(false)}>Cancelar publicación</button>
            <button type="button" className={claseBoton({ variante: 'primario' })} disabled={!canPublish} onClick={() => void run(async () => {
              const next = await publication.publish(data.revision);
              restore(next); await onChanged();
              avisar?.({ tipo: 'ok', titulo: 'Devolución publicada', texto: 'El estudiante ya puede verla.' });
            })}>Confirmar publicación</button></div>
        </section>
      </Dialogo> : null}
    </>}
    {leave ? <Dialogo titulo="Tenés cambios sin guardar" onClose={() => setLeave(null)}>
      <p>Podés volver a la corrección y guardar, o continuar y descartar los cambios.</p>
      <div className="fmr-res-acciones"><button type="button" className={plano} onClick={() => setLeave(null)}>Volver a la corrección</button>
        <button type="button" className={claseBoton({ variante: 'primario', tamano: 'ch' })} onClick={() => { setLeave(null); leave(); }}>Descartar cambios</button></div>
    </Dialogo> : null}
  </section>;
}
