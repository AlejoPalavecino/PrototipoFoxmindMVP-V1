import type { FoxyDiagram, FoxyDiagramNode } from './visual.ts';
import { diagramTypeOf } from './diagram-catalog.ts';

/**
 * F4 (D1): geometría de cada tipo de esquema, en unidades abstractas.
 * La usan el PNG del servidor y el lector; así el archivo exportado y la pantalla coinciden.
 * El ancho del texto se estima por caracteres: no depende de la tipografía instalada.
 */
export type Point = readonly [number, number];
export type LayoutBox = { id: string; index: number; x: number; y: number; w: number; h: number; lines: string[]; caption?: string };
export type LayoutLink = { index: number; from: string; to: string; points: Point[]; label: string; labelAt: Point };
export type LayoutCell = { x: number; y: number; w: number; h: number; lines: string[]; header?: boolean; row?: number; column?: number };
export type DiagramLayout = { width: number; height: number; boxes: LayoutBox[]; links: LayoutLink[]; cells: LayoutCell[]; axis?: readonly [Point, Point] };

export const layoutFont = { label: 16, caption: 13, link: 13, cell: 14, lineHeight: 1.3 } as const;
const BOX_W = 200, PAD = 12, GAP_X = 72, GAP_Y = 64, MARGIN = 24;
const charsFor = (width: number, font: number) => Math.max(4, Math.floor((width - PAD * 2) / (font * 0.56)));

