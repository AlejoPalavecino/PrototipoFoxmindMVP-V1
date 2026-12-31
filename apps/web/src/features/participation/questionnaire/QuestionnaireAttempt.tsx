'use client';
import { readableLine } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { useEffect, useRef, useState } from 'react';
import type { AttemptEditor, AttemptSessionData } from '../../../../../../src/core/contracts/participation.ts';
import type { AttemptReadingOperations, QuestionnaireAttemptOperations } from '../model/participation-operations.ts';
import { QuestionnaireDraft } from './questionnaire-draft.ts';
import { BarraEscuchar, Boton, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import type { AttemptExitRef } from '../model/AttemptExitRef.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { AttemptAnswers } from '../review/AttemptAnswers.tsx';
import { AttemptReceipt } from '../receipts/AttemptReceipt.tsx';

const developmentLimit = 20_000;

export function QuestionnaireAttempt({
  operations,
  reading,
  data,
  editor,
  refresh,
  exitRef,
  onClose,
}: {
  operations: QuestionnaireAttemptOperations;
  reading: AttemptReadingOperations;
  data: AttemptSessionData;
  editor: AttemptEditor | null;
  refresh: () => Promise<void>;
  exitRef?: AttemptExitRef;
  onClose?: () => void;
}) {
  const [, render] = useState(0),
    [busy, setBusy] = useState(false);
  const [index, setIndex] = useState(0);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const focusQuestion = useRef(false);
  const operation = useRef(false);
  const [confirm, setConfirm] = useState<number | null>(null),
    [error, setError] = useState('');
  const [receipt, setReceipt] = useState<{
    submittedAt: string;
    submittedLate: boolean;
    appliedDeadlineAt: string | null;
  } | null>(null);
  const attempt = data.attempt!,
    questions = data.activity.questions;
  const editable =
    !receipt && !!editor && attempt.status === 'DRAFT' && data.canTransfer && editor.epoch === attempt.epoch;
  const [draft] = useState(
    () =>
      new QuestionnaireDraft({
        questionIds: questions.map(q => q.id!),
        answers: attempt.answers,
        revision: attempt.revision,
        changed: () => render(value => value + 1),
        save: async input => {
          try {
            return await operations.saveAnswer(input);
          } catch (e) {
            // A lost response may follow a committed save. Refresh only confirmed authority/CAS; retain dirty values for explicit retry.
            await refresh().catch(() => {});
            throw e;
          }
        },
      }),
  );
  useEffect(() => {
    draft.receive(attempt.revision, attempt.answers);
  }, [draft, attempt.revision, attempt.answers]);
  useEffect(() => {
    if (editable) draft.activate();
    else draft.invalidate();
    return () => draft.invalidate();
  }, [draft, editable]);
  useEffect(() => {
    if (!exitRef) return;
    exitRef.current = { dirty: editable && draft.dirty, busy, save: editable ? () => draft.flush() : undefined };
    return () => {
      exitRef.current = null;
    };
  });
  useEffect(() => {
    if (focusQuestion.current) {
      questionHeading.current?.focus();
      focusQuestion.current = false;
    }
  }, [index, confirm]);
  function goTo(next: number) {
    focusQuestion.current = next !== index || confirm !== null;
    setConfirm(null);
    setIndex(next);
  }
  async function run(action: () => Promise<void>) {
    if (operation.current) return;
    operation.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      operation.current = false;
      setBusy(false);
    }
  }
  const states = {
    pending: 'Cambios pendientes de guardar',
    saving: 'Guardando…',
    error: 'Error de guardado · cambios sin confirmar',
  };
  const answered = (question: (typeof questions)[number]) => {
    const answer = draft.get(question.id!).value;
    return question.type === 'DEVELOPMENT' ? !!answer.text.trim() : answer.optionIds.length > 0;
  };
  const count = questions.filter(answered).length;
  const question = questions[index];
  const entry = question ? draft.get(question.id!) : null;
  const retryingSave = Boolean(draft.error);
  const submitted = attempt.status === 'SUBMITTED' || receipt !== null;
  const respuesta = (item: (typeof questions)[number]) => {
    const { text, optionIds } = draft.get(item.id!).value;
    return item.type === 'DEVELOPMENT' ? text.trim() : item.options.filter(option => optionIds.includes(option.id!)).map(option => readableLine(option.text)).join(' · ');
  };
  if (submitted)
    return (
      <div className="fmr-res-recibo">
        <AttemptReceipt
          delivery={receipt ?? attempt}
          title={data.activity.title}
          zone={data.activity.zone}
          number={attempt.number}
          content={`${count} ${count === 1 ? 'respuesta' : 'respuestas'}`}
        />
        <div className="fmr-res-acciones">
          <AttemptAnswers
            operations={reading}
            data={{
              ...data,
              attempt: {
                ...attempt,
                answers: questions.map(question => ({
                  ...draft.get(question.id!).value,
                  savedAt:
                    receipt?.submittedAt ??
                    attempt.submittedAt ??
                    attempt.answers.find(answer => answer.questionId === question.id)?.savedAt ??
                    '',
                })),
              },
            }}
          />
          {onClose ? (
            <Boton variante="primario" onClick={onClose}>Volver a Actividades</Boton>
          ) : null}
        </div>
      </div>
    );
  return (
    <section className="fmr-res-cuestionario" aria-label="Respuestas y entrega">
      {error || draft.error ? (
        <Nota tono="error">
          {error || draft.error}{' '}
          Tus respuestas siguen en pantalla. Podés reintentar el guardado.
        </Nota>
      ) : null}
      {editable ? (
        <div className="fmr-res-salir">
          <Boton tamano="ch" disabled={busy}
            onClick={() =>
              void run(async () => {
                await draft.flush();
                if (!retryingSave) onClose?.();
              })
            }
          >
            {retryingSave ? 'Reintentar guardado' : onClose ? 'Guardar y salir' : 'Guardar borrador'}
          </Boton>
          <p className="fmr-res-estado" role="status" data-error={!!draft.error || undefined}>
            <FoxmindIcon name={draft.error ? 'warning' : draft.dirty || draft.saving ? 'clock' : 'check'} />
            {draft.error
              ? states.error
              : draft.saving
                ? states.saving
                : draft.dirty
                  ? states.pending
                  : 'Tus respuestas se guardan solas'}
          </p>
        </div>
      ) : null}
      {questions.length ? (
        <nav className="fmr-res-navegar" aria-label="Preguntas">
          <ol>{questions.map((item, position) => (
            <li key={item.id}>
              <button type="button" disabled={busy} aria-current={confirm === null && position === index ? 'step' : undefined}
                aria-label={`Pregunta ${position + 1}, ${answered(item) ? 'respondida' : 'sin responder'}`}
                data-answered={answered(item) || undefined} onClick={() => goTo(position)}>{position + 1}</button>
            </li>
          ))}</ol>
          <p className="fmr-solo-lector" role="status">{count} de {questions.length} respondidas</p>
        </nav>
      ) : null}
      {confirm !== null && editable ? revision(confirm) : pregunta()}
    </section>
  );
  /** Repaso de todas las respuestas antes del envío: la entrega se confirma acá, una sola vez. */
  function revision(faltan: number) {
    return (
      <section className="fmr-res-pregunta" aria-label="Confirmar entrega de respuestas">
        <h2 ref={questionHeading} tabIndex={-1}>Revisá antes de entregar</h2>
        {faltan > 0 ? (
          <Nota tono="aviso">
            {`Quedan ${faltan} ${faltan === 1 ? 'pregunta sin responder' : 'preguntas sin responder'}. Las respuestas vacías recibirán cero puntos.`}
          </Nota>
        ) : <p>Respondiste todas las preguntas. Después de entregar no vas a poder cambiarlas.</p>}
        <ol className="fmr-res-repaso">{questions.map((item, position) => (
          <li key={item.id}>
            <button type="button" disabled={busy} data-answered={answered(item) || undefined}
              onClick={() => goTo(position)}>
              <span aria-hidden="true">{position + 1}</span>
              <span>
                <span className="fmr-solo-lector">{`Editar la respuesta de la pregunta ${position + 1}: `}</span>
                <strong>{readableLine(item.prompt)}</strong><small className="fmr-multilinea">{respuesta(item) || 'Sin responder'}</small>
              </span>
              <FoxmindIcon name="edit" />
            </button>
          </li>
        ))}</ol>
        <p className="fmr-ayuda">Al confirmar, tu docente recibe las respuestas y el intento queda para consultar.</p>
        <footer className="fmr-res-pie">
          <Boton disabled={busy} onClick={() => goTo(index)}>Volver a editar</Boton>
          <Boton variante="primario" tamano="gr" disabled={busy || draft.dirty || draft.saving}
            onClick={() =>
              void run(async () => {
                await draft.flush();
                const result = await operations.submitAnswers(draft.revision, faltan > 0);
                draft.invalidate();
                setReceipt(result);
                setConfirm(null);
                await refresh();
              })
            }
          >
            Entregar {data.activity.type === 'EVALUATION' ? 'evaluación' : 'cuestionario'}
            {faltan > 0 ? <span className="fmr-solo-lector"> con preguntas sin responder</span> : null}
          </Boton>
        </footer>
      </section>
    );
  }
  function pregunta() {
    if (!question || !entry) return <Nota tono="neutro">Esta actividad todavía no tiene preguntas.</Nota>;
    const ultima = index === questions.length - 1;
    return (
      <article className="fmr-res-pregunta" aria-label={`Pregunta ${index + 1}`} data-lectura="">
          <div className="fmr-res-posicion">
            <span>
              Pregunta {index + 1} de {questions.length}
            </span>
            <small>
              {
                {
                  DEVELOPMENT: 'Con tus palabras',
                  SINGLE_CHOICE: 'Elegí una respuesta',
                  MULTIPLE_CHOICE: 'Elegí una o más',
                }[question.type]
              }
            </small>
          </div>
          <h2 ref={questionHeading} tabIndex={-1} data-leer="">
            {readableLine(question.prompt)}
          </h2>
          <BarraEscuchar key={question.id ?? index} que="la pregunta" />
          <fieldset disabled={!editable || busy}>
            <legend className="fmr-solo-lector">Respuesta a la pregunta {index + 1}</legend>
            {question.type === 'DEVELOPMENT' ? (
              <label>
                Tu respuesta
                <textarea
                  aria-label={`Respuesta a la pregunta ${index + 1}`}
                  rows={5}
                  placeholder="Escribí tu respuesta…"
                  value={entry.value.text}
                  onChange={event => {
                    const characters = [...event.target.value];
                    if (characters.length > developmentLimit) {
                      setError('La respuesta admite hasta 20.000 caracteres.');
                      return;
                    }
                    draft.edit({ ...entry.value, text: event.target.value });
                    setError('');
                    setConfirm(null);
                  }}
                />
              </label>
            ) : (
              <>
                <div className="fmr-res-opciones" data-leer="">{question.options.map((option, position) => (
                  <label key={option.id} className="fmr-res-opcion">
                    <input
                      type={question.type === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'}
                      name={`question-${question.id}`}
                      value={option.id}
                      checked={entry.value.optionIds.includes(option.id!)}
                      onChange={e => {
                        const optionIds =
                          question.type === 'SINGLE_CHOICE'
                            ? [option.id!]
                            : e.target.checked
                              ? [...entry.value.optionIds, option.id!]
                              : entry.value.optionIds.filter(id => id !== option.id);
                        draft.edit({ ...entry.value, optionIds });
                        setConfirm(null);
                      }}
                    />
                    <b aria-hidden="true">{String.fromCharCode(65 + position)}</b>
                    <span>{readableLine(option.text)}</span>
                  </label>
                ))}</div>
                {editable && entry.value.optionIds.length ? (
                  <Boton variante="plano" tamano="ch" onClick={() => { draft.edit({ ...entry.value, optionIds: [] }); setConfirm(null); }}>Limpiar selección</Boton>
                ) : null}
              </>
            )}
          </fieldset>
          {editable ? (
            <footer className="fmr-res-pie">
              {index > 0 ? <Boton disabled={busy} onClick={() => goTo(index - 1)}><FoxmindIcon name="arrow-left" />Anterior</Boton> : null}
              <Boton variante={ultima ? 'primario' : 'plano'} disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await draft.flush();
                    focusQuestion.current = true;
                    setConfirm(questions.filter(item => !answered(item)).length);
                  })
                }
              >
                Revisar respuestas
              </Boton>
              {ultima ? null : <Boton disabled={busy} onClick={() => goTo(index + 1)}>
                {answered(question) ? 'Siguiente' : 'Saltar por ahora'}<FoxmindIcon name="arrow-right" /></Boton>}
            </footer>
          ) : null}
        </article>
    );
  }
}
