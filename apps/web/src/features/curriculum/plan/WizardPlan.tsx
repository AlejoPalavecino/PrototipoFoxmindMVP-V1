export { WizardCurriculum } from '../../../../../shared-ui/academic-plan';
export { FuentePrograma as WizardPlanSource } from '../../../../../shared-ui/rediseno/fuente-programa.tsx';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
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

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Lleva el foco a un campo del editor después de que React lo dibuje. */
function enfocar(campo: string) {
  if (typeof document === 'undefined') return;
  setTimeout(() => (document.querySelector(`[data-edit-field="${campo}"]`) as HTMLTextAreaElement | null)?.focus(), 0);
}

/**
 * Corte 9 de fidelidad: el recorrido como la maqueta. Cada unidad se pliega con su número, muestra cuántos temas tiene
 * y se puede subir o bajar; los temas siguen un sendero y Enter agrega el siguiente. No guarda estado propio: plegar es
 * una casilla nativa y la estructura se cambia con `onUnits`, como antes.
 */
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
  const mover = (index: number, destino: number) => {
    const next = [...units];
    [next[index], next[destino]] = [next[destino]!, next[index]!];
    onUnits(next);
  };
  const total = units.reduce((n, unit) => n + unit.topics.length, 0);
  const lleno = total >= 500;
  return (
    <div data-curriculum-editor className="class-curriculum fmr-asist-plan">
      <div className="fmr-asist-plan-barra">
        <p><strong>{cuantos(units.length, 'unidad', 'unidades')} · {cuantos(total, 'tema', 'temas')}</strong></p>
        <div>
          {onUndo ? (
            <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })} data-curriculum-undo onClick={onUndo}>
              <FoxmindIcon name="history" />Deshacer
            </button>
          ) : null}
          <button type="button" className={claseBoton({ variante: 'plano', tamano: 'ch' })} onClick={event => {
            const casillas = [...(event.currentTarget.closest('[data-curriculum-editor]')?.querySelectorAll<HTMLInputElement>('input.fmr-asist-plegar') ?? [])];
            const plegar = casillas.some(casilla => !casilla.checked);
            for (const casilla of casillas) casilla.checked = plegar;
          }}>Contraer o desplegar todo</button>
        </div>
      </div>
      <ol className="class-unit-list fmr-asist-unidades">
        {units.map((unit, index) => (
          <li className="class-unit-editor fmr-asist-unidad" key={index} data-edit-unit>
            <header>
              <label className="fmr-asist-unidad-n" title="Contraer o desplegar">
                <input type="checkbox" className="fmr-asist-plegar" aria-label={`Contraer unidad ${index + 1}`} />
                <b aria-hidden="true">{index + 1}</b>
              </label>
              <label className="fmr-solo-lector" htmlFor={`class-unit-${index}`}>Unidad {index + 1}</label>
              <textarea
                id={`class-unit-${index}`}
                className="fmr-asist-unidad-nombre"
                aria-label={`Nombre de la unidad ${index + 1}`}
                data-edit-field={`unit-${index}`}
                rows={1}
                maxLength={120}
                placeholder="Nombre de la unidad"
                value={unit.name}
                onChange={event => onUnits(change(index, { ...unit, name: event.target.value.replace(/[\r\n]+/g, ' ') }))}
              />
              <span className="fmr-asist-unidad-cuenta">{cuantos(unit.topics.length, 'tema', 'temas')}</span>
              <span className="fmr-asist-unidad-acciones">
                {index > 0 ? (
                  <button type="button" aria-label={`Subir unidad ${index + 1}`} onClick={() => mover(index, index - 1)}>
                    <FoxmindIcon name="chevron-down" className="fmr-asist-arriba" />
                  </button>
                ) : null}
                {index < units.length - 1 ? (
                  <button type="button" aria-label={`Bajar unidad ${index + 1}`} onClick={() => mover(index, index + 1)}>
                    <FoxmindIcon name="chevron-down" />
                  </button>
                ) : null}
                {units.length > 1 ? (
                  <button type="button" aria-label={`Quitar unidad ${index + 1}`} onClick={() => onRemove(units.filter((_, i) => i !== index))}>
                    <FoxmindIcon name="trash" />
                  </button>
                ) : null}
              </span>
            </header>
            <ol className="class-topic-list fmr-asist-temas">
              {unit.topics.map((topic, topicIndex) => (
                <li key={topicIndex}>
                  <span className="fmr-asist-tema-p" aria-hidden="true" />
                  <span className="fmr-asist-tema-n" aria-hidden="true">{index + 1}.{topicIndex + 1}</span>
                  <label>
                    <span className="fmr-solo-lector">
                      Tema {topicIndex + 1} de unidad {index + 1}
                    </span>
                    <textarea
                      data-edit-field={`topic-${index}-${topicIndex}`}
                      rows={1}
                      maxLength={120}
                      placeholder="Nombre del tema"
                      value={topic.name}
                      onKeyDown={event => {
                        // Enter agrega el tema siguiente, como en la maqueta; Mayús + Enter no hace nada distinto.
                        if (event.key !== 'Enter' || event.shiftKey || unit.topics.length >= 100 || lleno) return;
                        event.preventDefault();
                        const topics = [...unit.topics];
                        topics.splice(topicIndex + 1, 0, { name: '' });
                        onUnits(change(index, { ...unit, topics }));
                        enfocar(`topic-${index}-${topicIndex + 1}`);
                      }}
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
                      className="fmr-asist-tema-x"
                      aria-label={`Quitar tema ${topicIndex + 1} de unidad ${index + 1}`}
                      onClick={() =>
                        onRemove(change(index, { ...unit, topics: unit.topics.filter((_, i) => i !== topicIndex) }))
                      }
                    >
                      <FoxmindIcon name="close" />
                    </button>
                  ) : null}
                </li>
              ))}
              <li className="fmr-asist-tema-mas">
                <span className="fmr-asist-tema-p" aria-hidden="true" />
                <button
                  type="button"
                  className={claseBoton({ variante: 'plano', tamano: 'ch' })}
                  disabled={unit.topics.length >= 100 || lleno}
                  aria-label={`Agregar tema a unidad ${index + 1}`}
                  onClick={() => {
                    onUnits(change(index, { ...unit, topics: [...unit.topics, { name: '' }] }));
                    enfocar(`topic-${index}-${unit.topics.length}`);
                  }}
                >
                  <FoxmindIcon name="plus" />
                  Agregar tema
                </button>
              </li>
            </ol>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className={`${claseBoton({ ancho: true })} fmr-asist-mas-unidad`}
        disabled={units.length >= 100 || lleno}
        onClick={() => {
          onUnits([...units, { name: '', topics: [{ name: '' }] }]);
          enfocar(`unit-${units.length}`);
        }}
      >
        <FoxmindIcon name="plus" />
        Agregar unidad
      </button>
    </div>
  );
}
