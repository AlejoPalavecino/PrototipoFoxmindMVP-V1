import type { KeyboardEvent, ReactNode, Ref } from 'react';
import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { layoutFont, wrapText, type DiagramLayout, type Point } from '../../src/core/domain/foxy/diagram-layout.ts';
import { diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import styles from './typed-diagram.module.css';

/** F4 (D1): dibujo de un esquema v3 con la geometría de `diagramLayout`, la misma del PNG. */
export type DiagramSelection = { kind: 'node' | 'edge' | 'row'; index: number };
/** Casillero oculto en «Ponete a prueba»: número visible y, una vez comprobado, lo elegido. */
export type MaskedSlot = { number: number; pick?: string; correct?: boolean; active?: boolean };

export type DiagramCanvasProps = {
  diagram: FoxyDiagram;
  layout: DiagramLayout;
  label: string;
  selection?: DiagramSelection;
  onSelect?(selection: DiagramSelection): void;
  masked?: ReadonlyMap<string, MaskedSlot>;
  /** 10f: en «Ponete a prueba», tocar un casillero (índice desde 0). */
  onSlot?(index: number): void;
  /** En Presentar: qué nodos (o filas de un cuadro) ya se mostraron. */
  shown?(kind: 'node' | 'row', index: number): boolean;
  /** Cuadro comparativo: «Resaltar diferencias» marca las filas con valores distintos y apaga las iguales. */
  diferencias?: boolean;
  svgRef?: Ref<SVGSVGElement>;
};

/** El nodo que la maqueta pinta como centro: el más conectado en un mapa, la raíz en un árbol. */
export function centralNode(diagram: FoxyDiagram): number | undefined {
  const type = diagramTypeOf(diagram);
  if (type === 'TREE') {
    const root = diagram.nodes.findIndex(node => !diagram.edges.some(edge => edge.to === node.id));
    return root < 0 ? undefined : root;
  }
  if (type !== 'CONCEPT_MAP' || !diagram.nodes.length) return undefined;
  const degree = diagram.nodes.map(node => diagram.edges.filter(edge => edge.from === node.id || edge.to === node.id).length);
  return degree.indexOf(Math.max(...degree));
}

/** «Explorar»: lo que queda cerca de lo elegido (el nodo y sus vecinos, o los extremos de una relación); el resto se atenúa. */
export function closeTo(diagram: FoxyDiagram, selection?: DiagramSelection): { nodes: Set<string>; edges: Set<number> } | undefined {
  if (!selection || (selection.kind !== 'node' && selection.kind !== 'edge') || diagramTypeOf(diagram) === 'COMPARISON') return undefined;
  if (selection.kind === 'edge') {
    const edge = diagram.edges[selection.index];
    return edge && { nodes: new Set([edge.from, edge.to]), edges: new Set([selection.index]) };
  }
  const id = diagram.nodes[selection.index]?.id;
  if (!id) return undefined;
  const edges = new Set(diagram.edges.flatMap((edge, index) => edge.from === id || edge.to === id ? [index] : []));
  return { nodes: new Set([id, ...[...edges].flatMap(index => [diagram.edges[index]!.from, diagram.edges[index]!.to])]), edges };
}

/** Filas del cuadro con algún valor distinto entre columnas. */
export function differentRows(diagram: FoxyDiagram): boolean[] {
  const norm = (value: string | undefined) => (value ?? '').normalize('NFC').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('es');
  return (diagram.criteria ?? []).map(criterion => new Set(criterion.values.map(norm)).size > 1);
}

export const nodeKey = (index: number) => `n${index}`;
export const cellKey = (row: number, column: number) => `c${row}:${column}`;

function Lines({ values, x, y, size, weight = 400, anchor = 'start' }: {
  values: string[]; x: number; y: number; size: number; weight?: number; anchor?: 'start' | 'middle';
}) {
  return <text x={x} y={y + size} fontSize={size} fontWeight={weight} textAnchor={anchor} className={styles.ink}>
    {values.map((value, index) => <tspan key={index} x={x} dy={index ? size * layoutFont.lineHeight : 0}>{value}</tspan>)}
  </text>;
}

function arrowHead(points: readonly Point[]): string {
  const [ex, ey] = points.at(-1)!, [sx, sy] = points.at(-2)!;
  const length = Math.hypot(ex - sx, ey - sy) || 1, ux = (ex - sx) / length, uy = (ey - sy) / length;
  const bx = ex - ux * 10, by = ey - uy * 10;
  return `${ex},${ey} ${bx - uy * 5},${by + ux * 5} ${bx + uy * 5},${by - ux * 5}`;
}

function Hit({ label, pressed, onSelect, className, children }: {
  label: string; pressed: boolean; onSelect?(): void; className?: string; children: ReactNode;
}) {
  if (!onSelect) return <g className={className}>{children}</g>;
  return <g role="button" tabIndex={0} aria-label={label} aria-pressed={pressed} className={`${styles.hit} ${className ?? ''}`}
    onClick={onSelect} onKeyDown={(event: KeyboardEvent<SVGGElement>) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onSelect();
    }}>{children}</g>;
}

