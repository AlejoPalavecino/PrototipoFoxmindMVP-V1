import type { ReactNode } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { TildeOpcion } from '../../../../../shared-ui/rediseno/index.ts';

export type MetodoPlan = 'ai' | 'manual';
const metodos: { value: MetodoPlan; icono: ReactNode; titulo: string; detalle: string }[] = [
  { value: 'ai', icono: <FoxmindIcon name="spark" />, titulo: 'Prepararlo con Foxy', detalle: 'Lee tu programa y te propone unidades y temas para revisar.' },
  { value: 'manual', icono: <FoxmindIcon name="edit" />, titulo: 'Armarlo a mano', detalle: 'Escribís vos las unidades y los temas, con tu programa como referencia.' },
];

/** Cómo se arma el recorrido. El programa es obligatorio en los dos casos: hasta que no está aprobado no se elige. */
export function MetodoRecorrido({ metodo, listo, onElegir }: { metodo: MetodoPlan | null; listo: boolean; onElegir: (metodo: MetodoPlan) => void }) {
  return <>
    <fieldset className="fmr-asist-metodos" disabled={!listo}>
      <legend>¿Cómo querés preparar el recorrido?</legend>
      <p>Elegí el punto de partida. Vas a poder editar todo después.</p>
      {metodos.map(item => (
        <label key={item.value} className="fmr-asist-metodo">
          <input type="radio" name="plan-method" value={item.value} checked={metodo === item.value} onChange={() => onElegir(item.value)} />
          <span className="fmr-asist-metodo-icono">{item.icono}</span>
          <span>
            <b>{item.titulo}</b>
            <small>{item.detalle}</small>
          </span>
          <TildeOpcion />
        </label>
      ))}
    </fieldset>
    {listo ? null : <p className="fmr-asist-pista">Primero cargá el programa para elegir cómo seguir.</p>}
  </>;
}
