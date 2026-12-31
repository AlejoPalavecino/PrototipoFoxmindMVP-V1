import type { ReactNode } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Rl } from '../../../../../shared-ui/rediseno/herramientas/index.ts';

/** Cómo va una pregunta en la hoja: respondida, bien, por completar o por repasar. */
export type EstadoPregunta = '' | 'res' | 'bien' | 'parcial' | 'mal';
export type TipoPregunta = 'SINGLE' | 'MULTIPLE' | 'TRUE_FALSE' | 'DEVELOPMENT_SHORT' | 'DEVELOPMENT_LONG' | 'DEVELOPMENT';

const tres = [0, 1, 2];
/** Las marcas de una pregunta según su tipo; `marcadas` son las posiciones elegidas o, en el desarrollo, los renglones escritos. */
function Marcas({ tipo, marcadas }: { tipo: TipoPregunta; marcadas: readonly number[] }) {
  const si = (n: number) => (marcadas.includes(n) ? '' : undefined);
  if (tipo === 'TRUE_FALSE') return <><em data-letra="V" data-x={si(0)} /><em data-letra="F" data-x={si(1)} /></>;
  if (tipo === 'SINGLE' || tipo === 'MULTIPLE') return <>{tres.map(n => <s key={n} data-redonda={tipo === 'SINGLE' ? '' : undefined} data-x={si(n)} />)}</>;
  return <><u data-x={si(0)} />{tipo === 'DEVELOPMENT_LONG' && <u data-x={si(1)} />}</>;
}

/**
 * La hoja de preguntas en chico: es la misma en la ventana, en la tarjeta del chat, al resolver y en el informe.
 * Con `boton`, cada pregunta se toca para ir.
 */
export function HojaPreguntas({ cuantas, tipoDe, estadoDe = () => '', marcasDe = () => [], boton, fila = false }: {
  cuantas: number; tipoDe: (n: number) => TipoPregunta | undefined; estadoDe?: (n: number) => EstadoPregunta; marcasDe?: (n: number) => readonly number[];
  boton?: { actual: number; duda: (n: number) => boolean; etiqueta: (n: number) => string; onIr: (n: number) => void };
  /** En fila, para el informe. */
  fila?: boolean;
}) {
  const cuadro = (n: number): ReactNode => {
    const estado = estadoDe(n), tipo = tipoDe(n);
    return <><b>{estado === 'bien' ? <FoxmindIcon name="check" /> : n + 1}</b><span aria-hidden="true"><Rl ws={[88, 54]} />{tipo && <Marcas tipo={tipo} marcadas={marcasDe(n)} />}</span></>;
  };
  return <div className="fmr-hq" data-columnas={Math.min(4, Math.ceil(cuantas / 5))} data-fila={fila ? '' : undefined}>
    {Array.from({ length: cuantas }, (_, n) => (boton
      ? <button key={n} type="button" className="fmr-hq-p" data-estado={estadoDe(n) || undefined} data-duda={boton.duda(n) ? '' : undefined}
        aria-current={boton.actual === n ? 'step' : undefined} aria-label={boton.etiqueta(n)} onClick={() => boton.onIr(n)}>{cuadro(n)}</button>
      : <div key={n} className="fmr-hq-p" data-estado={estadoDe(n) || undefined}>{cuadro(n)}</div>))}
  </div>;
}