function slotText(slot: MaskedSlot): string[] {
  return slot.pick ? wrapText(slot.pick, 18, 3) : [`¿? ${slot.number}`];
}
function slotClass(slot: MaskedSlot | undefined): string {
  if (!slot) return '';
  if (slot.correct === undefined) return styles.masked!;
  return slot.correct ? styles.right! : styles.wrong!;
}

export function DiagramCanvas({ diagram, layout, label, selection, onSelect, masked, onSlot, shown, diferencias, svgRef }: DiagramCanvasProps) {
  const index = new Map(diagram.nodes.map((node, position) => [node.id, position]));
  const centro = centralNode(diagram), cerca = masked?.size ? undefined : closeTo(diagram, selection);
  const distintas = diferencias ? differentRows(diagram) : undefined;
  const lejosNodo = (id: string) => cerca && !cerca.nodes.has(id) ? styles.lejos : '';
  const fila = (row: number | undefined) => distintas && row !== undefined ? distintas[row] ? styles.distinta : styles.igual : '';
  const visible = (kind: 'node' | 'row', position: number) => !shown || shown(kind, position);
  const pressed = (kind: DiagramSelection['kind'], position: number) => selection?.kind === kind && selection.index === position;
  const select = (kind: DiagramSelection['kind'], position: number) => onSelect ? () => onSelect({ kind, index: position }) : undefined;
  const tap = (slot: MaskedSlot) => onSlot ? () => onSlot(slot.number - 1) : undefined;
  const slotLabel = (slot: MaskedSlot) => `Casillero ${slot.number}: ${slot.pick ?? 'vacío'}`;
  return <svg ref={svgRef} className={styles.canvas} viewBox={`0 0 ${layout.width} ${layout.height}`} role="group" aria-label={label}
    xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" style={{ maxWidth: Math.round(layout.width * 1.1), minWidth: Math.min(520, Math.round(layout.width * 1.1)) }}>
    <rect width={layout.width} height={layout.height} className={styles.paper} />
    {layout.axis && <line x1={layout.axis[0][0]} y1={layout.axis[0][1]} x2={layout.axis[1][0]} y2={layout.axis[1][1]} className={styles.axis} />}
    {layout.links.map(link => {
      if (!visible('node', index.get(link.from)!) || !visible('node', index.get(link.to)!)) return null;
      const near = cerca?.edges.has(link.index);
      return <g key={`line-${link.index}`} aria-hidden="true"
        className={`${pressed('edge', link.index) || (near && selection?.kind === 'node') ? styles.activeLink : styles.link} ${cerca && !near ? styles.lejos : ''}`}>
        <polyline points={link.points.map(point => point.join(',')).join(' ')} fill="none" />
        <polygon points={arrowHead(link.points)} />
      </g>;
    })}
    {layout.boxes.map(box => {
      const node = diagram.nodes[box.index]!, slot = masked?.get(nodeKey(box.index));
      if (!visible('node', box.index)) return <rect key={box.id} x={box.x} y={box.y} width={box.w} height={box.h} rx={10} className={styles.pending} />;
      const text = slot ? slotText(slot) : box.lines;
      const offset = box.caption ? layoutFont.caption * 1.6 : 0;
      return <Hit key={box.id} label={slot ? slotLabel(slot) : node.label} pressed={slot ? Boolean(slot.active) : pressed('node', box.index)}
        onSelect={slot ? tap(slot) : select('node', box.index)}
        className={`${styles.box} ${box.index === centro ? styles.centro : ''} ${lejosNodo(node.id)} ${slotClass(slot)}`}>
        <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={14} />
        {layout.axis && <circle cx={layout.axis[0][0]} cy={box.y + box.h / 2} r={7} className={styles.dot} />}
        {box.caption && <Lines values={[box.caption]} x={box.x + 12} y={box.y + 8} size={layoutFont.caption} weight={700} />}
        <Lines values={text} x={box.x + 12} y={box.y + 10 + offset} size={layoutFont.label} weight={600} />
      </Hit>;
    })}
    {layout.links.filter(link => link.label).map(link => {
      if (!visible('node', index.get(link.from)!) || !visible('node', index.get(link.to)!)) return null;
      const text = wrapText(link.label, 18, 2), w = Math.max(...text.map(item => [...item].length)) * layoutFont.link * 0.56 + 10;
      const h = text.length * layoutFont.link * layoutFont.lineHeight + 6;
      const from = diagram.nodes[index.get(link.from)!]!.label, to = diagram.nodes[index.get(link.to)!]!.label;
      return <Hit key={`label-${link.index}`} label={`${from}: ${link.label} → ${to}`} pressed={pressed('edge', link.index)}
        onSelect={select('edge', link.index)} className={`${styles.linkLabel} ${cerca && !cerca.edges.has(link.index) ? styles.lejos : ''}`}>
        <rect x={link.labelAt[0] - w / 2} y={link.labelAt[1] - h / 2} width={w} height={h} rx={4} />
        <Lines values={text} x={link.labelAt[0]} y={link.labelAt[1] - h / 2 + 2} size={layoutFont.link} anchor="middle" />
      </Hit>;
    })}
    {layout.cells.map((cell, position) => {
      if (cell.row !== undefined && !visible('row', cell.row)) {
        return <rect key={position} x={cell.x} y={cell.y} width={cell.w} height={cell.h} className={styles.pending} />;
      }
      const slot = cell.row !== undefined && cell.column !== undefined && !cell.header ? masked?.get(cellKey(cell.row, cell.column)) : undefined;
      const rowHeader = cell.header && cell.row !== undefined, columnHeader = cell.header && cell.column !== undefined;
      const body = <>
        <rect x={cell.x} y={cell.y} width={cell.w} height={cell.h} />
        <Lines values={slot ? slotText(slot) : cell.lines} x={cell.x + 12} y={cell.y + 10} size={layoutFont.cell} weight={cell.header ? 700 : 400} />
      </>;
      const className = `${cell.header ? columnHeader ? styles.colCell : styles.headCell : styles.cell} ${cell.header ? '' : fila(cell.row)} ${slotClass(slot)}`;
      if (rowHeader) return <Hit key={position} label={diagram.criteria![cell.row!]!.label} pressed={pressed('row', cell.row!)}
        onSelect={select('row', cell.row!)} className={className}>{body}</Hit>;
      if (columnHeader) return <Hit key={position} label={diagram.nodes[cell.column!]!.label} pressed={pressed('node', cell.column!)}
        onSelect={select('node', cell.column!)} className={className}>{body}</Hit>;
      if (slot) return <Hit key={position} label={slotLabel(slot)} pressed={Boolean(slot.active)} onSelect={tap(slot)} className={className}>{body}</Hit>;
      return <g key={position} className={className}>{body}</g>;
    })}
  </svg>;
}
