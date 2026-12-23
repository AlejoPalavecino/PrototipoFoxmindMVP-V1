import type { CSSProperties, ReactNode } from 'react';
import type { FoxyDiagram } from '../../../src/core/domain/foxy/visual.ts';
import { diagramTypeOf } from '../../../src/core/domain/foxy/diagram-catalog.ts';
import { FoxmindIcon } from '../FoxmindIcon';
import {
  causeFigure, cellKey, centralNode, childrenOf, closeTo, differentRows, mapFigure, nodeKey, processColumns, tonosEsquema, type CauseLink, type DiagramSelection, type TonoEsquema,
} from '../diagram-figure.ts';

/** Un dibujo por tipo de esquema v3, en HTML, como la maqueta (esquemas.js y docs.css). Estilos en esquemas.css. */
/** Casillero oculto en «Ponete a prueba»: su número, lo elegido y, una vez comprobado, si está bien y qué iba. */
export type MaskedSlot = { number: number; pick?: string; correct?: boolean; active?: boolean; answer?: string };

export type DiagramCanvasProps = {
  diagram: FoxyDiagram;
  label: string;
  selection?: DiagramSelection;
  onSelect?(selection: DiagramSelection): void;
  masked?: ReadonlyMap<string, MaskedSlot>;
  /** En «Ponete a prueba», tocar un casillero (índice desde 0). */
  onSlot?(index: number): void;
  /** En Presentar: qué partes (o filas de un cuadro) ya se mostraron. */
  shown?(kind: 'node' | 'row', index: number): boolean;
  /** Cuadro comparativo: «Resaltar diferencias» marca las filas con valores distintos y apaga las iguales. */
  diferencias?: boolean;
  /** Árbol: ramas abiertas. Sin esto se ve entero. */
  abiertas?: ReadonlySet<string>;
  onBranch?(id: string): void;
};
type Dibujo = Omit<DiagramCanvasProps, 'label'> & { tonos: readonly TonoEsquema[] };

const clases = (...values: (string | false | undefined)[]) => values.filter(Boolean).join(' ');
const vars = (values: Record<string, string | number>) => values as CSSProperties;
const comun = (value: string) => value.normalize('NFC').toLocaleLowerCase('es');

function Hueco({ slot, onSlot }: { slot: MaskedSlot; onSlot?(index: number): void }) {
  const checked = slot.correct !== undefined;
  return <>
    <button type="button" data-h={slot.number} disabled={checked} aria-pressed={Boolean(slot.active)} onClick={() => onSlot?.(slot.number - 1)}
      className={clases('fmr-esq-hueco', checked && (slot.correct ? 'fmr-esq-bien' : 'fmr-esq-mal'))}
      aria-label={`Casillero ${slot.number}: ${slot.pick ?? 'vacío'}${checked ? slot.correct ? ', correcto' : ', incorrecto' : ''}`}>
      {checked && <FoxmindIcon name={slot.correct ? 'check' : 'close'} />}{slot.pick ?? '¿?'}
    </button>
    {slot.correct === false && <small className="fmr-esq-era">Era: {slot.answer}</small>}
  </>;
}

/** Foxy: en el centro de un mapa o de un árbol, y en el paso por el que vas. */
const Foxy = ({ clase }: { clase: string }) => <img className={clase} src="/foxmind/foxy.webp" alt="" width={44} height={44} />;

/** Una parte: botón al explorar, casillero al ponerse a prueba, caja al presentar. */
function Nodo({ dibujo, index, clase, vivo = true, antes, sub, rama }: {
  dibujo: Dibujo; index: number; clase?: string; vivo?: boolean; antes?: ReactNode; sub?: string;
  rama?: { id: string; abierta: boolean };
}) {
  const node = dibujo.diagram.nodes[index]!, slot = dibujo.masked?.get(nodeKey(index)), tono = dibujo.tonos[index];
  if (tono === 'centro') antes = <>{antes}<Foxy clase="fmr-esq-cara" /></>;
  const on = dibujo.selection?.kind === 'node' && dibujo.selection.index === index;
  if (dibujo.shown && !dibujo.shown('node', index)) {
    return <div className={clases('fmr-esq-n', clase, 'fmr-esq-espera')} aria-hidden="true"><span className="fmr-esq-t"><strong>{node.label}</strong></span></div>;
  }
  const texto = <span className="fmr-esq-t">
    {slot ? <Hueco slot={slot} onSlot={dibujo.onSlot} /> : <strong>{node.label}</strong>}
    {sub && !(slot && comun(sub).includes(comun(node.label))) && <small>{sub}</small>}
  </span>;
  if (slot || !dibujo.onSelect) return <div data-tono={tono} className={clases('fmr-esq-n', clase, on && 'fmr-esq-on')}>{antes}{texto}</div>;
  return <button type="button" data-i={index} data-tono={tono} aria-pressed={on} aria-expanded={rama?.abierta}
    className={clases('fmr-esq-n', clase, on && 'fmr-esq-on', !vivo && 'fmr-esq-lejos')}
    onClick={() => { if (rama) dibujo.onBranch?.(rama.id); dibujo.onSelect!({ kind: 'node', index }); }}>{antes}{texto}</button>;
}

