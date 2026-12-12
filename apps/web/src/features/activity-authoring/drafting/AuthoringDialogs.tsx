'use client';
import type { ActivityQuestion, ActivityType, GradingMode } from '../../../../../../src/core/contracts/activities.ts';
import type { EvaluationRubric as Rubric } from '../../../../../../src/core/domain/grading/evaluation-rubric.ts';
import { Boton, Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import { EvaluationRubric } from './EvaluationRubric.tsx';
import { gradingModeLabels } from './GradingModeChoice.tsx';

/** Vista previa (7a.3b): lo que va a recibir el grupo y, aparte, la clave que sólo ve el docente. */
export function VistaPrevia({ title, objective, instructions, teacherComment, type, questions, rubric, gradingMode, onClose }: {
  title: string; objective: string; instructions: string; teacherComment: string; type: ActivityType;
  questions: ActivityQuestion[]; rubric: Rubric; gradingMode: GradingMode; onClose: () => void;
}) {
  return (
    <Dialogo titulo="Así la va a ver tu grupo" onClose={onClose} pie={<Boton variante="primario" onClick={onClose}>Listo</Boton>}>
      <section className="fmr-crear-hoja" aria-label="Revisión del borrador">
        <h3>{title || 'Borrador sin título'}</h3>
        {objective ? <p><strong>Objetivo.</strong> {objective}</p> : null}
        <h4>Qué tenés que hacer</h4>
        <p className="fmr-crear-multi">{instructions || 'Sin consignas escritas.'}</p>
        {teacherComment ? <><h4>Comentario para el aula</h4><p className="fmr-crear-multi">{teacherComment}</p></> : null}
        {type !== 'ASSIGNMENT' && questions.length ? (
          <><h4>Preguntas</h4><ol>{questions.map((question, index) => (
            <li key={question.id ?? index}>
              <p className="fmr-crear-multi">{question.prompt}</p>
              {question.options.length ? <ul>{question.options.map((option, position) => <li key={option.id ?? position}>{option.text}</li>)}</ul> : null}
            </li>
          ))}</ol></>
        ) : null}
        <h4>Cómo se evalúa</h4>
        {gradingMode === 'RUBRIC' ? <EvaluationRubric criteria={rubric} />
          : <p>{gradingMode === 'UNGRADED' ? 'Sin nota: tu docente registra la entrega y te deja una devolución.' : `${gradingModeLabels.GRADE}.`}</p>}
      </section>
      {type !== 'ASSIGNMENT' && questions.length ? (
        <section className="fmr-crear-clave" aria-label="Preguntas y clave docente">
          <h3>Preguntas y clave docente</h3>
          <small>Las respuestas correctas solo están visibles para vos.</small>
          <ol>{questions.map((question, index) => (
            <li key={index}>
              <strong>{question.prompt}</strong>
              <p>{question.points} puntos</p>
              <ul>{question.options.map((option, position) => <li key={position}>{option.text}{option.correct ? <b> · Correcta</b> : null}</li>)}</ul>
            </li>
          ))}</ol>
        </section>
      ) : null}
    </Dialogo>
  );
}

export function ConfirmarPublicacion({ title, room, busy, locked, error, onCancel, onConfirm }: {
  title: string; room: string; busy: boolean; locked: boolean; error: string; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <Dialogo titulo="Confirmá la publicación" onClose={() => { if (!busy) onCancel(); }} pie={<>
      <Boton disabled={busy} onClick={onCancel}>Volver a revisar</Boton>
      <Boton variante="primario" ocupado={busy} disabled={locked} onClick={onConfirm}>Asignar al aula</Boton>
    </>}>
      <p><strong>{title}</strong> quedará disponible para estudiantes de {room}.</p>
      {error ? <p className="fmr-falla" role="alert">{error}</p> : null}
    </Dialogo>
  );
}

export function SalirDelEditor({ busy, archived, error, onStay, onDiscard, onSave }: {
  busy: boolean; archived: boolean; error: string; onStay: () => void; onDiscard: () => void; onSave: () => void;
}) {
  return (
    <Dialogo titulo="Salir del editor" onClose={() => { if (!busy) onStay(); }} pie={<>
      <Boton disabled={busy} onClick={onStay}>Seguir editando</Boton>
      <Boton disabled={busy} onClick={onDiscard}>Descartar cambios</Boton>
      {!archived ? <Boton variante="primario" ocupado={busy} onClick={onSave}>Guardar y salir</Boton> : null}
    </>}>
      <p>Hay cambios sin guardar. Podés seguir editando, guardarlos o salir y descartarlos.</p>
      {error ? <p className="fmr-falla" role="alert">{error}</p> : null}
    </Dialogo>
  );
}
