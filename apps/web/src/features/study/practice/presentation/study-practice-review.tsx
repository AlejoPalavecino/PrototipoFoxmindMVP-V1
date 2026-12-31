import type { RefObject } from 'react';
import { Boton } from '../../../../../../shared-ui/rediseno/index.ts';
import { conMayuscula, type nombrePractica } from './study-practice-nombres.ts';

/** Antes de terminar, cuando se corrige al final: qué falta responder y dónde quedó una duda. */
export function renderStudyPracticeReview({ nombre, heading, faltan, dudas, busy, onIr }: {
  nombre: ReturnType<typeof nombrePractica>; heading: RefObject<HTMLElement | null>;
  /** Posiciones sin responder y marcadas «No estoy seguro». */ faltan: readonly number[]; dudas: readonly number[];
  busy: boolean; onIr: (index: number) => void;
}) {
  const botones = (indices: readonly number[]) => <div className="fmr-es-chips">
    {indices.map(i => <Boton key={i} tamano="ch" disabled={busy} onClick={() => onIr(i)}>{`${conMayuscula(nombre.unidad)} ${i + 1}`}</Boton>)}
  </div>;
  return (<section className="fmr-es-preg fmr-es-revisar">
    <h3 ref={heading as RefObject<HTMLHeadingElement>} tabIndex={-1}>
      {!faltan.length ? 'Respondiste todo' : faltan.length === 1 ? `Te falta ${nombre.una}` : `Te faltan ${faltan.length}`}
    </h3>
    <p>{faltan.length ? `Para terminar tenés que responder ${nombre.todas}.` : 'Si querés, volvé a mirar algo antes de terminar.'}</p>
    {faltan.length > 0 && botones(faltan)}
    {dudas.length > 0 && <><h4>No estabas seguro en</h4>{botones(dudas)}</>}
  </section>);
}
