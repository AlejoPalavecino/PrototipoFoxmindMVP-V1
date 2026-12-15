'use client';
import type { ActivityData, DeadlineResolution } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { selectedActivityTopics } from '../model/activity-scope.ts';
import { EvaluationRubricEditor } from './EvaluationRubric.tsx';
import { GradingModeChoice, gradingModeLabels } from './GradingModeChoice.tsx';
import type { useActivityDraft } from './use-activity-draft.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

type Campos = ReturnType<typeof useActivityDraft>;
const tipos = { ASSIGNMENT: 'Trabajo práctico', QUESTIONNAIRE: 'Cuestionario', EVALUATION: 'Evaluación' } as const;

/** Paso 2 de «Crear a mano» (7a.3b): cómo se corrige, cuándo se entrega y la vista previa antes de publicar. */
export function PasoEntrega({ campos, activity, room, hidden, busy, locked, resolution, clearResolution, mark, onPreview, onSaveDeadline }: {
  campos: Campos;
  activity: ActivityData['activity'];
  room: Detail;
  hidden: boolean;
  busy: boolean;
  locked: boolean;
  resolution: DeadlineResolution | null;
  clearResolution: () => void;
  mark: () => void;
  onPreview: () => void;
  onSaveDeadline: () => void;
}) {
  const { draftType, gradingMode, setGradingMode, evaluationRubric, setEvaluationRubric, local, setLocal, offset, setOffset,
    allowLate, setLate, attachmentRequired, setRequired, scope } = campos;
  const temas = selectedActivityTopics(room.units, scope);
  return (
    <div className="fmr-crear-dos" hidden={hidden}>
      <div className="fmr-crear-pila">
        <section className="fmr-crear-pieza">
          <GradingModeChoice value={gradingMode} type={draftType} disabled={busy || room.archived} locked={activity.gradingModeLocked}
            rubricLocked={locked && !evaluationRubric.length} update={mode => { setGradingMode(mode); mark(); }} />
        </section>
        {gradingMode === 'RUBRIC' ? (
          <section className="fmr-crear-tarjeta" aria-labelledby="crear-rubrica">
            <h2 className="fmr-crear-sec" id="crear-rubrica">Rúbrica</h2>
            <EvaluationRubricEditor compact criteria={evaluationRubric} disabled={busy || locked}
              onChange={value => { setEvaluationRubric(value); mark(); }} />
          </section>
        ) : null}
      </div>
      <aside className="fmr-crear-pila">
        <fieldset className="fmr-crear-tarjeta fmr-crear-campos" disabled={busy || room.archived} aria-label="Plazo de entrega">
          <h2 className="fmr-crear-sec">Entrega</h2>
          <label className="fmr-campo" title={`Horario del aula: ${room.timezone}`}>
            Cierra el · opcional
            <input className="fmr-entrada" aria-label="Fecha y hora del aula" type="datetime-local" step={60} value={local}
              onChange={e => { setLocal(e.target.value); clearResolution(); setOffset(null); }} />
          </label>
          {resolution?.reason === 'AMBIGUOUS' ? (
            <label className="fmr-campo">
              Ocurrencia de la hora repetida
              <select className="fmr-entrada" aria-label="Ocurrencia de la hora repetida" value={offset ?? ''}
                onChange={e => setOffset(e.target.value === '' ? null : Number(e.target.value))}>
                <option value="">Selecciona una ocurrencia</option>
                {resolution.choices.map((choice, i) => (
                  <option key={choice.instant} value={choice.offsetMinutes}>{i + 1} · {choice.offset} · {choice.instant}</option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="fmr-marca">
            <input type="checkbox" aria-label="Permitir entregas tardías" checked={allowLate} onChange={e => setLate(e.target.checked)} />
            <span className="fmr-marca-caja" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg></span>
            <span>Aceptar entregas fuera de término</span>
          </label>
          {draftType === 'ASSIGNMENT' ? (
            <label className="fmr-marca">
              <input type="checkbox" aria-label="Archivos de entrega obligatorios" checked={attachmentRequired} disabled={locked}
                onChange={e => setRequired(e.target.checked)} />
              <span className="fmr-marca-caja" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg></span>
              <span>Pedir un archivo en la entrega</span>
            </label>
          ) : null}
          {activity.locked ? (
            <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={onSaveDeadline}>Guardar plazo y recepción</button>
          ) : null}
        </fieldset>
        <section className="fmr-crear-tarjeta fmr-crear-campos" aria-labelledby="crear-antes">
          <h2 className="fmr-crear-sec" id="crear-antes">Antes de publicar</h2>
          <dl className="fmr-crear-datos">
            <div><dt>Aula</dt><dd>{room.name} · {room.division}</dd></div>
            <div><dt>Tipo</dt><dd>{tipos[draftType]}</dd></div>
            <div><dt>Temas</dt><dd>{temas.length ? temas.map(unit => (
              <span key={unit.id}><strong>{unit.name}</strong> · {unit.topics.map(topic => topic.name).join(' · ')}</span>
            )) : 'Ningún tema elegido'}</dd></div>
            <div><dt>Cómo se corrige</dt><dd>{gradingModeLabels[gradingMode]}</dd></div>
          </dl>
          <button type="button" className={claseBoton({ ancho: true })} aria-haspopup="dialog" onClick={onPreview}>
            <FoxmindIcon name="eye" />
            Ver cómo la va a ver tu grupo
          </button>
        </section>
      </aside>
    </div>
  );
}
