'use client';
import { readableLine } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { useEffect, useRef, useState } from 'react';
import type { GradingEditingOperations, GradingPublicationOperations, GradingAiReviewOperations, GradeCorrectionsOperations } from '../model/grading-operations.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Avatar, Boton, ConsignaLegible, Dialogo, EstadoVista, Nota, useAvisosSiHay } from '../../../../../shared-ui/rediseno/index.ts';
import { PublishedGradeCorrection } from '../publication/PublishedGradeCorrection.tsx';
import { CorregirConFoxy } from '../ai-review/CorregirConFoxy.tsx';
import { BrujulaRubricScoring, BrujulaPublishedRubric, liveRubricSuggestion, rubricInputs, validRubricScore } from '../ui/brujula-grading-rubric.tsx';

import { FeedbackGrade, FeedbackSections, QuestionFeedback } from '../ui/FeedbackDisplay.tsx';
import { feedbackSections, serializeFeedback } from '../ui/overall-feedback.ts';
import { tarjetaNota } from './tarjeta-nota.tsx';
import { trabajoEntregado } from './trabajo-entregado.tsx';
import { useGradingDraft } from './use-grading-draft.ts';
import { useGradingPersistence } from './use-grading-persistence.ts';

const aviso = (texto: string, tipo?: 'error' | 'aviso') => <Nota tono={tipo ?? 'neutro'}>{texto}</Nota>;

