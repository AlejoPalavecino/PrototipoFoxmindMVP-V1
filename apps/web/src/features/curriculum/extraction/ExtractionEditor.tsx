'use client';
import { WizardPlan } from '../plan/WizardPlan.tsx';
import { Boton, Marca, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { useState } from 'react';
import { parseExtractedCurriculum, type CurriculumUnit, type ExtractedCurriculum } from '../../../../../../src/core/domain/curriculum/plan.ts';

function validUnits(units: CurriculumUnit[]) {
  try { parseExtractedCurriculum({ units, warnings: [] }); return true; } catch { return false; }
}
interface EditorProps { proposal: ExtractedCurriculum; hasUnits: boolean; busy: boolean;
  apply: (units: CurriculumUnit[], confirmed: boolean) => Promise<void> }
export function ExtractionEditor({ proposal, hasUnits, busy, apply }: EditorProps) {
  const [units, setUnits] = useState(() => structuredClone(proposal.units));
  const [confirmed, setConfirmed] = useState(false), valid = validUnits(units);
  const [removed, setRemoved] = useState<CurriculumUnit[]>();
  const change = (next: CurriculumUnit[]) => { setConfirmed(false); setRemoved(undefined); setUnits(next); };
  return <div className="fmr-asist-editor">
    {proposal.warnings.includes('PARTIAL_STRUCTURE') && <Nota tono="aviso">Encontramos una estructura parcial. Compará la propuesta con tu plan.</Nota>}
    {proposal.warnings.includes('DOCX_IMAGES_OMITTED') && <Nota>Foxy no lee las imágenes dentro de documentos Word. Revisá que no falte nada.</Nota>}
    <fieldset disabled={busy}>
      <WizardPlan units={units} onUnits={change} onRemoveUnits={next => { change(next); setRemoved(units); }}
        onUndoRemove={removed ? () => change(removed) : undefined} />
      {hasUnits && <Marca checked={confirmed}
        onChange={event => setConfirmed(event.target.checked)}>Confirmo reemplazar las unidades y temas actuales por esta propuesta revisada.</Marca>}
      {!valid && <p className="fmr-asist-pista">Completá al menos una unidad con sus temas. Se admiten hasta 100 unidades y 500 temas en total.</p>}
      <Boton variante="oscuro" disabled={!valid || (hasUnits && !confirmed)}
        onClick={() => void apply(units, confirmed)}>{busy ? 'Guardando unidades…' : 'Usar unidades revisadas'}</Boton>
    </fieldset>
  </div>;
}