function Mapa(dibujo: Dibujo) {
  const { diagram, selection } = dibujo, figure = mapFigure(diagram), centro = centralNode(diagram), cerca = dibujo.shown ? undefined : closeTo(diagram, selection);
  const at = new Map(diagram.nodes.map((node, index) => [node.id, index]));
  const visible = (index: number) => !dibujo.shown || dibujo.shown('node', index);
  const links = figure.links.filter(link => visible(at.get(diagram.edges[link.index]!.from)!) && visible(at.get(diagram.edges[link.index]!.to)!));
  const estado = (index: number) => cerca && (cerca.edges.has(index) ? 'fmr-esq-on' : 'fmr-esq-lejos');
  return <div className={clases('fmr-esq-mapa', figure.columns === 4 && 'fmr-esq-mapa-grande')} style={vars({ '--fmr-c': figure.columns, '--fmr-f': figure.rows })}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {['fmr-esq-senda', 'fmr-esq-huella'].flatMap(capa => links.map(link => <line key={`${capa}${link.index}`} className={clases(capa, estado(link.index))}
        x1={link.x1 * 100} y1={link.y1 * 100} x2={link.x2 * 100} y2={link.y2 * 100} />))}
    </svg>
    {figure.places.map((place, index) => <div key={index} className={clases('fmr-esq-lugar', index === centro && 'fmr-esq-medio')}
      style={vars({ '--fmr-x': place.column + 1, '--fmr-y': place.row + 1 })}>
      <Nodo dibujo={dibujo} index={index} clase={index === centro ? 'fmr-esq-centro' : undefined} vivo={!cerca || cerca.nodes.has(diagram.nodes[index]!.id)} />
    </div>)}
    {links.map(link => {
      const edge = diagram.edges[link.index]!, from = diagram.nodes[at.get(edge.from)!]!.label, to = diagram.nodes[at.get(edge.to)!]!.label;
      // La relación lleva el color de la idea que une al centro.
      const tono = dibujo.tonos[at.get(at.get(edge.from) === centro ? edge.to : edge.from)!];
      const style = { left: `${link.x * 100}%`, top: `${link.y * 100}%` }, flecha = <i style={{ rotate: `${link.angle}deg` }}><FoxmindIcon name="arrow-right" /></i>;
      if (!dibujo.onSelect) return <span key={link.index} data-tono={tono} className={clases('fmr-esq-rel', link.short && 'fmr-esq-corta')} style={style}>{edge.label}{flecha}</span>;
      return <button key={link.index} type="button" data-r={link.index} data-tono={tono} className={clases('fmr-esq-rel', link.short && 'fmr-esq-corta', estado(link.index))} style={style}
        aria-pressed={selection?.kind === 'edge' && selection.index === link.index} aria-label={`Relación: ${from} ${edge.label} ${to}`}
        onClick={() => dibujo.onSelect!({ kind: 'edge', index: link.index })}>{edge.label}{flecha}</button>;
    })}
  </div>;
}

function Rama({ dibujo, index }: { dibujo: Dibujo; index: number }) {
  const { diagram, abiertas } = dibujo, id = diagram.nodes[index]!.id, hijas = childrenOf(diagram, id);
  const abierta = !abiertas || abiertas.has(id);
  if (!hijas.length) return <li><Nodo dibujo={dibujo} index={index} clase="fmr-esq-hoja" /></li>;
  return <li className={clases('fmr-esq-rama', abierta && 'fmr-esq-abierta')}>
    <div className="fmr-esq-tronco"><Nodo dibujo={dibujo} index={index} rama={abiertas && { id, abierta }}
      antes={abiertas && <i className="fmr-esq-pliegue"><FoxmindIcon name={abierta ? 'chevron-down' : 'chevron-right'} /></i>}
      sub={abierta ? undefined : `${hijas.length} ${hijas.length === 1 ? 'parte' : 'partes'} adentro`} /></div>
    {abierta && <ul>{hijas.map(hija => <Rama key={hija} dibujo={dibujo} index={hija} />)}</ul>}
  </li>;
}
function Arbol(dibujo: Dibujo) {
  const raiz = centralNode(dibujo.diagram) ?? 0;
  return <div className="fmr-esq-arbol">
    <div className="fmr-esq-tronco"><Nodo dibujo={dibujo} index={raiz} clase="fmr-esq-centro" /></div>
    <ul>{childrenOf(dibujo.diagram, dibujo.diagram.nodes[raiz]!.id).map(hija => <Rama key={hija} dibujo={dibujo} index={hija} />)}</ul>
  </div>;
}

