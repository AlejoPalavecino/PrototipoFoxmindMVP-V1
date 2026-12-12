'use client';
import { useEffect, useRef, useState } from 'react';
import type { ActivityData, DeadlineResolution } from '../../../../../../src/core/contracts/activities.ts';
import type { ActivityAuthoringOperations } from '../model/authoring-operations.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import type { ClassroomCreationContext } from '../../../../../../src/core/contracts/academic-context.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import { selectedActivityTopics } from '../model/activity-scope.ts';
import { activityReviewProblem, assertDraftRubric, buildActivityDraftPayload, draftRubric, type DraftProblem } from './draft-rules.ts';
import { createAuthoringPersistence } from '../publication/authoring-persistence.ts';
import { useActivityDraft } from './use-activity-draft.ts';
import { useAuthoringOperation } from './use-authoring-operation.ts';
import { selectAuthoringDeadline } from '../publication/authoring-deadline.ts';
import { PasoActividad } from './PasoActividad.tsx';
import { PasoEntrega } from './PasoEntrega.tsx';
import { ConfirmarPublicacion, SalirDelEditor, VistaPrevia } from './AuthoringDialogs.tsx';
// Las piezas que se conservan (tipo, alcance, preguntas, rúbrica) siguen colgando de `.editor` en su módulo.
import styles from './ActivityAuthoring.module.css';

export const activityTypeLabels = {
  ASSIGNMENT: 'Trabajo práctico',
  QUESTIONNAIRE: 'Cuestionario',
  EVALUATION: 'Evaluación',
};

export { QuestionEditor } from './QuestionEditor.tsx';

const pasos = ['La actividad', 'Corrección y entrega'] as const;
type Ventana = 'publicar' | 'previa' | 'idea' | 'salir' | null;

/**
 * «Crear a mano» con el rediseño (corte 7, 7a.3b): dos pasos, «La actividad» y «Corrección y entrega», con guardado
 * explícito (AT-22). Las reglas no cambian: tipo, temas, título, objetivo y consignas siguen siendo obligatorios.
 */
