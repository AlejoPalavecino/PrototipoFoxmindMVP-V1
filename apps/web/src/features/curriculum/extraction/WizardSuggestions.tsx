import { PlanExtraction } from './PlanExtraction.tsx';
import type { PlanExtractionState } from './use-plan-extraction.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';

export function WizardSuggestions({ extraction, hasUnits, review }: {
  extraction: PlanExtractionState; hasUnits: boolean; review: boolean;
}) {
  if (extraction.view?.state !== 'READY' || !extraction.view.proposal) {
    return <PlanExtraction extraction={extraction} hasUnits={hasUnits} review={review} />;
  }
  const cantidad = extraction.view.proposal.units.length;
  return <section className="fmr-asist-propuesta" aria-label="Propuesta de Foxy">
    <div className="fmr-asist-nota">
      <FoxmindIcon name="spark" />
      <p><b>Foxy encontró {cantidad} {cantidad === 1 ? 'unidad sugerida' : 'unidades sugeridas'} en tu programa.</b>{' '}
        Revisá la propuesta y decidí qué unidades usar.</p>
    </div>
    <PlanExtraction extraction={extraction} hasUnits={hasUnits} review={review} hideIntro />
  </section>;
}
