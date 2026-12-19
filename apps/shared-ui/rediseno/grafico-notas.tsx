/** Una nota publicada, con el rótulo de su actividad. */
export interface PuntoNota { rotulo: string; nota: number }

const ANCHO = 440, ALTO = 160, IZQ = 30, DER = 16, ARRIBA = 18, ABAJO = 28;
const formato = (valor: number) => valor.toLocaleString('es-AR', { maximumFractionDigits: 2 });
const corto = (texto: string) => (texto.length > 12 ? `${texto.slice(0, 11).trimEnd()}…` : texto);

/**
 * Gráfico de notas publicadas de la maqueta (`FM.grafNotas`): una línea de 0 a 10 en el orden recibido. Sin línea de aprobación:
 * la especificación no fija un umbral automático. Con más de seis puntos, o con `leyenda`, los rótulos pasan a ser números y la lista
 * numerada va debajo.
 */
export function GraficoNotas({ puntos, titulo = 'Notas publicadas', leyenda = false }: { puntos: PuntoNota[]; titulo?: string; leyenda?: boolean }) {
  if (!puntos.length) return null;
  const paso = (ANCHO - IZQ - DER - 40) / Math.max(puntos.length - 1, 1);
  const x = (i: number) => (puntos.length === 1 ? (ANCHO + IZQ - DER) / 2 : IZQ + 20 + i * paso);
  const y = (valor: number) => ARRIBA + (10 - Math.max(0, Math.min(10, valor))) * ((ALTO - ARRIBA - ABAJO) / 10);
  const numerados = leyenda || puntos.length > 6;
  const grafico = (
    <svg className="fmr-graf-notas" viewBox={`0 0 ${ANCHO} ${ALTO}`} {...(leyenda ? { 'aria-hidden': true as const } : {
      role: 'img', 'aria-label': `${titulo}: ${puntos.map(punto => `${punto.rotulo}, ${formato(punto.nota)}`).join('; ')}` })}>
      <line className="fmr-graf-eje" x1={IZQ} x2={ANCHO - 8} y1={y(0)} y2={y(0)} />
      <line className="fmr-graf-guia" x1={IZQ} x2={ANCHO - 8} y1={y(10)} y2={y(10)} />
      <text x="4" y={y(0) + 4}>0</text>
      <text x="0" y={y(10) + 4}>10</text>
      {puntos.length > 1 ? <polyline className="fmr-graf-linea" points={puntos.map((punto, i) => `${x(i)},${y(punto.nota)}`).join(' ')} /> : null}
      {puntos.map((punto, i) => (
        <g key={i}>
          <circle className="fmr-graf-punto" cx={x(i)} cy={y(punto.nota)} r="4.5" />
          <text className="fmr-graf-valor" x={x(i)} y={y(punto.nota) - 10} textAnchor="middle">{formato(punto.nota)}</text>
          <text x={x(i)} y={ALTO - 6} textAnchor="middle">{numerados ? i + 1 : corto(punto.rotulo)}</text>
        </g>
      ))}
    </svg>
  );
  if (!numerados) return grafico;
  // Los números del eje remiten a esta lista. Con `leyenda`, la lista es la versión accesible (nombre, nota y un medidor por
  // actividad) y el dibujo queda oculto a los lectores; si no, el texto alternativo del gráfico ya nombra cada actividad.
  return <div className="fmr-graf-notas-caja">{grafico}
    <ol className="fmr-graf-rotulos" aria-hidden={leyenda ? undefined : true}>{puntos.map((punto, i) => <li key={i}>
      <b aria-hidden="true">{i + 1}</b> {punto.rotulo}{leyenda ? <> <strong>{formato(punto.nota)}</strong>
        <meter className="fmr-solo-lector" min={0} max={10} value={punto.nota} aria-label={punto.rotulo} /></> : null}
    </li>)}</ol></div>;
}

/**
 * Tira de entregas de la maqueta (`.entregas-tira`): una celda por entrega esperada, primero las hechas. Sólo cuenta: no dice qué
 * actividad es cada celda. Con más de doce se dibuja como una barra proporcional. Sin `etiqueta` es decorativa y la cifra va al lado.
 */
export function TiraEntregas({ hechas, total, etiqueta, rotulos = false }: { hechas: number; total: number; etiqueta?: string; rotulos?: boolean }) {
  if (!total) return null;
  const listas = Math.max(0, Math.min(hechas, total));
  const accesible = etiqueta ? { role: 'img' as const, 'aria-label': etiqueta } : { 'aria-hidden': true as const };
  if (total > 12) return <span className="fmr-tira fmr-tira-barra" {...accesible}><i data-hecha="" style={{ flexGrow: listas }} /><i style={{ flexGrow: total - listas }} /></span>;
  return <span className="fmr-tira" data-rotulos={rotulos && total <= 6 ? '' : undefined} {...accesible}>
    {Array.from({ length: total }, (_, i) => <i key={i} data-hecha={i < listas ? '' : undefined}>{rotulos && total <= 6 ? (i < listas ? 'Entregada' : 'Falta') : null}</i>)}
  </span>;
}
