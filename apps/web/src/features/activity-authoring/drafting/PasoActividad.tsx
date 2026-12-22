'use client';
import type { ActivityData } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { FileState, Material } from '../../../../../../src/core/contracts/materials.ts';
import { ActivityAssignment, ActivityTypeChoice } from './activity-Assignment.tsx';
import { ArchivosConsigna } from './ArchivosConsigna.tsx';
import { FuentesElegibles } from './FuentesElegibles.tsx';
import { QuestionsWorkspace } from './QuestionsWorkspace.tsx';
import type { useActivityDraft } from './use-activity-draft.ts';
import { Boton } from '../../../../../shared-ui/rediseno/index.ts';

type Campos = ReturnType<typeof useActivityDraft>;

/** Paso 1 de «Crear a mano»: tipo, la actividad (escrita, adjunta o las dos), sus preguntas, los temas y los materiales. */
export function PasoActividad({ campos, activity, room, materials, hidden, busy, locked, persisted, revisar, mark, onIdea, onSubir, onConsultar }: {
  campos: Campos;
  activity: ActivityData['activity'];
  room: Detail;
  materials: Material[];
  hidden: boolean;
  busy: boolean;
  locked: boolean;
  persisted: boolean;
  revisar: { index: number } | null;
  mark: () => void;
  onIdea: () => void;
  onSubir: (file: File) => Promise<FileState>;
  onConsultar: (id: string) => Promise<FileState>;
}) {
  const { title, setTitle, objective, setObjective, instructions, setInstructions, teacherComment, setTeacherComment,
    draftType, setDraftType, typeChosen, setTypeChosen, setRequired, questions, setQuestions, scope, setScope,
    materialIds, setMaterialIds, files, setFiles } = campos;
  const disponibles = materials.filter(m => !m.deleted && m.ready && (!m.supersededBy || materialIds.includes(m.id)));
  const practico = draftType === 'ASSIGNMENT', editable = !busy && !room.archived;
  return (
    <div className="fmr-crear-pila" hidden={hidden}>
      <ActivityTypeChoice value={typeChosen ? draftType : ''} disabled={persisted || !editable} update={type => {
        setTypeChosen(true);
        setDraftType(type);
        if (type === 'ASSIGNMENT') setRequired(true);
        mark();
      }} />
      <fieldset className="fmr-crear-tarjeta" disabled={!editable} aria-label="Consigna">
        <div className="fmr-campo">
          <label htmlFor="crear-titulo">Título</label>
          <input id="crear-titulo" className="fmr-entrada fmr-crear-titulo" aria-label="Título de la actividad" placeholder="Cómo se llama la actividad"
            maxLength={200} value={title} onChange={e => setTitle(e.target.value)} />
        </div>
        <div className="fmr-campo">
          <label htmlFor="crear-objetivo">Objetivo de aprendizaje</label>
          <textarea id="crear-objetivo" className="fmr-entrada" name="objective" disabled={locked} maxLength={1400} rows={2}
            placeholder="Qué van a poder hacer al terminar" value={objective} onChange={e => setObjective(e.target.value)} />
        </div>
        <div className="fmr-campo">
          <label htmlFor="crear-consignas">{practico ? 'La actividad' : 'Indicaciones generales'}</label>
          {practico ? <p className="fmr-ayuda" id="crear-consignas-ayuda">Escribila acá, adjuntá el archivo donde ya la tenés, o las dos cosas.</p> : null}
          <textarea id="crear-consignas" className="fmr-entrada" aria-describedby={practico ? 'crear-consignas-ayuda' : undefined}
            disabled={locked} maxLength={5000} rows={practico ? 7 : 3}
            placeholder={practico ? 'Ej.: Para la clase que viene, resuelvan los ejercicios 4 a 9 de la guía. Entregan una foto de la carpeta o el archivo.' : 'Lo que vale para todas las preguntas.'}
            value={instructions} onChange={e => setInstructions(e.target.value)} />
        </div>
        {practico ? <ArchivosConsigna archivos={files} disabled={locked || !editable || !typeChosen} onSubir={onSubir} onConsultar={onConsultar}
          onQuitar={id => { setFiles(files.filter(file => file.id !== id)); mark(); }} /> : null}
        {activity.teacherBrief ? <Boton variante="plano" tamano="ch" aria-haspopup="dialog" onClick={onIdea}>Consultar idea privada para Foxy</Boton> : null}
      </fieldset>
      {!practico ? (
        <section className="fmr-crear-tarjeta" aria-labelledby="crear-preguntas">
          <h2 className="fmr-crear-sec" id="crear-preguntas">Preguntas</h2>
          <QuestionsWorkspace disabled={busy || locked} questions={questions} revisar={revisar} update={value => { setQuestions(value); mark(); }} />
        </section>
      ) : null}
      <ActivityAssignment room={room} value={scope} disabled={!editable} update={value => { setScope(value); mark(); }} />
      <section className="fmr-crear-tarjeta" aria-labelledby="activity-materials-heading">
        <div><h2 className="fmr-crear-sec" id="activity-materials-heading">Materiales que les sirven <span className="fmr-opc">· opcional</span></h2>
          <p className="fmr-ayuda">Tu grupo los abre desde la actividad.</p></div>
        <FuentesElegibles vacio="Esta aula todavía no tiene materiales disponibles." elegidas={materialIds} disabled={locked || busy} units={room.units}
          fuentes={disponibles.map(m => ({ id: m.id, titulo: m.title, unitId: m.unitId }))} onCambiar={ids => { setMaterialIds(ids); mark(); }} />
        <div className="fmr-campo">
          <label htmlFor="crear-comentario">Comentario para el aula <span className="fmr-opc">· opcional</span></label>
          <textarea id="crear-comentario" className="fmr-entrada" disabled={locked || busy} name="teacherComment" maxLength={5000} rows={2}
            placeholder="Sumá una aclaración para tus estudiantes." value={teacherComment} onChange={e => setTeacherComment(e.target.value)} />
        </div>
      </section>
    </div>
  );
}
