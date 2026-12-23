import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';

/**
 * Dónde va cada parte en el dibujo de pantalla de un esquema v3 (docs.css y esquemas.js de la maqueta).
 * Son cuentas puras sobre el modelo, en porcentajes de una grilla de filas iguales, así no hay que medir el DOM.
 * El PNG y las exportaciones no pasan por acá: usan `diagramLayout`.
 */
export type DiagramSelection = { kind: 'node' | 'edge' | 'row'; index: number };

export const nodeKey = (index: number) => `n${index}`;
export const cellKey = (row: number, column: number) => `c${row}:${column}`;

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

/** Todo lo que lleva hasta un nodo o sale de él, siguiendo las flechas: su cadena de punta a punta. */
export function chainOf(diagram: FoxyDiagram, id: string): Set<string> {
  const found = new Set([id]);
  for (const forward of [true, false]) {
    const queue = [id], seen = new Set(queue);
    while (queue.length) {
      const current = queue.shift()!;
      for (const edge of diagram.edges) {
        const [from, to] = forward ? [edge.from, edge.to] : [edge.to, edge.from];
        if (from === current && !seen.has(to)) { seen.add(to); found.add(to); queue.push(to); }
      }
    }
  }
  return found;
}

/** «Explorar»: lo que queda a la vista según lo elegido; el resto se atenúa. */
export function closeTo(diagram: FoxyDiagram, selection?: DiagramSelection): { nodes: Set<string>; edges: Set<number> } | undefined {
  const type = diagramTypeOf(diagram);
  if (!selection || (type !== 'CONCEPT_MAP' && type !== 'CAUSE_EFFECT')) return undefined;
  if (selection.kind === 'edge') {
    const edge = diagram.edges[selection.index];
    return edge && { nodes: new Set([edge.from, edge.to]), edges: new Set([selection.index]) };
  }
  const id = selection.kind === 'node' ? diagram.nodes[selection.index]?.id : undefined;
  if (!id) return undefined;
  if (type === 'CAUSE_EFFECT') {
    const nodes = chainOf(diagram, id);
    return { nodes, edges: new Set(diagram.edges.flatMap((edge, index) => nodes.has(edge.from) && nodes.has(edge.to) ? [index] : [])) };
  }
  const edges = new Set(diagram.edges.flatMap((edge, index) => edge.from === id || edge.to === id ? [index] : []));
  return { nodes: new Set([id, ...[...edges].flatMap(index => [diagram.edges[index]!.from, diagram.edges[index]!.to])]), edges };
}

/** Filas del cuadro con algún valor distinto entre columnas. */
export function differentRows(diagram: FoxyDiagram): boolean[] {
  const norm = (value: string | undefined) => (value ?? '').normalize('NFC').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('es');
  return (diagram.criteria ?? []).map(criterion => new Set(criterion.values.map(norm)).size > 1);
}

export const childrenOf = (diagram: FoxyDiagram, id: string): number[] =>
  diagram.edges.filter(edge => edge.from === id).map(edge => diagram.nodes.findIndex(node => node.id === edge.to)).filter(index => index >= 0);

/** Las ramas de un árbol: las partes con algo adentro, sin contar la raíz. */
export function branches(diagram: FoxyDiagram): string[] {
  const root = centralNode(diagram);
  return diagram.nodes.filter((node, index) => index !== root && childrenOf(diagram, node.id).length > 0).map(node => node.id);
}

// ---- Mapa conceptual: el centro en el medio y el resto alrededor.
export type MapPlace = { column: number; row: number; x: number; y: number };
export type MapLink = { index: number; x1: number; y1: number; x2: number; y2: number; x: number; y: number; angle: number; short: boolean };
export type MapFigure = { columns: number; rows: number; places: MapPlace[]; links: MapLink[] };

/** Lugares alrededor del centro, en orden: [columna, fila] de una grilla de 3 × 3 (hasta 8) o de 4 × 4. */
const around: Record<number, [number, number][]> = {
  1: [[1, 0]], 2: [[0, 0], [2, 0]], 3: [[0, 0], [2, 0], [1, 2]], 4: [[0, 0], [2, 0], [2, 2], [0, 2]],
  5: [[0, 0], [2, 0], [2, 2], [1, 2], [0, 2]], 6: [[0, 0], [1, 0], [2, 0], [2, 2], [1, 2], [0, 2]],
  7: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2]],
  8: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]],
};
const wide: [number, number][] = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1]];