function Proceso(dibujo: Dibujo) {
  const { diagram, selection, onSelect } = dibujo, paso = selection?.kind === 'node' ? selection.index : 0;
  const vuelta = diagramTypeOf(diagram) === 'CYCLE' ? diagram.edges.find(edge => edge.to === diagram.nodes[0]!.id) : undefined;
  return <div className="fmr-esq-proceso">
    <ol data-c={processColumns(diagram.nodes.length)}>
      {diagram.nodes.map((node, index) => {
        const visto = !onSelect || index <= paso;
        return <li key={node.id} className={clases(!visto && 'fmr-esq-luego', selection && index === paso && 'fmr-esq-ahora')}>
          {selection && index === paso && <Foxy clase="fmr-esq-aca" />}
          <Nodo dibujo={dibujo} index={index} vivo={visto} antes={<b className="fmr-esq-num">{index + 1}</b>} sub={visto ? node.explanation : 'Todavía no llegaste'} />
        </li>;
      })}
    </ol>
    {vuelta && (!dibujo.shown || dibujo.shown('node', diagram.nodes.length - 1)) && <p className="fmr-esq-vuelta">
      <FoxmindIcon name="refresh" /><span>{dibujo.masked?.size || !vuelta.label ? 'Del último paso se vuelve al primero'
        : `${diagram.nodes.at(-1)!.label} ${vuelta.label} ${diagram.nodes[0]!.label}`}</span></p>}
  </div>;
}

function Tiempo(dibujo: Dibujo) {
  const { diagram, selection } = dibujo;
  return <div className="fmr-esq-tiempo"><ol style={vars({ '--fmr-c': diagram.nodes.length })}>
    {diagram.nodes.map((node, index) => <li key={node.id} className={index % 2 ? 'fmr-esq-abajo' : 'fmr-esq-arriba-linea'}>
      <span className="fmr-esq-cuando" data-tono={dibujo.tonos[index]}>{node.when ?? index + 1}</span>
      {selection?.kind === 'node' && selection.index === index && <Foxy clase="fmr-esq-aca" />}
      <Nodo dibujo={dibujo} index={index} vivo={!selection || Boolean(dibujo.shown) || selection.index === index} />
    </li>)}
  </ol></div>;
}

function Cuadro(dibujo: Dibujo) {
  const { diagram, selection, onSelect, masked } = dibujo, distintas = dibujo.diferencias ? differentRows(diagram) : undefined;
  const columna = selection?.kind === 'node' ? selection.index : -1, fila = selection?.kind === 'row' ? selection.index : -1;
  const nada = Boolean(dibujo.shown) || (columna < 0 && fila < 0);
  return <div role="table" aria-label={diagram.title} className={clases('fmr-esq-cuadro', distintas && 'fmr-esq-comparado')} style={vars({ '--fmr-c': diagram.nodes.length })}>
    <div role="row" className="fmr-esq-fila"><span role="columnheader" className="fmr-esq-esquina">Criterio</span>
      {diagram.nodes.map((node, index) => <div role="columnheader" key={node.id}>
        <Nodo dibujo={{ ...dibujo, shown: undefined }} index={index} clase="fmr-esq-columna" vivo={nada || columna === index || fila >= 0} /></div>)}
    </div>
    {diagram.criteria?.map((criterion, row) => {
      if (dibujo.shown && !dibujo.shown('row', row)) return <div key={row} className="fmr-esq-fila" aria-hidden="true">
        {[criterion.label, ...criterion.values].map((value, at) => <span key={at} className="fmr-esq-celda fmr-esq-espera">{value}</span>)}</div>;
      const on = fila === row, cabeza = clases('fmr-esq-n fmr-esq-criterio', on && 'fmr-esq-on', !nada && !on && columna < 0 && 'fmr-esq-lejos');
      const titulo = <span className="fmr-esq-t"><strong>{criterion.label}</strong></span>;
      return <div role="row" key={row} className={clases('fmr-esq-fila', distintas && (distintas[row] ? 'fmr-esq-distinta' : 'fmr-esq-igual'))}>
        <div role="rowheader">{onSelect ? <button type="button" data-f={row} aria-pressed={on} className={cabeza} onClick={() => onSelect({ kind: 'row', index: row })}>{titulo}</button>
          : <div className={cabeza}>{titulo}</div>}</div>
        {criterion.values.map((value, column) => {
          const slot = masked?.get(cellKey(row, column)), elegida = on || columna === column;
          return <div role="cell" key={column} data-tono={dibujo.tonos[column]} className={clases('fmr-esq-celda', elegida && 'fmr-esq-on', !nada && !elegida && 'fmr-esq-lejos')}>
            {slot ? <span className="fmr-esq-t"><Hueco slot={slot} onSlot={dibujo.onSlot} /></span> : value}
            {column === criterion.values.length - 1 && distintas && <em className="fmr-esq-marca">
              {distintas[row] ? 'Acá se distinguen' : diagram.nodes.length === 2 ? 'Igual en los dos' : 'Igual en todos'}</em>}
          </div>;
        })}
      </div>;
    })}
  </div>;
}

