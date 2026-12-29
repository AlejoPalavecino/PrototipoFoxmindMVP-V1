import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import type { IconKey } from '../../../../../shared-ui/foxmind-assets';
import { creationPresentation } from '../../../../../shared-ui/creation-presentation';
import type { FoxyCreation } from '../api/foxy-client';

const kindLabels: Record<FoxyCreation['kind'], string> = { NOTE: 'Apunte', PLAN: 'Plan de clase', ACTIVITY: 'Actividad', RUBRIC: 'Rúbrica', DIAGRAM: 'Esquema', IMAGE: 'Imagen' };
const iconos: Record<FoxyCreation['kind'], IconKey> = {
  NOTE: creationPresentation('NOTE').icon, PLAN: creationPresentation('LESSON_PLAN').icon, RUBRIC: creationPresentation('RUBRIC').icon,
  ACTIVITY: creationPresentation('ACTIVITY_IDEAS').icon, DIAGRAM: creationPresentation('DIAGRAM').icon, IMAGE: creationPresentation('IMAGE').icon,
};
const tonos: Record<FoxyCreation['kind'], string> = { NOTE: 'cielo', PLAN: 'lago', ACTIVITY: 'naranja', RUBRIC: 'corteza', DIAGRAM: 'brasa', IMAGE: 'brasa' };
const day = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' }).format(date);
};

/** «Retomá» en la bienvenida: lo último que creaste con Foxy, para seguir desde ahí. */
export function FoxyRetoma({ items, disabled, onOpen }: { items: readonly FoxyCreation[]; disabled?: boolean; onOpen: (item: FoxyCreation) => void }) {
  return <section className="fmr-foxy-retoma" aria-labelledby="foxy-retoma">
    <h3 id="foxy-retoma">Retomá</h3>
    <div>{items.map(item => <button key={item.id} type="button" className="fmr-renglon" disabled={disabled} onClick={() => onOpen(item)}>
      <span className="fmr-foxy-sello" data-tono={tonos[item.kind]} aria-hidden="true"><FoxmindIcon name={iconos[item.kind]} /></span>
      <span className="fmr-renglon-t"><strong>{item.title}</strong><small>{[kindLabels[item.kind], day(item.createdAt)].filter(Boolean).join(', ')}</small></span>
    </button>)}</div>
  </section>;
}