/** Acomoda el anillo para que las partes relacionadas entre sí queden vecinas. */
function ringOrder(diagram: FoxyDiagram, ring: number[]): number[] {
  const order = [...ring], size = order.length;
  const pairs = diagram.edges.map(edge => [edge.from, edge.to].map(id => diagram.nodes.findIndex(node => node.id === id)) as [number, number])
    .filter(([from, to]) => ring.includes(from) && ring.includes(to));
  const cost = () => pairs.reduce((sum, [from, to]) => {
    const gap = Math.abs(order.indexOf(from) - order.indexOf(to));
    return sum + (Math.min(gap, size - gap) - 1) ** 2;
  }, 0);
  let best = cost();
  for (let improved = best > 0; improved;) {
    improved = false;
    for (let a = 0; a < size; a++) for (let b = a + 1; b < size; b++) {
      [order[a], order[b]] = [order[b]!, order[a]!];
      const next = cost();
      if (next < best) { best = next; improved = true; } else [order[a], order[b]] = [order[b]!, order[a]!];
    }
  }
  return order;
}

export function mapFigure(diagram: FoxyDiagram): MapFigure {
  const center = centralNode(diagram) ?? 0;
  const ring = ringOrder(diagram, diagram.nodes.flatMap((_, index) => index === center ? [] : [index]));
  const slots = around[ring.length] ?? wide.slice(0, ring.length);
  const columns = ring.length === 1 ? 2 : ring.length > 8 ? 4 : 3, rows = ring.length <= 2 ? 1 : ring.length > 8 ? 4 : 3;
  const places: MapPlace[] = diagram.nodes.map(() => ({ column: 0, row: 0, x: 0, y: 0 }));
  ring.forEach((node, at) => {
    const [column, row] = slots[at]!;
    places[node] = { column, row, x: (column + 0.5) / columns, y: (row + 0.5) / rows };
  });
  places[center] = ring.length === 1 ? { column: 0, row: 0, x: 0.25, y: 0.5 } : { column: 1, row: rows === 1 ? 0 : 1, x: 0.5, y: 0.5 };
  // La etiqueta de cada relación va sobre la línea, en el punto con menos cosas encima.
  const labels: { x: number; y: number }[] = [];
  const ends = diagram.edges.map(edge => [edge.from, edge.to].map(id => places[diagram.nodes.findIndex(node => node.id === id)]!) as [MapPlace, MapPlace]);
  /** Si otra relación pasa por debajo de la etiqueta: distancia al tramo, en celdas. */
  const crossed = (point: { x: number; y: number }, a: MapPlace, b: MapPlace) => {
    const dx = (b.x - a.x) * columns, dy = (b.y - a.y) * rows, px = (point.x - a.x) * columns, py = (point.y - a.y) * rows;
    const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - dx * t, (py - dy * t) * 1.6) < 0.2;
  };
  const links = diagram.edges.map((_, index) => {
    const [from, to] = ends[index]!;
    const at = (t: number) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
    const over = (point: { x: number; y: number }, other: { x: number; y: number }, w: number, h: number) =>
      Math.max(0, 1 - Math.abs(point.x - other.x) * columns / w) * Math.max(0, 1 - Math.abs(point.y - other.y) * rows / h);
    const penalty = (t: number) => places.reduce((sum, place) => sum + over(at(t), place, 0.72, 0.42) * 3, 0)
      + labels.reduce((sum, label) => sum + over(at(t), label, 0.66, 0.28) * 4, 0)
      + ends.reduce((sum, [a, b], other) => sum + (other !== index && crossed(at(t), a, b) ? 0.4 : 0), 0) + Math.abs(t - 0.5) * 0.1;
    const best = [0.5, 0.42, 0.58, 0.35, 0.65, 0.28, 0.72].reduce((a, b) => penalty(b) < penalty(a) - 1e-9 ? b : a);
    const label = at(best);
    labels.push(label);
    // El ángulo es el de la flecha de la etiqueta; toma cada celda como el doble de ancha que de alta.
    const angle = Math.round(Math.atan2((to.y - from.y) * rows, (to.x - from.x) * columns * 2) * 180 / Math.PI);
    return { index, x1: from.x, y1: from.y, x2: to.x, y2: to.y, ...label, angle,
      short: from.y === to.y && Math.abs(from.x - to.x) * columns < 1.6 };
  });
  return { columns, rows, places, links };
}