/** Tramo de flecha entre dos columnas: recto si queda en la misma fila, curvo si cambia. */
function Tramo({ link, columns, rows, clase }: { link: CauseLink; columns: number; rows: number; clase?: string }) {
  const y = (value: number) => (value + 0.5) / rows * 100, sube = link.to < link.from, llano = link.to === link.from;
  return <span aria-hidden="true" className={clases('fmr-esq-tramo', link.pass && 'fmr-esq-paso', clase)}
    style={{ ...vars({ '--fmr-x': link.column, '--fmr-c': columns }), top: `${Math.min(y(link.from), y(link.to))}%`, height: llano ? undefined : `${Math.abs(y(link.to) - y(link.from))}%` }}>
    {!llano && <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d={sube ? 'M0 100C60 100 40 0 100 0' : 'M0 0C60 0 40 100 100 100'} /></svg>}
  </span>;
}
function Causas(dibujo: Dibujo) {
  const { diagram, selection } = dibujo, figure = causeFigure(diagram), cerca = dibujo.shown ? undefined : closeTo(diagram, selection);
  const visible = (id: string) => !dibujo.shown || dibujo.shown('node', diagram.nodes.findIndex(node => node.id === id));
  const estado = (index: number) => cerca && (cerca.edges.has(index) ? 'fmr-esq-on' : 'fmr-esq-lejos');
  const titulo = (column: number) => column === 0 ? 'Causa' : figure.columns === 2 ? 'Consecuencia' : column === figure.columns - 1 ? 'Cómo termina' : 'Qué provoca';
  return <div className={clases('fmr-esq-causas', !figure.straight && 'fmr-esq-unidas')} style={vars({ '--fmr-c': figure.columns, '--fmr-f': figure.rows * 2 })}>
    <div className="fmr-esq-cab" aria-hidden="true">{Array.from({ length: figure.columns }, (_, column) => <span key={column}>{titulo(column)}</span>)}</div>
    <div className="fmr-esq-cadenas">
      {!figure.straight && figure.links.map((link, at) => visible(diagram.edges[link.index]!.from) && visible(diagram.edges[link.index]!.to)
        && <Tramo key={at} link={link} columns={figure.columns} rows={figure.rows} clase={estado(link.index)} />)}
      {figure.cells.map(cell => {
        const id = diagram.nodes[cell.node]!.id, lejos = cerca && !cerca.nodes.has(id);
        return <div key={id} className={clases('fmr-esq-eslabon', cell.first && 'fmr-esq-inicio')} style={vars({ '--fmr-x': cell.column + 1, '--fmr-y': cell.row * 2 + 1 })}>
          {!cell.entry && visible(id) && <i
            className={clases('fmr-esq-flecha', cerca && (lejos ? 'fmr-esq-lejos' : 'fmr-esq-on'))}><FoxmindIcon name={figure.straight ? 'arrow-right' : 'chevron-right'} /></i>}
          <Nodo dibujo={dibujo} index={cell.node} vivo={!lejos} clase={cell.entry ? undefined : cell.exit ? 'fmr-esq-final' : 'fmr-esq-efecto'} />
        </div>;
      })}
    </div>
  </div>;
}

export function DiagramCanvas({ label, ...props }: DiagramCanvasProps) {
  const dibujo: Dibujo = { ...props, tonos: tonosEsquema(props.diagram) };
  const type = diagramTypeOf(dibujo.diagram);
  const Figura = { CONCEPT_MAP: Mapa, TREE: Arbol, PROCESS: Proceso, CYCLE: Proceso, TIMELINE: Tiempo, COMPARISON: Cuadro, CAUSE_EFFECT: Causas }[type];
  return <div className="fmr-esq-lienzo" role="group" aria-label={label} tabIndex={-1}><div className="fmr-esq-dibujo"><Figura {...dibujo} /></div></div>;
}
