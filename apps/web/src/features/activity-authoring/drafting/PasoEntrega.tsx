'use client';
import type { ActivityData, DeadlineResolution } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { scopeSummary } from './activity-Assignment.tsx';
import { EvaluationRubricEditor } from './EvaluationRubric.tsx';
import { GradingModeChoice, gradingModeLabels } from './GradingModeChoice.tsx';
import { selectedActivityTopics } from '../model/activity-scope.ts';
import type { useActivityDraft } from './use-activity-draft.ts';
import { Boton, CampoPlazo, Desplegable, Marca, OcurrenciaPlazo } from '../../../../../shared-ui/rediseno/index.ts';

type Campos = ReturnType<typeof useActivityDraft>;
const tipos = { ASSIGNMENT: 'Trabajo práctico', QUESTIONNAIRE: 'Cuestionario', EVALUATION: 'Evaluación' } as const;

/** Último paso de los dos caminos: cómo se corrige, cuándo se entrega y la vista previa antes de publicar. */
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
  return (
    <div className="fmr-crear-dos" hidden={hidden}>
      <div className="fmr-crear-pila">
        <GradingModeChoice value={gradingMode} type={draftType} disabled={busy || room.archived} locked={activity.gradingModeLocked}
          rubricLocked={locked && !evaluationRubric.length} update={mode => { setGradingMode(mode); mark(); }} />
        {gradingMode === 'RUBRIC' ? (
          <div className="fmr-crear-tarjeta">
            <EvaluationRubricEditor criteria={evaluationRubric} disabled={busy || locked}
              onChange={value => { setEvaluationRubric(value); mark(); }} />
          </div>
        ) : null}
      </div>
      <aside className="fmr-crear-pila">
        <fieldset className="fmr-crear-tarjeta" disabled={busy || room.archived} aria-label="Plazo de entrega">
          <h2 className="fmr-crear-sec">Entrega</h2>
          <CampoPlazo claseCampo="fmr-campo" claseEntrada="fmr-entrada" titulo={`Horario del aula: ${room.timezone}`} etiqueta="Cierra el · opcional"
            aria="Fecha y hora del aula" valor={local} onCambio={valor => { setLocal(valor); clearResolution(); setOffset(null); }} />
          <OcurrenciaPlazo claseCampo="fmr-campo" resolucion={resolution} etiqueta="Ocurrencia de la hora repetida"
            aria="Ocurrencia de la hora repetida" elegida={offset} onElegir={setOffset} numerar />
          <div className="fmr-campo">
            <label htmlFor="crear-tardias">Después del cierre</label>
            <Desplegable ancho id="crear-tardias-lista" botonId="crear-tardias" label="Después del cierre" disabled={busy || room.archived} value={allowLate ? 'si' : 'no'}
              options={[{ value: 'no', label: 'No se aceptan entregas' }, { value: 'si', label: 'Se aceptan, marcadas como tardías' }]}
              onChange={valor => { setLate(valor === 'si'); mark(); }} />
          </div>
          {draftType === 'ASSIGNMENT' ? (
            <Marca aria-label="Archivos de entrega obligatorios" checked={attachmentRequired} disabled={locked} onChange={e => setRequired(e.target.checked)}>
              Pedir un archivo en la entrega</Marca>
          ) : null}
          {activity.locked ? (
            <Boton tamano="ch" onClick={onSaveDeadline}>Guardar plazo y recepción</Boton>
          ) : null}
        </fieldset>
        <section className="fmr-crear-tarjeta" aria-labelledby="crear-antes">
          <h2 className="fmr-crear-sec" id="crear-antes">Antes de publicar</h2>
          <dl className="fmr-datos">
            <div><dt>Aula</dt><dd>{room.name} · {room.division}</dd></div>
            <div><dt>Tipo</dt><dd>{tipos[draftType]}</dd></div>
            <div><dt>Temas</dt><dd>{scopeSummary(room.units, scope)}<ul>{selectedActivityTopics(room.units, scope).map(unit =>
              <li key={unit.id ?? unit.name}><small>{unit.name}: {unit.topics.map(topic => topic.name).join(' · ')}</small></li>)}</ul></dd></div>
            <div><dt>Cómo se corrige</dt><dd>{gradingModeLabels[gradingMode]}</dd></div>
          </dl>
          <Boton ancho aria-haspopup="dialog" onClick={onPreview}><FoxmindIcon name="eye" />Ver cómo la va a ver tu grupo</Boton>
        </section>
      </aside>
    </div>
  );
}
