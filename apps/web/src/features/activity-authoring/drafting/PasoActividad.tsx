'use client';
import type { ActivityData } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import { ActivityAssignment, ActivityTypeChoice } from './activity-Assignment.tsx';
import { QuestionsWorkspace } from './QuestionsWorkspace.tsx';
import type { useActivityDraft } from './use-activity-draft.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

type Campos = ReturnType<typeof useActivityDraft>;

/** Paso 1 de «Crear a mano» (7a.3b): tipo, título, objetivo, consignas o preguntas, temas y materiales. */
export function PasoActividad({ campos, activity, room, materials, hidden, busy, locked, persisted, questionIndex, selectQuestion, mark, onIdea }: {
  campos: Campos;
  activity: ActivityData['activity'];
  room: Detail;
  materials: Material[];
  hidden: boolean;
  busy: boolean;
  locked: boolean;
  persisted: boolean;
  questionIndex: number;
  selectQuestion: (index: number) => void;
  mark: () => void;
  onIdea: () => void;
}) {
  const { title, setTitle, objective, setObjective, instructions, setInstructions, teacherComment, setTeacherComment,
    draftType, setDraftType, typeChosen, setTypeChosen, setRequired, questions, setQuestions, scope, setScope,
    materialIds, setMaterialIds } = campos;
  const disponibles = materials.filter(m => !m.deleted && m.ready && (!m.supersededBy || materialIds.includes(m.id)));
  return (
    <div className="fmr-crear-paso" hidden={hidden}>
      <section className="fmr-crear-pieza">
        <ActivityTypeChoice
          value={typeChosen ? draftType : ''}
          disabled={persisted || busy || room.archived}
          update={type => {
            setTypeChosen(true);
            setDraftType(type);
            if (type === 'ASSIGNMENT') setRequired(true);
            mark();
          }}
        />
      </section>
      <fieldset className="fmr-crear-tarjeta fmr-crear-campos" disabled={busy || room.archived} aria-label="Consigna">
        <label className="fmr-campo">
          Título
          <input className="fmr-entrada fmr-crear-titulo" aria-label="Título de la actividad" placeholder="Cómo se llama la actividad"
            maxLength={200} value={title} onChange={e => setTitle(e.target.value)} />
        </label>
        <label className="fmr-campo">
          Objetivo de aprendizaje
          <textarea className="fmr-entrada" name="objective" disabled={locked} maxLength={1400} rows={2}
            placeholder="Qué van a poder hacer al terminar" value={objective} onChange={e => setObjective(e.target.value)} />
        </label>
        <label className="fmr-campo">
          Consignas
          <textarea className="fmr-entrada" disabled={locked} maxLength={5000} rows={draftType === 'ASSIGNMENT' ? 7 : 4}
            placeholder={draftType === 'ASSIGNMENT' ? 'Explicá qué tienen que hacer y qué esperás que entreguen.' : 'Lo que vale para todas las preguntas.'}
            value={instructions} onChange={e => setInstructions(e.target.value)} />
        </label>
        {activity.teacherBrief ? (
          <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })} aria-haspopup="dialog" onClick={onIdea}>
            Consultar idea privada para Foxy
          </button>
        ) : null}
      </fieldset>
      {draftType !== 'ASSIGNMENT' ? (
        <section className="fmr-crear-tarjeta" aria-labelledby="crear-preguntas">
          <h2 className="fmr-crear-sec" id="crear-preguntas">Preguntas</h2>
          <QuestionsWorkspace hidden={false} disabled={busy || locked} questions={questions} index={questionIndex}
            select={selectQuestion} update={value => { setQuestions(value); mark(); }} />
        </section>
      ) : null}
      <section className="fmr-crear-pieza">
        <ActivityAssignment room={room} value={scope} disabled={busy || room.archived}
          update={value => { setScope(value); mark(); }} />
      </section>
      <section className="fmr-crear-tarjeta fmr-crear-campos" aria-labelledby="activity-materials-heading">
        <h2 className="fmr-crear-sec" id="activity-materials-heading">Materiales y comentario docente</h2>
        <label className="fmr-campo">
          Comentario para el aula · Opcional
          <textarea className="fmr-entrada" disabled={locked || busy} name="teacherComment" maxLength={5000} rows={2}
            placeholder="Sumá una aclaración para tus estudiantes." value={teacherComment} onChange={e => setTeacherComment(e.target.value)} />
        </label>
        {disponibles.length ? <h3 className="fmr-crear-sub">Materiales de consulta</h3> : <p className="fmr-ayuda">Esta aula todavía no tiene materiales disponibles.</p>}
        {disponibles.map(m => (
          <label className="fmr-marca" key={m.id}>
            <input type="checkbox" disabled={locked || busy} checked={materialIds.includes(m.id)}
              onChange={e => setMaterialIds(e.target.checked ? [...materialIds, m.id] : materialIds.filter(id => id !== m.id))} />
            <span className="fmr-marca-caja" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg></span>
            <span>{m.title}</span>
          </label>
        ))}
      </section>
    </div>
  );
}
