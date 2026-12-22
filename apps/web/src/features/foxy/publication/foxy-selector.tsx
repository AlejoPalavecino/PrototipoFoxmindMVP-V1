import { Desplegable } from '../../../../../shared-ui/rediseno/index.ts';

/** Un destino con nombre (aula, unidad o tema) elegido con el desplegable del rediseño. `vacio` es la opción sin elegir. */
export function FoxySelector({ id, label, vacio, items, value, disabled, onChange, sinRotulo = false }: {
  id: string; label: string; vacio: string; items: readonly { id?: string; name: string }[]; value: string | null | undefined;
  disabled?: boolean; onChange(value: string): void;
  /** En una fila con varios selectores el nombre queda sólo para el lector de pantalla. */
  sinRotulo?: boolean;
}) {
  const options = [{ value: '', label: vacio }, ...items.flatMap(item => (item.id ? [{ value: item.id, label: item.name }] : []))];
  return <div className="fmr-campo">
    {!sinRotulo && <label htmlFor={id}>{label}</label>}
    <Desplegable id={`${id}-lista`} botonId={id} label={label} ancho options={options} value={value ?? ''} disabled={disabled} onChange={onChange} />
  </div>;
}

/** Las aulas que pueden recibir una creación: propias y activas. */
export const aulasDestino = <T extends { role: string; archived?: boolean }>(classrooms: readonly T[]) =>
  classrooms.filter(room => room.role === 'teacher' && !room.archived);