/** Corta en palabras; si no entra en `maxLines`, la última línea termina en «…». */
export function wrapText(value: string, maxChars: number, maxLines: number): string[] {
  const words = value.replace(/\s+/gu, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';
  for (const raw of words) {
    let word = raw;
    while ([...word].length > maxChars) {
      if (current) { lines.push(current); current = ''; }
      lines.push([...word].slice(0, maxChars).join('')); word = [...word].slice(maxChars).join('');
    }
    if (!current) current = word;
    else if ([...`${current} ${word}`].length <= maxChars) current = `${current} ${word}`;
    else { lines.push(current); current = word; }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const last = [...kept[maxLines - 1]!];
  kept[maxLines - 1] = `${last.slice(0, Math.max(1, maxChars - 1)).join('').trimEnd()}…`;
  return kept;
}

function boxFor(node: FoxyDiagramNode, index: number, width = BOX_W): LayoutBox {
  const lines = wrapText(node.label, charsFor(width, layoutFont.label), 4);
  const caption = node.when;
  const h = PAD * 2 + lines.length * layoutFont.label * layoutFont.lineHeight + (caption ? layoutFont.caption * 1.6 : 0);
  return { id: node.id, index, x: 0, y: 0, w: width, h: Math.round(h), lines, ...(caption ? { caption } : {}) };
}
const center = (box: LayoutBox): Point => [box.x + box.w / 2, box.y + box.h / 2];
/** Punto donde la recta del centro de `box` hacia `toward` cruza su borde. */
function border(box: LayoutBox, toward: Point): Point {
  const [cx, cy] = center(box), dx = toward[0] - cx, dy = toward[1] - cy;
  if (!dx && !dy) return [cx, cy];
  const scale = Math.min(dx ? (box.w / 2) / Math.abs(dx) : Infinity, dy ? (box.h / 2) / Math.abs(dy) : Infinity);
  return [cx + dx * scale, cy + dy * scale];
}
function straight(diagram: FoxyDiagram, boxes: Map<string, LayoutBox>): LayoutLink[] {
  return diagram.edges.map((edge, index) => {
    const a = boxes.get(edge.from)!, b = boxes.get(edge.to)!;
    const start = border(a, center(b)), end = border(b, center(a));
    return { index, from: edge.from, to: edge.to, points: [start, end], label: edge.label,
      labelAt: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2] };
  });
}
function finish(boxes: LayoutBox[], links: LayoutLink[], cells: LayoutCell[] = [], axis?: readonly [Point, Point]): DiagramLayout {
  const xs = [...boxes.flatMap(box => [box.x, box.x + box.w]), ...cells.flatMap(cell => [cell.x, cell.x + cell.w]), ...links.flatMap(link => link.points.map(point => point[0]))];
  const ys = [...boxes.flatMap(box => [box.y, box.y + box.h]), ...cells.flatMap(cell => [cell.y, cell.y + cell.h]), ...links.flatMap(link => link.points.map(point => point[1]))];
  const minX = Math.min(...xs) - MARGIN, minY = Math.min(...ys) - MARGIN;
  const shift = (point: Point): Point => [point[0] - minX, point[1] - minY];
  return {
    width: Math.ceil(Math.max(...xs) - minX + MARGIN), height: Math.ceil(Math.max(...ys) - minY + MARGIN),
    boxes: boxes.map(box => ({ ...box, x: box.x - minX, y: box.y - minY })),
    links: links.map(link => ({ ...link, points: link.points.map(shift), labelAt: shift(link.labelAt) })),
    cells: cells.map(cell => ({ ...cell, x: cell.x - minX, y: cell.y - minY })),
    ...(axis ? { axis: [shift(axis[0]), shift(axis[1])] as const } : {}),
  };
}

/** Capas por camino más largo desde las raíces; en un mapa con ciclos, las aristas de vuelta se ignoran. */
function layers(diagram: FoxyDiagram): string[][] {
  const level = new Map<string, number>(), visiting = new Set<string>();
  const incoming = (id: string) => diagram.edges.filter(edge => edge.to === id).map(edge => edge.from);
  function depth(id: string): number {
    if (level.has(id)) return level.get(id)!;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const value = Math.max(0, ...incoming(id).map(parent => depth(parent) + 1));
    visiting.delete(id); level.set(id, value); return value;
  }
  diagram.nodes.forEach(node => depth(node.id));
  const result: string[][] = [];
  for (const node of diagram.nodes) (result[level.get(node.id)!] ??= []).push(node.id);
  return result.filter(Boolean);
}
function layered(diagram: FoxyDiagram): DiagramLayout {
  const boxes = new Map(diagram.nodes.map((node, index) => [node.id, boxFor(node, index)]));
  const across = diagram.direction === 'LEFT_RIGHT';
  layers(diagram).forEach((ids, layer) => {
    const items = ids.map(id => boxes.get(id)!);
    const span = items.reduce((sum, box) => sum + (across ? box.h : box.w), 0) + (items.length - 1) * (across ? GAP_Y / 2 : GAP_X / 2);
    let offset = -span / 2;
    for (const box of items) {
      if (across) { box.x = layer * (BOX_W + GAP_X * 1.6); box.y = offset; offset += box.h + GAP_Y / 2; }
      else { box.x = offset; box.y = layer * (110 + GAP_Y); offset += box.w + GAP_X / 2; }
    }
  });
  return finish([...boxes.values()], straight(diagram, boxes));
}
function tree(diagram: FoxyDiagram): DiagramLayout {
  const boxes = new Map(diagram.nodes.map((node, index) => [node.id, boxFor(node, index, 180)]));
  const children = (id: string) => diagram.edges.filter(edge => edge.from === id).map(edge => edge.to);
  const across = diagram.direction === 'LEFT_RIGHT';
  let slot = 0;
  function place(id: string, depth: number): number {
    const box = boxes.get(id)!, kids = children(id);
    const position = kids.length ? kids.map(kid => place(kid, depth + 1)).reduce((a, b) => a + b) / kids.length : slot++;
    if (across) { box.x = depth * (180 + GAP_X); box.y = position * 120; }
    else { box.x = position * (180 + GAP_X / 2); box.y = depth * (110 + GAP_Y); }
    return position;
  }
  place(diagram.nodes[0]!.id, 0);
  const links = diagram.edges.map((edge, index) => {
    const a = boxes.get(edge.from)!, b = boxes.get(edge.to)!;
    const points: Point[] = across
      ? [[a.x + a.w, a.y + a.h / 2], [a.x + a.w + GAP_X / 2, a.y + a.h / 2], [a.x + a.w + GAP_X / 2, b.y + b.h / 2], [b.x, b.y + b.h / 2]]
      : [[a.x + a.w / 2, a.y + a.h], [a.x + a.w / 2, a.y + a.h + GAP_Y / 2], [b.x + b.w / 2, a.y + a.h + GAP_Y / 2], [b.x + b.w / 2, b.y]];
    const [px, py] = points[2]!, [qx, qy] = points[3]!;
    return { index, from: edge.from, to: edge.to, points, label: edge.label, labelAt: [(px + qx) / 2, (py + qy) / 2] as Point };
  });
  return finish([...boxes.values()], links);
}
function process(diagram: FoxyDiagram): DiagramLayout {
  const items = diagram.nodes.map((node, index) => boxFor(node, index, 180));
  const perRow = diagram.direction === 'LEFT_RIGHT' ? 3 : 1, gap = GAP_X * 1.6;
  const rowHeight = Math.max(...items.map(box => box.h)) + GAP_Y * 1.3;
  items.forEach((box, index) => { box.x = (index % perRow) * (180 + gap); box.y = Math.floor(index / perRow) * rowHeight; });
  const boxes = new Map(items.map(box => [box.id, box]));
  const links = diagram.edges.map((edge, index) => {
    const a = boxes.get(edge.from)!, b = boxes.get(edge.to)!;
    const sameRow = Math.abs(a.y - b.y) < 1;
    const points: Point[] = sameRow ? [border(a, center(b)), border(b, center(a))]
      : [[a.x + a.w / 2, a.y + a.h], [a.x + a.w / 2, a.y + a.h + GAP_Y / 2], [b.x + b.w / 2, a.y + a.h + GAP_Y / 2], [b.x + b.w / 2, b.y]];
    if (!sameRow && b.y < a.y) {
      // La vuelta de un ciclo de varias filas sube por el costado izquierdo.
      const side = Math.min(...items.map(box => box.x)) - GAP_X / 2;
      points.splice(0, points.length, [a.x, a.y + a.h / 2], [side, a.y + a.h / 2], [side, b.y + b.h / 2], [b.x, b.y + b.h / 2]);
    }
    const middle = points[Math.floor(points.length / 2)]!, before = points[Math.floor(points.length / 2) - 1]!;
    return { index, from: edge.from, to: edge.to, points, label: edge.label, labelAt: [(middle[0] + before[0]) / 2, (middle[1] + before[1]) / 2] as Point };
  });
  return finish(items, links);
}
function cycle(diagram: FoxyDiagram): DiagramLayout {
  const items = diagram.nodes.map((node, index) => boxFor(node, index, 170));
  const radius = Math.max(170, (items.length * 210) / (2 * Math.PI));
  items.forEach((box, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / items.length;
    box.x = Math.cos(angle) * radius * 1.25 - box.w / 2; box.y = Math.sin(angle) * radius - box.h / 2;
  });
  return finish(items, straight(diagram, new Map(items.map(box => [box.id, box]))));
}
function timeline(diagram: FoxyDiagram): DiagramLayout {
  const items = diagram.nodes.map((node, index) => boxFor(node, index, 260));
  let y = 0;
  for (const box of items) { box.x = 60; box.y = y; y += box.h + 28; }
  return finish(items, [], [], [[24, -12], [24, y - 16]]);
}
function comparison(diagram: FoxyDiagram): DiagramLayout {
  const criteria = diagram.criteria ?? [];
  const firstW = 170, colW = 190, font = layoutFont.cell;
  const header = diagram.nodes.map(node => wrapText(node.label, charsFor(colW, font), 3));
  const headerH = PAD * 2 + Math.max(...header.map(lines => lines.length)) * font * layoutFont.lineHeight;
  const cells: LayoutCell[] = [{ x: 0, y: 0, w: firstW, h: headerH, lines: [], header: true }];
  header.forEach((lines, column) => cells.push({ x: firstW + column * colW, y: 0, w: colW, h: headerH, lines, header: true, column }));
  let y = headerH;
  criteria.forEach((row, index) => {
    const label = wrapText(row.label, charsFor(firstW, font), 4);
    const values = row.values.map(value => wrapText(value, charsFor(colW, font), 8));
    const h = PAD * 2 + Math.max(label.length, ...values.map(lines => lines.length)) * font * layoutFont.lineHeight;
    cells.push({ x: 0, y, w: firstW, h, lines: label, header: true, row: index });
    values.forEach((lines, column) => cells.push({ x: firstW + column * colW, y, w: colW, h, lines, row: index, column }));
    y += h;
  });
  return finish([], [], cells);
}

export function diagramLayout(diagram: FoxyDiagram): DiagramLayout {
  switch (diagramTypeOf(diagram)) {
    case 'TREE': return tree(diagram);
    case 'PROCESS': return process(diagram);
    case 'CYCLE': return cycle(diagram);
    case 'TIMELINE': return timeline(diagram);
    case 'COMPARISON': return comparison(diagram);
    default: return layered(diagram);
  }
}