export function ActivityAuthoring({ api, room, data, materials, onSaved, onClose, creationContext, initialReview = false }: {
  api: ActivityAuthoringOperations;
  room: Detail;
  data: ActivityData;
  materials: Material[];
  onSaved: (assigned?: boolean, activityId?: string) => Promise<void>;
  onClose: () => void;
  creationContext?: ClassroomCreationContext | null;
  initialReview?: boolean;
  initialContent?: boolean;
}) {
  const activity = data.activity;
  const campos = useActivityDraft(activity, room, creationContext);
  const { draft, title, scope, draftType, typeChosen, gradingMode, local, offset, allowLate } = campos;
  const [resolution, setResolution] = useState<DeadlineResolution | null>(null);
  const { error, setError, busy, run } = useAuthoringOperation();
  const [dirty, setDirty] = useState(Boolean(creationContext?.unitId || creationContext?.topicIds.length));
  const persistence = useRef(createAuthoringPersistence(api, { id: activity.id, revision: data.revision }));
  const [persisted, setPersisted] = useState(Boolean(activity.id));
  const [publicationConfirmed, setPublicationConfirmed] = useState(false);
  const [ventana, setVentana] = useState<Ventana>(null);
  const locked = activity.locked || room.archived;
  const [step, setStep] = useState(initialReview ? 1 : 0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const stageHeading = useRef<HTMLHeadingElement>(null);
  const errorNotice = useRef<HTMLParagraphElement>(null);
  useEffect(() => stageHeading.current?.focus(), [step]);
  useEffect(() => {
    if (error && ventana === null) errorNotice.current?.focus();
  }, [error, ventana]);
  const mark = () => setDirty(true);
  async function deadline() {
    if (!local) return null;
    const current = await api.resolveDeadline(local);
    setResolution(current);
    return selectAuthoringDeadline(current, offset, local);
  }
  function scopeProblem() {
    if (!typeChosen) return 'Elegí un tipo de actividad.';
    return selectedActivityTopics(room.units, scope).length ? '' : 'Elegí al menos un tema o una unidad con temas.';
  }
  function show(problem: DraftProblem) {
    setError(problem.message);
    if (problem.questionIndex !== undefined) setQuestionIndex(problem.questionIndex);
    setStep(problem.tab === 'rubric' ? 1 : 0);
    return false;
  }
  /** La rúbrica vive en el paso 2: un problema de rúbrica no impide llegar hasta ahí. */
  function check(full: boolean) {
    setError('');
    const scopeError = scopeProblem();
    if (scopeError) return show({ message: scopeError, tab: 'instructions' });
    const problem = locked ? null : activityReviewProblem(draft);
    if (problem && (full || problem.tab !== 'rubric')) return show(problem);
    return true;
  }
  async function saveDraft() {
    if (!typeChosen) throw new Error('Elegí un tipo de actividad.');
    try {
      if (activity.locked) {
        await persistence.current.metadata(draftType, { title, ...scope });
        // Con la actividad iniciada, «Cómo se corrige» se cambia aparte hasta la primera entrega (AT-12).
        if (gradingMode !== (activity.gradingMode ?? 'GRADE') && !activity.gradingModeLocked)
          await persistence.current.gradingMode(draftType, gradingMode);
      } else {
        try {
          assertDraftRubric(draftRubric(draft));
        } catch (error) {
          setStep(1);
          throw error;
        }
        const value = await deadline();
        await persistence.current.save(draftType, buildActivityDraftPayload(draft, value));
      }
      setDirty(false);
    } finally {
      setPersisted(Boolean(persistence.current.snapshot().id));
    }
  }
  if (publicationConfirmed)
    return (
      <section className="fmr-crear fmr-crear-listo" aria-label="Actividad asignada">
        <p className="fmr-crear-aviso" role="status">{`Actividad asignada a ${room.name}.`}</p>
        {error ? <p className="fmr-falla" role="alert">No se pudo abrir la ficha. La asignación ya está confirmada.</p> : null}
        <div className="fmr-crear-pie">
          <Boton disabled={busy} onClick={onClose}>Volver a actividades</Boton>
          <Boton variante="primario" disabled={busy} onClick={() => void run(() => onSaved(true, persistence.current.snapshot().id))}>
            Abrir actividad asignada
          </Boton>
        </div>
      </section>
    );
  const nuevo = !activity.id && !persisted;
  const saveLabel = activity.locked ? 'Guardar organización' : activity.status === 'DRAFT' ? 'Guardar borrador' : 'Guardar actividad';
  return (
    <section className={`fmr-crear ${styles.editor}`} aria-label="Editar actividad">
      <button type="button" className="fmr-crear-volver" aria-label="Cerrar editor" disabled={busy}
        onClick={() => (dirty ? setVentana('salir') : onClose())}>
        <FoxmindIcon name="arrow-left" />
        <span aria-hidden="true">Actividades</span>
      </button>
      <header className="fmr-crear-cab">
        <div>
          <h1>{step === 1 ? 'Corrección y entrega' : nuevo ? 'Crear a mano' : 'Editar actividad'}</h1>
          <p>{step === 1
            ? activity.status === 'DRAFT' ? 'Nadie la ve hasta que la publiques.' : 'Los cambios se ven cuando los guardes.'
            : `Para ${room.name}. Escribí la consigna o las preguntas.`}</p>
        </div>
        <ol className="fmr-tramo" aria-label="Etapas de edición">
          {pasos.map((label, index) => (
            <li key={label} data-estado={index < step ? 'hecho' : index === step ? 'ahora' : undefined} aria-current={index === step ? 'step' : undefined}>
              <button type="button" disabled={busy} onClick={() => { if (index === 0) setStep(0); else if (check(false)) setStep(1); }}>
                <b>{index < step ? <FoxmindIcon name="check" /> : index + 1}</b>
                <span>{label}</span>
              </button>
            </li>
          ))}
        </ol>
      </header>
      {activity.locked ? (
        <p className="fmr-crear-aviso">
          Ya comenzó la participación. Solo se pueden corregir el título y la organización, extender una fecha existente
          o permitir entregas tardías. Las consignas y sus recursos permanecen bloqueados.
        </p>
      ) : null}
      {error ? <p className="fmr-crear-aviso" data-tipo="error" role="alert" ref={errorNotice} tabIndex={-1}>{error}</p> : null}
      <p className="fmr-crear-estado" role="status">
        {busy ? 'Guardando o verificando…' : dirty ? 'Cambios sin guardar. Las preguntas incompletas o inválidas no se guardan.'
          : persisted ? 'Último estado guardado.' : 'Borrador nuevo.'}
      </p>
      <h2 className="fmr-solo-lector" ref={stageHeading} tabIndex={-1}>Paso {step + 1} de 2 · {pasos[step]}</h2>
      <form noValidate data-authoring-step={step} onChange={mark} onSubmit={e => {
        e.preventDefault();
        void run(async () => {
          await saveDraft();
          await onSaved(false, persistence.current.snapshot().id);
        });
      }}>
        <PasoActividad campos={campos} activity={activity} room={room} materials={materials} hidden={step !== 0} busy={busy}
          locked={locked} persisted={persisted} questionIndex={questionIndex} selectQuestion={setQuestionIndex} mark={mark}
          onIdea={() => setVentana('idea')} />
        <PasoEntrega campos={campos} activity={activity} room={room} hidden={step !== 1} busy={busy} locked={locked}
          resolution={resolution} clearResolution={() => setResolution(null)} mark={mark} onPreview={() => setVentana('previa')}
          onSaveDeadline={() => void run(async () => {
            await persistence.current.deadline(draftType, await deadline(), allowLate);
            setDirty(false);
          })} />
        <footer className="fmr-crear-pie">
          {step === 1 ? <Boton disabled={busy} onClick={() => setStep(0)}>Atrás</Boton> : null}
          <Boton type="submit" disabled={busy || room.archived}>{saveLabel}</Boton>
          {step === 0 ? (
            <Boton variante="primario" tamano="gr" disabled={busy} onClick={() => { if (check(false)) setStep(1); }}>
              Continuar <FoxmindIcon name="arrow-right" />
            </Boton>
          ) : activity.status === 'DRAFT' ? (
            <Boton variante="primario" tamano="gr" disabled={busy || locked} onClick={() => { if (check(true)) setVentana('publicar'); }}>
              Publicar actividad
            </Boton>
          ) : null}
        </footer>
      </form>
      {ventana === 'idea' && activity.teacherBrief ? (
        <Dialogo titulo="Idea privada para Foxy" onClose={() => setVentana(null)}>
          <p className="fmr-crear-multi">{activity.teacherBrief}</p>
        </Dialogo>
      ) : null}
      {ventana === 'previa' ? (
        <VistaPrevia title={title} objective={campos.objective} instructions={campos.instructions} teacherComment={campos.teacherComment}
          type={draftType} questions={campos.questions} rubric={draftRubric(draft)} gradingMode={gradingMode} onClose={() => setVentana(null)} />
      ) : null}
      {ventana === 'publicar' ? (
        <ConfirmarPublicacion title={title} room={room.name} busy={busy} locked={locked} error={error}
          onCancel={() => setVentana(null)} onConfirm={() => void run(async () => {
            await saveDraft();
            await persistence.current.publish(draftType);
            setPublicationConfirmed(true);
            await onSaved(true, persistence.current.snapshot().id);
          })} />
      ) : null}
      {ventana === 'salir' ? (
        <SalirDelEditor busy={busy} archived={room.archived} error={error} onStay={() => setVentana(null)} onDiscard={onClose}
          onSave={() => void run(async () => {
            await saveDraft();
            setVentana(null);
            await onSaved(false, persistence.current.snapshot().id);
          })} />
      ) : null}
    </section>
  );
}