// ---- Causa y consecuencia: una columna por paso y las cadenas en filas.
export type CauseCell = { node: number; column: number; row: number; entry: boolean; exit: boolean; first: boolean };
/** Tramo de una flecha: entre dos columnas (`column` y la siguiente) o de largo sobre una columna que saltea. */
export type CauseLink = { index: number; column: number; from: number; to: number; pass?: boolean; end?: boolean };
export type CauseFigure = { columns: number; rows: number; cells: CauseCell[]; links: CauseLink[]; straight: boolean };

/** Reparte filas alrededor de lo deseado, con una separación mínima, de a media fila. */
function spread(items: { key: string; want: number; size: number }[]): Map<string, number> {
  const sorted = [...items].sort((a, b) => a.want - b.want), out = new Map<string, number>();
  let last = -Infinity, lastSize = 0;
  const placed = sorted.map(item => {
    const at = Math.max(Math.round(item.want * 2) / 2, last + (lastSize + item.size) / 2);
    last = Math.ceil(at * 2) / 2; lastSize = item.size;
    return last;
  });
  const drift = placed.length ? sorted.reduce((sum, item, index) => sum + placed[index]! - item.want, 0) / placed.length : 0;
  const shift = Math.round(drift * 2) / 2;
  sorted.forEach((item, index) => out.set(item.key, placed[index]! - shift));
  return out;
}

export function causeFigure(diagram: FoxyDiagram): CauseFigure {
  const ids = diagram.nodes.map(node => node.id), layer = new Map(ids.map(id => [id, 0]));
  for (let pass = 0; pass < ids.length; pass++) for (const edge of diagram.edges) {
    layer.set(edge.to, Math.min(ids.length - 1, Math.max(layer.get(edge.to)!, layer.get(edge.from)! + 1)));
  }
  const columns = Math.max(...layer.values()) + 1;
  // Una flecha que saltea columnas pasa por un lugar propio en cada una, así no queda detrás de otra parte.
  const members: string[][] = Array.from({ length: columns }, () => []), next = new Map<string, string[]>(), hops: { edge: number; path: string[] }[] = [];
  const link = (a: string, b: string) => { next.set(a, [...(next.get(a) ?? []), b]); };
  diagram.edges.forEach((edge, index) => {
    const path = [edge.from];
    for (let column = layer.get(edge.from)! + 1; column < layer.get(edge.to)!; column++) path.push(`\u0000${index}:${column}`);
    path.push(edge.to);
    path.slice(1).forEach((key, at) => link(path[at]!, key));
    hops.push({ edge: index, path });
  });
  const seen = new Set<string>(), order: string[] = [], starts = new Set<string>();
  const layerOf = (key: string) => layer.get(key) ?? Number(key.split(':')[1]);
  const back = (key: string) => [...next].flatMap(([from, list]) => list.includes(key) ? [from] : []);
  for (const id of ids) {
    if (seen.has(id)) continue;
    const group: string[] = [], queue = [id];
    seen.add(id);
    while (queue.length) {
      const key = queue.shift()!;
      group.push(key);
      for (const other of [...(next.get(key) ?? []), ...back(key)]) if (!seen.has(other)) { seen.add(other); queue.push(other); }
    }
    group.sort((a, b) => layerOf(a) - layerOf(b) || group.indexOf(a) - group.indexOf(b));
    starts.add(group[0]!);
    order.push(...group);
  }
  for (const key of order) members[layerOf(key)]!.push(key);
  const size = (key: string) => key.startsWith('\u0000') ? 0.5 : 1, position = new Map<string, number>();
  const widest = members.reduce((best, list, at) => list.length > members[best]!.length ? at : best, 0);
  members[widest]!.reduce((at, key) => { position.set(key, at); return at + size(key); }, 0);
  const mean = (values: number[], fallback: number) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : fallback;
  const settle = (column: number, near: (key: string) => string[]) => {
    const items = members[column]!.map((key, at) => ({ key, size: size(key),
      want: mean(near(key).flatMap(other => position.has(other) ? [position.get(other)!] : []), position.get(key) ?? at) }));
    for (const [key, at] of spread(items)) position.set(key, at);
  };
  for (let column = widest + 1; column < columns; column++) settle(column, back);
  for (let column = widest - 1; column >= 0; column--) settle(column, key => next.get(key) ?? []);
  const lowest = Math.min(...position.values()), highest = Math.max(...position.values());
  const row = (key: string) => position.get(key)! - lowest;
  const entries = new Set(diagram.edges.map(edge => edge.to)), exits = new Set(diagram.edges.map(edge => edge.from));
  const cells = order.filter(key => !key.startsWith('\u0000')).map(key => ({ node: ids.indexOf(key), column: layer.get(key)!, row: row(key),
    entry: !entries.has(key), exit: !exits.has(key), first: starts.has(key) }));
  const links = hops.flatMap(({ edge, path }) => path.slice(1).flatMap((key, at): CauseLink[] => {
    const column = layerOf(path[at]!), dummy = key.startsWith('\u0000');
    return [{ index: edge, column, from: row(path[at]!), to: row(key), end: !dummy }, ...(dummy ? [{ index: edge, column: column + 1, from: row(key), to: row(key), pass: true }] : [])];
  }));
  const straight = links.every(item => !item.pass && item.from === item.to)
    && ids.every(id => diagram.edges.filter(edge => edge.from === id).length < 2 && diagram.edges.filter(edge => edge.to === id).length < 2);
  return { columns, rows: highest - lowest + 1, cells, links, straight };
}

