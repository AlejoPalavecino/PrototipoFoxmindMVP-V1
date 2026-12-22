export { FuentePrograma as WizardPlanSource } from '../../../../../shared-ui/rediseno/fuente-programa.tsx';
import { EditorRecorrido } from '../../../../../shared-ui/rediseno/editor-recorrido.tsx';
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
    <>
      {props.onUnits ? (
        <EditorRecorrido
          units={props.units ?? []}
          onUnits={props.onUnits}
          onRemove={props.onRemoveUnits}
          onUndo={props.onUndoRemove}
        />
      ) : null}
    </>
  );
}
