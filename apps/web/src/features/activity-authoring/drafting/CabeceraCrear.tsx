'use client';
import type { ReactNode } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton } from '../../../../../shared-ui/rediseno/index.ts';

/** Encabezado de «Crear con Foxy» y «Crear a mano»: volver, título, el otro camino y las etapas (actividades.js de la maqueta). */
export function CabeceraCrear({ titulo, sub, volver, onVolver, disabled, pasos, paso, onPaso, otro }: {
  titulo: string; sub: string; volver: string; onVolver: () => void; disabled?: boolean; pasos: readonly string[]; paso: number;
  /** Con esto, las etapas se pueden tocar. */
  onPaso?: (paso: number) => void;
  otro?: { pregunta: string; accion: string; onElegir: () => void };
}) {
  return <>
    <Boton tamano="ch" className="fmr-volver" disabled={disabled} onClick={onVolver}><FoxmindIcon name="arrow-left" />{volver}</Boton>
    <header className="fmr-crear-cab">
      <div>
        <h1>{titulo}</h1>
        <p>{sub}</p>
        {otro ? <p className="fmr-crear-otro">{otro.pregunta} <button type="button" className="fmr-enlace" disabled={disabled} onClick={otro.onElegir}>{otro.accion}</button></p> : null}
      </div>
      <ol className="fmr-tramo" aria-label="Etapas de edición">
        {pasos.map((label, index) => {
          const cuerpo: ReactNode = <><b>{index < paso ? <FoxmindIcon name="check" /> : index + 1}</b><span>{label}</span></>;
          return <li key={label} data-estado={index < paso ? 'hecho' : index === paso ? 'ahora' : undefined} aria-current={index === paso ? 'step' : undefined}>
            {onPaso ? <button type="button" disabled={disabled} onClick={() => onPaso(index)}>{cuerpo}</button> : <div className="fmr-tramo-paso">{cuerpo}</div>}
          </li>;
        })}
      </ol>
    </header>
  </>;
}
