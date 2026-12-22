import type { ReactNode } from 'react';
import type { DeadlineResolution } from '../../../src/core/contracts/activities.ts';
import { Marca } from './controles.tsx';

/**
 * Campo de fecha y hora de un plazo, en la zona del aula. Lo usan la entrega de una actividad, la nueva entrega de un
 * estudiante y la primera entrega que habilita el docente: cada uno pone su texto, sus etiquetas de accesibilidad y las
 * clases de su hoja, y se ocupa de limpiar la resolución cuando cambia la hora.
 */
export function CampoPlazo({ etiqueta, aria, valor, onCambio, requerido = false, titulo, claseCampo, claseEntrada }: {
  etiqueta: ReactNode; aria: string; valor: string; onCambio: (valor: string) => void; requerido?: boolean; titulo?: string;
  claseCampo: string; claseEntrada?: string;
}) {
  return <label className={claseCampo} title={titulo}>{etiqueta}<input className={claseEntrada} aria-label={aria} type="datetime-local" step={60}
    required={requerido} value={valor} onChange={evento => onCambio(evento.target.value)} /></label>;
}

/** Elección de una de las dos horas que existen cuando la hora pedida se repite (cambio de horario). */
export function OcurrenciaPlazo({ resolucion, etiqueta, aria, elegida, onElegir, claseCampo, numerar = false }: {
  resolucion: DeadlineResolution | null; etiqueta: string; aria: string; elegida: number | null; onElegir: (minutos: number | null) => void;
  claseCampo: string; numerar?: boolean;
}) {
  if (resolucion?.reason !== 'AMBIGUOUS') return null;
  return <fieldset className={`fmr-ocurrencia ${claseCampo}`} aria-label={aria}><legend>{etiqueta}</legend>
    {resolucion.choices.map((opcion, posicion) => <Marca key={opcion.instant} radio name={aria} checked={elegida === opcion.offsetMinutes}
      onChange={() => onElegir(opcion.offsetMinutes)}>{numerar ? `${posicion + 1} · ` : ''}{opcion.offset} · {opcion.instant}</Marca>)}
  </fieldset>;
}
