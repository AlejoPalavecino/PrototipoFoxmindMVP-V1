import { useId } from 'react';
import type { EvaluationRubric as Rubric } from '../../../../../../src/core/domain/grading/evaluation-rubric.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton } from '../../../../../shared-ui/rediseno/index.ts';

/** La rúbrica en una tabla: criterio, qué se espera ver y cuánto pesa (.rubrica de la maqueta). */
export function EvaluationRubric({ criteria }: { criteria?: Rubric }) {
  if (!criteria?.length) return null;
  // Sin descripciones, la columna sería una fila de guiones.
  const descriptos = criteria.some(criterion => criterion.description);
  return <div className="fmr-rubrica-caja" role="region" aria-label="Rúbrica de evaluación" tabIndex={0}>
    <table className="fmr-rubrica-t">
      <thead><tr><th scope="col">Criterio</th>{descriptos && <th scope="col">Qué se espera ver</th>}<th scope="col">Peso</th></tr></thead>
      <tbody>{criteria.map((criterion, index) => <tr key={index}>
        <th scope="row">{criterion.name}</th>
        {descriptos && <td>{criterion.description || '—'}</td>}
        <td><span className="fmr-peso"><span className="fmr-peso-barra" aria-hidden="true"><i style={{ width: `${criterion.weight}%` }} /></span>{criterion.weight} %</span></td>
      </tr>)}</tbody>
    </table>
  </div>;
}

/** La misma rúbrica en corto, para el costado de la actividad: cada criterio con su peso (.rub-corta). */
export function RubricaCorta({ criteria }: { criteria: Rubric }) {
  return <ul className="fmr-rub-corta">{criteria.map((criterion, index) => <li key={index}><span>{criterion.name}</span><strong>{criterion.weight} %</strong></li>)}</ul>;
}

/** Editor de la rúbrica: título con la suma, un bloque por criterio y las acciones debajo (.ed-rub de la maqueta). */
export function EvaluationRubricEditor({ criteria, onChange, disabled }: { criteria: Rubric; onChange: (criteria: Rubric) => void; disabled?: boolean }) {
  const base = useId();
  const total = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
  const rows = criteria.length ? criteria : [{ name: '', description: '', weight: 0 }];
  const cambiar = (index: number, patch: Partial<Rubric[number]>) => onChange(rows.map((row, i) => i === index ? { ...row, ...patch } : row));
  return <fieldset className="fmr-rubrica" disabled={disabled} aria-label="Rúbrica de evaluación">
    <div className="fmr-rubrica-cab">
      <div><h2 className="fmr-crear-sec">Rúbrica</h2><p className="fmr-ayuda">Qué vas a observar y cuánto pesa cada criterio.</p></div>
      <p className="fmr-rubrica-total" data-justa={total === 100 || undefined} role="status">
        <span className="fmr-peso-barra" aria-hidden="true"><i style={{ width: `${Math.min(Math.max(total, 0), 100)}%` }} /></span>
        <strong>{total} %</strong><span>{total === 100 ? 'Suma justa' : total < 100 ? `Faltan ${100 - total}` : `Sobran ${total - 100}`}</span></p>
    </div>
    {rows.map((criterion, index) => <div className="fmr-rubrica-criterio" key={index}>
      <div className="fmr-campo"><label htmlFor={`${base}-c${index}`}>Criterio {index + 1}</label>
        <input id={`${base}-c${index}`} className="fmr-entrada" placeholder="Qué observás" maxLength={120} required value={criterion.name}
          onChange={event => cambiar(index, { name: event.target.value })} /></div>
      <div className="fmr-campo"><label htmlFor={`${base}-p${index}`}>Peso</label>
        <div className="fmr-con-sufijo"><input id={`${base}-p${index}`} className="fmr-entrada" aria-label={`Peso del criterio ${index + 1} (%)`} type="number" inputMode="numeric"
          min={1} max={100} step={1} required value={criterion.weight || ''} onChange={event => cambiar(index, { weight: Number(event.target.value) })} /><span aria-hidden="true">%</span></div></div>
      {rows.length > 1 ? <button type="button" className="fmr-icono" aria-label={`Quitar criterio ${index + 1}`} onClick={() => onChange(rows.filter((_, i) => i !== index))}>
        <FoxmindIcon name="trash" /></button> : <span />}
      <div className="fmr-campo fmr-rubrica-ancho"><label htmlFor={`${base}-e${index}`}>Qué se espera ver</label>
        <textarea id={`${base}-e${index}`} className="fmr-entrada" aria-label={`Qué se espera ver en el criterio ${index + 1}`} rows={2} maxLength={1000} value={criterion.description}
          onChange={event => cambiar(index, { description: event.target.value })} /></div>
    </div>)}
    <div className="fmr-crear-acciones">
      <Boton tamano="ch" disabled={disabled || rows.length >= 12} onClick={() => onChange([...rows, { name: '', description: '', weight: 0 }])}><FoxmindIcon name="plus" />Agregar criterio</Boton>
      {total !== 100 && rows.length > 1 ? <Boton tamano="ch" variante="plano" disabled={disabled} onClick={() => {
        const cada = Math.floor(100 / rows.length), resto = 100 % rows.length;
        onChange(rows.map((row, index) => ({ ...row, weight: cada + (index < resto ? 1 : 0) })));
      }}>Repartir en partes iguales</Boton> : null}
    </div>
  </fieldset>;
}
