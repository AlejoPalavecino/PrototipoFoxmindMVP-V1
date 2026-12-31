import type { ReactNode } from 'react';

// «Así va a quedar»: las piezas de la hoja en miniatura. No adelantan contenido: sólo muestran la forma de lo elegido.
// Tomado de `mini` en design/foxy-herramientas/js/herramientas.js.

/** Renglones: el ancho de cada uno, en porcentaje. */
export const Rl = ({ ws }: { ws: readonly number[] }) => <>{ws.map((w, i) => <i key={i} className="fmr-foxy-rl" style={{ width: `${w}%` }} />)}</>;
export const Glosa = ({ tono, children }: { tono?: 'ojo' | 'palabra'; children: ReactNode }) => <div className="fmr-foxy-glosa" data-tono-glosa={tono}>{children}</div>;
export const Consignas = ({ n, guiada, ws = [92, 60] }: { n: number; guiada?: boolean; ws?: readonly number[] }) => <>{Array.from({ length: n }, (_, i) =>
  <div key={i} className="fmr-foxy-pre"><b>{i + 1}</b><span>{guiada && <u />}<Rl ws={ws} /></span></div>)}</>;

/** La hoja sola: también la usa la espera, mientras Foxy trabaja. */
export function PapelFoxy({ tipo, titulo, children }: { tipo: string; /** Sin título, la hoja empieza por su contenido. */ titulo?: string; children: ReactNode }) {
  return <div className="fmr-foxy-papel"><div className="fmr-foxy-franja"><span>FoxMind</span><span>{tipo}</span></div>{titulo !== undefined && <h4>{titulo || 'Tu tema'}</h4>}{children}</div>;
}

/** La hoja sobre la mesa, con las que van detrás y lo que se dice debajo. `clave` cambia con cada elección y mueve la hoja. */
export function PreviaFoxy({ clave, atras = [], hoja, resumen, notas = [] }: {
  clave: string; atras?: readonly string[]; hoja: ReactNode; resumen: string; notas?: readonly (string | false | undefined)[];
}) {
  return <div className="fmr-foxy-previa">
    <div key={clave} className="fmr-foxy-hojas" data-atras={atras.length} aria-hidden="true">
      {atras.map((nombre, i) => <div key={nombre} className="fmr-foxy-detras" data-i={i + 1}><span>{nombre}</span></div>).reverse()}
      {hoja}
    </div>
    <div className="fmr-foxy-mesa-pie" aria-live="polite"><p><b>{resumen}</b></p>{notas.filter(nota => !!nota).map(nota => <p key={nota as string}>{nota}</p>)}</div>
  </div>;
}
