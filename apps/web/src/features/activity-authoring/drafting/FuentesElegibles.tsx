import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';

export type FuenteElegible = { id: string; titulo: string; unitId?: string | null; /** Por qué no se puede elegir. */ motivo?: string };

/** Materiales de la biblioteca para marcar, en dos columnas (.fuentes de la maqueta). Con `maximo`, al llegar no deja sumar otro. */
export function FuentesElegibles({ fuentes, elegidas, onCambiar, units, vacio, maximo, disabled }: {
  fuentes: readonly FuenteElegible[]; elegidas: readonly string[]; onCambiar: (ids: string[]) => void; units: Detail['units']; vacio: string;
  maximo?: number; disabled?: boolean;
}) {
  if (!fuentes.length) return <p className="fmr-ayuda">{vacio}</p>;
  const lleno = maximo !== undefined && elegidas.length >= maximo;
  return <ul className="fmr-crear-fuentes">{fuentes.map(fuente => {
    const marcada = elegidas.includes(fuente.id), unidad = units.findIndex(unit => unit.id && unit.id === fuente.unitId);
    return <li key={fuente.id}><label className="fmr-fuente">
      <input type="checkbox" checked={marcada} disabled={disabled || Boolean(fuente.motivo) || (lleno && !marcada)}
        onChange={event => onCambiar(event.target.checked ? [...elegidas, fuente.id] : elegidas.filter(id => id !== fuente.id))} />
      <span className="fmr-fuente-caja" aria-hidden="true"><FoxmindIcon name="check" /></span>
      <span className="fmr-fuente-t">{fuente.titulo}</span>
      {fuente.motivo || unidad >= 0 ? <small>{fuente.motivo ?? `Unidad ${unidad + 1}`}</small> : null}
    </label></li>;
  })}</ul>;
}
