'use client';
import { readableLine } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { ActivityQuestion, ActivityType, GradingMode } from '../../../../../../src/core/contracts/activities.ts';
import type { EvaluationRubric as Rubric } from '../../../../../../src/core/domain/grading/evaluation-rubric.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, ConsignaLegible, Dialogo, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { EvaluationRubric } from './EvaluationRubric.tsx';

const puntaje = (points: string) => `${points.replace('.', ',')} ${Number(points) === 1 ? 'punto' : 'puntos'}`;

/** Vista previa (7a.3b): lo que va a recibir el grupo y, aparte, la clave que sólo ve el docente. */
export function VistaPrevia({ title, objective, instructions, teacherComment, type, questions, rubric, gradingMode, archivos = [], onClose }: {
  title: string; objective: string; instructions: string; teacherComment: string; type: ActivityType;
  questions: ActivityQuestion[]; rubric: Rubric; gradingMode: GradingMode; archivos?: readonly { id: string; name: string }[]; onClose: () => void;
}) {
  return (
    <Dialogo ancho titulo="Así la va a ver tu grupo" onClose={onClose} pie={<Boton variante="primario" onClick={onClose}>Listo</Boton>}>
      <section className="fmr-crear-hoja" aria-label="Revisión del borrador">
        <h3>{title || 'Borrador sin título'}</h3>
        {objective ? <p className="fmr-pozo"><strong>Objetivo.</strong> {objective}</p> : null}
        {instructions ? <ConsignaLegible texto={instructions} /> : !archivos.length ? <p className="fmr-crear-multi">Sin consignas escritas.</p> : null}
        {archivos.map(archivo => <p key={archivo.id} className="fmr-pozo"><FoxmindIcon name="file-text" /> {archivo.name}</p>)}
        {teacherComment ? <><h4>Comentario para el aula</h4><p className="fmr-crear-multi">{teacherComment}</p></> : null}
        {type !== 'ASSIGNMENT' && questions.length ? (
          <><h4>Preguntas</h4><ol className="fmr-pasos">{questions.map((question, index) => (
            <li key={question.id ?? index}>
              <p className="fmr-crear-multi">{readableLine(question.prompt)}</p>
              <small>{puntaje(question.points)}</small>
              {question.options.length ? <ul>{question.options.map((option, position) => <li key={option.id ?? position}>{readableLine(option.text)}</li>)}</ul> : null}
            </li>
          ))}</ol></>
        ) : null}
        <h4>Cómo se evalúa</h4>
        {gradingMode === 'RUBRIC' ? <EvaluationRubric criteria={rubric} />
          : <p>{gradingMode === 'UNGRADED' ? 'Sin nota: tu docente registra la entrega y te deja una devolución.' : 'Con una nota y un comentario de tu docente.'}</p>}
      </section>
      {type !== 'ASSIGNMENT' && questions.length ? (
        <section className="fmr-crear-clave" aria-label="Preguntas y clave docente">
          <h3>Preguntas y clave docente</h3>
          <small>Las respuestas correctas solo están visibles para vos.</small>
          <ol>{questions.map((question, index) => (
            <li key={index}>
              <strong>{readableLine(question.prompt)}</strong>
              <p>{puntaje(question.points)}</p>
              <ul>{question.options.map((option, position) => <li key={position}>{readableLine(option.text)}{option.correct ? <b> · Correcta</b> : null}</li>)}</ul>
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
    <Dialogo titulo="Publicar actividad" onClose={() => { if (!busy) onCancel(); }} pie={<>
      <Boton disabled={busy} onClick={onCancel}>Volver a revisar</Boton>
      <Boton variante="primario" ocupado={busy} disabled={locked} onClick={onConfirm}>Publicar actividad</Boton>
    </>}>
      <p><strong>{title}</strong> quedará disponible para estudiantes de {room}.</p>
      {error ? <Nota tono="error">{error}</Nota> : null}
    </Dialogo>
  );
}

export function SalirDelEditor({ busy, archived, error, onStay, onDiscard, onSave }: {
  busy: boolean; archived: boolean; error: string; onStay: () => void; onDiscard: () => void; onSave: () => void;
}) {
  return (
    <Dialogo titulo="Salir del editor" onClose={() => { if (!busy) onStay(); }} pie={<>
      <Boton variante="plano" disabled={busy} onClick={onDiscard}>Descartar cambios</Boton>
      <Boton disabled={busy} onClick={onStay}>Seguir editando</Boton>
      {!archived ? <Boton variante="primario" ocupado={busy} onClick={onSave}>Guardar y salir</Boton> : null}
    </>}>
      <p>Hay cambios sin guardar. Podés seguir editando, guardarlos o salir y descartarlos.</p>
      {error ? <Nota tono="error">{error}</Nota> : null}
    </Dialogo>
  );
}
