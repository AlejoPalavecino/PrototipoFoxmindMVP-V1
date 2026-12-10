export { WizardCurriculum } from '../../../../../shared-ui/academic-plan';
export { FuentePrograma as WizardPlanSource } from '../../../../../shared-ui/rediseno/fuente-programa.tsx';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import type { CurriculumUnit } from '../../../../../../src/core/domain/curriculum/plan.ts';

interface Props {
  units?: CurriculumUnit[];
  onUnits?: (units: CurriculumUnit[]) => void;
  onRemoveUnits?: (units: CurriculumUnit[]) => void;
  onUndoRemove?: () => void;
}

/** Classroom wizard plan editor: units and topics in the classroom layout. */
export function WizardPlan(props: Props) {
  return (
    <div className="brujula-wizard-plan">
      {props.onUnits ? (
        <ClassroomCurriculum
          units={props.units ?? []}
          onUnits={props.onUnits}
          onRemove={props.onRemoveUnits}
          onUndo={props.onUndoRemove}
        />
      ) : null}
    </div>
  );
}

function ClassroomCurriculum({
  units,
  onUnits,
  onRemove = onUnits,
  onUndo,
}: {
  units: CurriculumUnit[];
  onUnits: (units: CurriculumUnit[]) => void;
  onRemove?: (units: CurriculumUnit[]) => void;
  onUndo?: () => void;
}) {
  const change = (index: number, unit: CurriculumUnit) => units.map((item, i) => (i === index ? unit : item));
  const total = units.reduce((n, unit) => n + unit.topics.length, 0);
  return (
    <div data-curriculum-editor className="class-curriculum fmr-asist-plan">
      {onUndo ? (
        <button type="button" data-curriculum-undo onClick={onUndo}>
          Deshacer
        </button>
      ) : null}
      <div className="class-unit-list fmr-asist-unidades">
        {units.map((unit, index) => (
          <section className="class-unit-editor fmr-asist-unidad" key={index} data-edit-unit>
            <header>
              <span className="unit-number fmr-asist-unidad-n">{String(index + 1).padStart(2, '0')}</span>
              <label htmlFor={`class-unit-${index}`}>Unidad {index + 1}</label>
              {units.length > 1 ? (
                <button
                  type="button"
                  aria-label={`Quitar unidad ${index + 1}`}
                  onClick={() => onRemove(units.filter((_, i) => i !== index))}
                >
                  <FoxmindIcon name="trash" />
                </button>
              ) : null}
            </header>
            <textarea
              id={`class-unit-${index}`}
              aria-label={`Nombre de la unidad ${index + 1}`}
              data-edit-field={`unit-${index}`}
              rows={1}
              maxLength={120}
              placeholder="Nombre de la unidad"
              value={unit.name}
              onChange={event => onUnits(change(index, { ...unit, name: event.target.value.replace(/[\r\n]+/g, ' ') }))}
            />
            <div className="class-topic-list fmr-asist-temas">
              {unit.topics.map((topic, topicIndex) => (
                <div key={topicIndex}>
                  <span aria-hidden="true" />
                  <label>
                    <span className="sr-only">
                      Tema {topicIndex + 1} de unidad {index + 1}
                    </span>
                    <textarea
                      data-edit-field={`topic-${index}-${topicIndex}`}
                      rows={1}
                      maxLength={120}
                      placeholder="Nombre del tema"
                      value={topic.name}
                      onChange={event =>
                        onUnits(
                          change(index, {
                            ...unit,
                            topics: unit.topics.map((item, i) =>
                              i === topicIndex ? { ...item, name: event.target.value.replace(/[\r\n]+/g, ' ') } : item,
                            ),
                          }),
                        )
                      }
                    />
                  </label>
                  {unit.topics.length > 1 ? (
                    <button
                      type="button"
                      aria-label={`Quitar tema ${topicIndex + 1} de unidad ${index + 1}`}
                      onClick={() =>
                        onRemove(change(index, { ...unit, topics: unit.topics.filter((_, i) => i !== topicIndex) }))
                      }
                    >
                      <FoxmindIcon name="close" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="button"
              disabled={unit.topics.length >= 100 || total >= 500}
              aria-label={`Agregar tema a unidad ${index + 1}`}
              onClick={() => onUnits(change(index, { ...unit, topics: [...unit.topics, { name: '' }] }))}
            >
              <FoxmindIcon name="plus" />
              Agregar tema
            </button>
          </section>
        ))}
      </div>
      <button
        type="button"
        className="button"
        disabled={units.length >= 100 || total >= 500}
        onClick={() => onUnits([...units, { name: '', topics: [{ name: '' }] }])}
      >
        <FoxmindIcon name="plus" />
        Agregar unidad
      </button>
    </div>
  );
}