/** El comentario general va primero y grande; las secciones optativas, debajo. */
const camposDevolucion = [...feedbackSections].sort(([a], [b]) => Number(b === 'general') - Number(a === 'general'));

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
  const [guideOpen, setGuideOpen] = useState(false), [archivo, setArchivo] = useState<string | null>(null);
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

  return <section className="fmr-corregir" aria-label="Corrección privada del intento">
    <div className="fmr-act-vueltas"><Boton tamano="ch" disabled={!canNavigate} onClick={() => leaveEditor(onClose)}><FoxmindIcon name="arrow-left"/>Volver a las entregas</Boton></div>
    <header className="fmr-cor-cab">
      {data ? <div className="fmr-cor-persona"><Avatar tamano="gr" nombres={[data.attempt.firstName, data.attempt.lastName]} />
        <div><h1 ref={heading} tabIndex={-1}><span className="fmr-solo-lector">Entrega de </span>{data.attempt.firstName} {data.attempt.lastName}</h1>
          <p>{data.activity.title}{data.attempt.number > 1 ? ` · Intento ${data.attempt.number}` : ''}{submittedAt ? <> · entregó el <time dateTime={submittedAt}>{new Date(submittedAt).toLocaleString('es-AR', {
            timeZone: data.activity.zone, hourCycle: 'h23', dateStyle: 'medium', timeStyle: 'short',
          })}</time></> : null} {data.attempt.submittedLate ? <span className="fmr-act-etq" data-tono="aviso">Fuera de plazo</span> : null}
            {data.grade.isPublished ? <span className="fmr-act-etq" data-tono="ok"><i/>Publicada</span> : null}</p></div>
      </div> : <h1>Corregir entrega</h1>}
      {posicion || onPrevious || onNext ? <nav className="fmr-cor-pasar" aria-label="Navegar entre entregas">
        {posicion ? <span className="fmr-cor-contador">Entrega {posicion.actual} de {posicion.total}</span> : null}
        {onPrevious ? <Boton variante="plano" tamano="ch" disabled={!canNavigate} onClick={() => leaveEditor(onPrevious)}><FoxmindIcon name="arrow-left"/>Anterior</Boton> : null}
        {onNext ? <Boton tamano="ch" disabled={!canNavigate} onClick={() => leaveEditor(onNext)}>Siguiente<FoxmindIcon name="arrow-right"/></Boton> : null}
      </nav> : null}
    </header>
    {error && !confirming ? aviso(`${error} Tus cambios no se guardaron. Revisá los datos o recargá la corrección.`, 'error') : null}
    {!data ? error ? <Boton disabled={busy} onClick={() => void run(() => load())}>Recargar corrección</Boton> : aviso('Cargando corrección…') : <>
      {data.archived ? <EstadoVista estado="archivada">Aula archivada · la corrección es de solo consulta.</EstadoVista> : null}
      {sinNota ? aviso('Esta actividad es sin nota: la entrega recibe sólo una devolución escrita.') : null}
      <div className="fmr-cor-columnas">
        <div className="fmr-cor-izquierda">
        <section className="fmr-act-tarjeta fmr-cor-trabajo" aria-label="Trabajo entregado">
          {trabajoEntregado({ data, fileUrl: operations.fileUrl, elegido: archivo, onElegir: setArchivo })}
          {data.activity.questions.length ? <nav className="fmr-res-navegar" aria-label="Respuestas del estudiante"><ol>
            {data.activity.questions.map((question, index) => <li key={question.id}><button type="button"
              aria-label={`Pregunta ${index + 1}`} aria-current={index === questionIndex ? 'step' : undefined}
              onClick={() => setQuestionIndex(index)}>{index + 1}</button></li>)}
          </ol></nav> : null}
          {activeQuestion ? <article className="fmr-cor-pregunta" key={activeQuestion.id}>
            <small>Pregunta {questionIndex + 1} de {data.activity.questions.length} · {activeQuestion.points.replace('.', ',')} puntos disponibles</small>
            <h2 className="fmr-multilinea">{readableLine(activeQuestion.prompt)}</h2>
            <div className="fmr-cor-respuesta"><small>Respuesta del estudiante</small>
              {activeQuestion.type === 'DEVELOPMENT' ? <p className="fmr-multilinea">{activeQuestion.answer.text || 'Sin respuesta'}</p>
                : <ul>{activeQuestion.options.map(option => <li key={option.id} data-correct={option.correct || undefined} data-elegida={activeQuestion.answer.optionIds.includes(option.id) || undefined}>
                  <FoxmindIcon name={option.correct ? 'check' : activeQuestion.answer.optionIds.includes(option.id) ? 'close' : 'minus'}/>
                  <span>{readableLine(option.text)}{activeQuestion.answer.optionIds.includes(option.id) ? ' · Seleccionada' : ''}{option.correct ? ' · Clave correcta' : ''}</span></li>)}</ul>}
            </div>
            {activeQuestion.manual ? <label className="fmr-cor-campo">Puntos de la pregunta {questionIndex + 1}
              <input aria-label={`Puntos de la pregunta ${questionIndex + 1}`} inputMode="decimal" placeholder="Pendiente"
                value={(points[activeQuestion.id] ?? '').replace('.', ',')} disabled={!writable}
                onChange={e => { setPoints(previous => ({ ...previous, [activeQuestion.id]: e.target.value.replace(',', '.') })); change(); }} />
            </label> : <p>Puntos automáticos: {activeQuestion.earned
              ? activeQuestion.earned.denominator === '1' ? activeQuestion.earned.numerator : `${activeQuestion.earned.numerator}/${activeQuestion.earned.denominator}`
              : 'Pendiente'}</p>}
            {data.grade.isPublished ? activeQuestion.feedback ? <QuestionFeedback feedback={activeQuestion.feedback} /> : null
              : <label className="fmr-cor-campo">Devolución de la pregunta {questionIndex + 1}<textarea aria-label={`Devolución de la pregunta ${questionIndex + 1}`}
                  maxLength={5000} value={comments[activeQuestion.id] ?? ''} disabled={!writable}
                  onChange={e => { setComments(previous => ({ ...previous, [activeQuestion.id]: e.target.value })); change(); }} /></label>}
          </article> : null}
          {data.activity.objective || data.activity.instructions ? <button type="button" className="fmr-enlace"
            aria-haspopup="dialog" onClick={() => setGuideOpen(true)}>Consigna y objetivo de la actividad</button> : null}
        </section>
        <section className="fmr-act-tarjeta fmr-cor-devolucion" aria-label="Devolución para el estudiante">
          <div><h2>Devolución para {data.attempt.firstName}</h2>
            {data.grade.isPublished ? null : <p className="fmr-ayuda">{data.attempt.firstName} la lee {sinNota ? '' : 'junto con la nota '}cuando publiques.</p>}</div>
          {data.grade.isPublished ? <FeedbackSections value={data.grade.overallFeedback} /> : <>
            {camposDevolucion.map(([key, label]) => <label key={key} className="fmr-cor-campo" data-principal={key === 'general' || undefined}>
              {key === 'general' ? general : label}
              <textarea rows={2} aria-label={key === 'general' ? general : label} placeholder={key === 'general' ? 'Qué hizo bien y qué puede mejorar.' : undefined}
                value={feedback[key]} disabled={!writable} aria-describedby={feedbackLength > 5000 ? 'grading-feedback-limit grading-feedback-error' : 'grading-feedback-limit'}
                aria-invalid={feedbackLength > 5000 || undefined}
                onChange={e => { setFeedback(previous => ({ ...previous, [key]: e.target.value })); change(); }} />
            </label>)}
            <small id="grading-feedback-limit" className="fmr-ayuda">{feedbackLength} de 5000 caracteres, con las secciones</small>
            {feedbackLength > 5000 ? <Nota tono="error" id="grading-feedback-error">Acortá la devolución antes de guardar. Se cuentan los títulos de las secciones.</Nota> : null}
          </>}
        </section>
        </div>

        {sinNota && !data.grade.isPublished ? null : <aside className="fmr-cor-lado" aria-label="Corrección y devolución">
          {aiAvailable && data.canSave && !sinNota && !data.grade.isPublished ? <CorregirConFoxy operations={aiReview} revision={data.revision}
            criteria={criteria} studentName={data.attempt.firstName} dirty={dirty} disabled={busy}
            onBusyChange={setAiBusy} onApplied={async () => { await load(); setSaved(true); await onChanged(); }} /> : null}

          {data.grade.isPublished ? <FeedbackGrade grade={data.grade.finalGrade} title="Calificación publicada" /> : sinNota ? null
            : tarjetaNota({ data, supportsFinal, hasRubric, override, overall, calculated, suggested, writable, dirty,
              onOverride: valor => { setOverride(valor); change(); }, onOverall: valor => { setOverall(valor); change(); } })}
          {data.grade.isPublished ? <BrujulaPublishedRubric snapshot={data.grade.rubricSnapshot} marks={data.grade.rubricMarks}/>
            : hasRubric ? <BrujulaRubricScoring criteria={criteria} marks={marks} disabled={!writable}
              onChange={(index, score) => { setMarks(previous => ({ ...previous, [index]: score })); change(); }}/> : null}
          {data.grade.isPublished ? <PublishedGradeCorrection operations={corrections} roomId={roomId} attemptId={attemptId}
            onChanged={async () => { await load(); await onChanged(); }} /> : null}
        </aside>}
      </div>
      <footer className="fmr-cor-pie">
        {data.grade.isPublished ? <EstadoVista estado="consulta">Calificación publicada · solo consulta.</EstadoVista>
          : <p role="status"><FoxmindIcon name="lock"/>{saved ? 'Corrección guardada. Todavía no se publicó.'
            : dirty ? 'Hay cambios sin guardar.' : 'Lo que cargues es privado hasta que publiques.'}</p>}
        <div className="fmr-res-acciones">
          {data.canSave ? <Boton tamano="gr" disabled={busy || aiBusy || !validInputs || feedbackLength > 5000} onClick={() => void run(async () => {
            const next = await operations.save( { revision: data.revision, overallGrade: data.activity.type === 'ASSIGNMENT' && !sinNota ? overall || null : null,
              overallFeedback: storedFeedback, ...(hasRubric ? { rubricMarks: rubricInputs(criteria, marks) } : {}),
              ...(supportsFinal ? { finalGradeOverride: override || null } : {}), questions: data.activity.questions.map(q => ({ questionId: q.id, points: q.manual ? points[q.id] || null : null, feedback: comments[q.id] || null })) });
            restore(next); setSaved(true); await onChanged();
            avisar?.({ tipo: 'ok', titulo: 'Borrador guardado', texto: 'El estudiante todavía no ve esta corrección.' });
          })}>{busy ? 'Guardando…' : 'Guardar borrador'}</Boton> : null}
          {data.canSave ? <Boton variante="primario" tamano="gr" disabled={!canPublish} onClick={() => setConfirming(true)}>Publicar devolución</Boton> : null}
        </div>
      </footer>
      <div className="fmr-cor-acciones" role="group" aria-label="Acciones de la corrección">
        <Boton variante="plano" tamano="ch" disabled={busy || aiBusy} onClick={() => leaveEditor(() => void run(() => load()))}><FoxmindIcon name="refresh"/>Recargar corrección</Boton>
        {onReopen ? <Boton variante="plano" tamano="ch" disabled={!canNavigate} onClick={() => leaveEditor(onReopen)}>Habilitar otro intento</Boton> : null}
        {onHistory ? <Boton variante="plano" tamano="ch" disabled={!canNavigate} onClick={() => leaveEditor(onHistory)}>Ver intentos de este estudiante</Boton> : null}
      </div>
      {guideOpen ? <Dialogo titulo="Consigna y objetivo de la actividad" onClose={() => setGuideOpen(false)}
        pie={<Boton variante="primario" onClick={() => setGuideOpen(false)}>Listo</Boton>}>
        {data.activity.objective ? <p className="fmr-multilinea">{data.activity.objective}</p> : null}
        {data.activity.instructions ? <ConsignaLegible texto={data.activity.instructions} /> : null}
      </Dialogo> : null}
      {confirming && (sinNota || data.grade.finalGrade !== null) ? <Dialogo titulo="Así verá la devolución el estudiante" onClose={() => { if (!busy) setConfirming(false); }} pie={<>
        <Boton disabled={busy} onClick={() => setConfirming(false)}>Cancelar publicación</Boton>
        <Boton variante="primario" disabled={!canPublish} onClick={() => void run(async () => {
          const next = await publication.publish(data.revision);
          restore(next); await onChanged();
          avisar?.({ tipo: 'ok', titulo: 'Devolución publicada', texto: 'El estudiante ya puede verla.' });
        })}>Confirmar publicación</Boton></>}>
        <section aria-label="Confirmar publicación de calificación" className="fmr-cor-confirmar">
          <FeedbackGrade grade={sinNota ? null : data.grade.finalGrade} title="Calificación" detalle="Vista previa de la corrección guardada" />
          <FeedbackSections value={data.grade.overallFeedback} />
          <BrujulaPublishedRubric snapshot={data.grade.rubricSnapshot} marks={data.grade.rubricMarks}/>
          {savedNotes.length ? <section aria-label="Orientaciones por pregunta"><h5>Orientaciones por pregunta</h5><ol className="fmr-cor-notas">
            {savedNotes.map(note => <li key={note.id} value={note.number}><p className="fmr-multilinea">{readableLine(note.prompt)}</p>
              <QuestionFeedback feedback={note.feedback}/></li>)}
          </ol></section> : null}
          {error ? aviso(error, 'error') : null}
          {aviso(sinNota ? 'Al publicar, el estudiante verá esta devolución. No lleva nota ni cuenta para promedios.'
            : 'Al publicar, el estudiante verá esta nota y devolución. La nota reemplaza la vigente de esta actividad, aunque sea menor.')}
        </section>
      </Dialogo> : null}
    </>}
    {leave ? <Dialogo titulo="Tenés cambios sin guardar" onClose={() => setLeave(null)} pie={<>
      <Boton onClick={() => setLeave(null)}>Volver a la corrección</Boton>
      <Boton variante="primario" onClick={() => { setLeave(null); leave(); }}>Descartar cambios</Boton></>}>
      <p>Podés volver a la corrección y guardar, o continuar y descartar los cambios.</p>
    </Dialogo> : null}
  </section>;
}