/** Columnas de un proceso: hasta cuatro pasos por renglón, sin dejar uno solo en el último. */
export const processColumns = (steps: number) => steps <= 4 ? steps : steps === 5 || steps === 6 || steps === 9 ? 3 : 4;

// ---- El color de cada parte: siempre dice algo (la rama, el paso, la columna o el papel en la cadena).
export type TonoEsquema = 'centro' | 'brasa' | 'lago' | 'pino' | 'sol' | 'cielo' | 'corteza';
const vuelta: readonly TonoEsquema[] = ['brasa', 'cielo', 'pino', 'sol', 'corteza', 'lago'];

/** El tono de cada nodo, en el orden del modelo. Lo usan la pantalla, Presentar, la imagen y la hoja. */
export function tonosEsquema(diagram: FoxyDiagram): TonoEsquema[] {
  const type = diagramTypeOf(diagram), centro = centralNode(diagram), tonos: TonoEsquema[] = diagram.nodes.map(() => 'brasa');
  if (type === 'CAUSE_EFFECT') {
    const llegan = new Set(diagram.edges.map(edge => edge.to)), salen = new Set(diagram.edges.map(edge => edge.from));
    return diagram.nodes.map(node => !llegan.has(node.id) ? 'brasa' : salen.has(node.id) ? 'sol' : 'pino');
  }
  if (type === 'TREE' && centro !== undefined) {
    // Cada rama lleva su color de punta a punta.
    const pintar = (index: number, tono: TonoEsquema, vistos: Set<number>) => {
      if (vistos.has(index)) return;
      vistos.add(index); tonos[index] = tono;
      for (const hija of childrenOf(diagram, diagram.nodes[index]!.id)) pintar(hija, tono, vistos);
    };
    childrenOf(diagram, diagram.nodes[centro]!.id).forEach((hija, at) => pintar(hija, vuelta[at % vuelta.length]!, new Set([centro])));
    tonos[centro] = 'centro';
    return tonos;
  }
  let at = 0;
  return diagram.nodes.map((_, index) => index === centro ? 'centro' : vuelta[at++ % vuelta.length]!);
}
