import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import { diagramLayout, layoutFont, wrapText, type DiagramLayout, type Point } from '../../src/core/domain/foxy/diagram-layout.ts';
import { centralNode, mapFigure } from './diagram-figure.ts';
import { relationMark } from './diagram-sheet.ts';

/**
 * La figura de un esquema para la hoja en papel, con los colores de la maqueta y la numeración de la leyenda: cada parte con su
 * número y cada relación con su letra. El mapa se acomoda como en pantalla y los demás usan la geometría común (`diagramLayout`).
 * El cuadro comparativo no necesita figura: va como tabla. El PNG del servidor no pasa por acá.
 */
const lago = '#1b3a52', tinta = '#202c3d', sendero = '#d9a66b', borde = '#d9c7af';
const escape = (value: string) => value.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;');
const lines = (values: string[], x: number, y: number, size: number, fill: string, anchor = 'start', weight = 800) =>
  `<text x="${x}" y="${y + size}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">`
  + values.map((value, index) => `<tspan x="${x}" dy="${index ? size * layoutFont.lineHeight : 0}">${escape(value)}</tspan>`).join('') + '</text>';
const mark = (value: string, x: number, y: number, fill: string, color: string) =>
  `<circle cx="${x}" cy="${y}" r="11" fill="${fill}" stroke="#f6ecdf" stroke-width="2"/>` + lines([value], x, y - 8, 11.5, color, 'middle', 900);

function arrow(points: readonly Point[], dashed: boolean) {
  const [ex, ey] = points.at(-1)!, [sx, sy] = points.at(-2)!, length = Math.hypot(ex - sx, ey - sy) || 1;
  const ux = (ex - sx) / length, uy = (ey - sy) / length, bx = ex - ux * 11, by = ey - uy * 11;
  const line = [...points.slice(0, -1), [bx, by]].map(point => point.join(',')).join(' ');
  return `<polyline points="${line}" fill="none" stroke="${sendero}" stroke-width="2.5" stroke-linejoin="round"`
    + ` stroke-linecap="round"${dashed ? ' stroke-dasharray="2 7"' : ''}/>`
    + `<polygon points="${ex},${ey} ${bx - uy * 6},${by + ux * 6} ${bx + uy * 6},${by - ux * 6}" fill="${sendero}"/>`;
}

/** El mapa de la pantalla: el centro en el medio y el resto alrededor. */
function mapLayout(diagram: FoxyDiagram): DiagramLayout {
  const base = diagramLayout(diagram), figure = mapFigure(diagram), cellW = 316, cellH = 128;
  const width = figure.columns * cellW, height = figure.rows * cellH;
  const at = (x: number, y: number): Point => [x * width, y * height];
  const boxes = base.boxes.map(box => ({ ...box, x: figure.places[box.index]!.x * width - box.w / 2, y: figure.places[box.index]!.y * height - box.h / 2 }));
  /** Donde la línea cruza el borde de la caja: ahí termina la flecha. */
  const edge = (index: number, toward: Point): Point => {
    const box = boxes[index]!, cx = box.x + box.w / 2, cy = box.y + box.h / 2, dx = toward[0] - cx, dy = toward[1] - cy;
    const scale = Math.min(dx ? box.w / 2 / Math.abs(dx) : Infinity, dy ? box.h / 2 / Math.abs(dy) : Infinity);
    return [cx + dx * scale, cy + dy * scale];
  };
  const links = figure.links.map((link, index) => {
    const { from, to, label } = diagram.edges[index]!, a = at(link.x1, link.y1), b = at(link.x2, link.y2), indexOf = (id: string) => diagram.nodes.findIndex(node => node.id === id);
    return { index, from, to, label, points: [edge(indexOf(from), b), edge(indexOf(to), a)], labelAt: at(link.x, link.y) };
  });
  // Se recorta el aire de los bordes de la grilla, para que la letra quede lo más grande posible.
  const minX = Math.min(...boxes.map(box => box.x)) - 6, minY = Math.min(...boxes.map(box => box.y)) - 12;
  const move = ([x, y]: Point): Point => [x - minX, y - minY];
  return { width: Math.max(...boxes.map(box => box.x + box.w)) - minX + 6, height: Math.max(...boxes.map(box => box.y + box.h)) - minY + 6, cells: [],
    boxes: boxes.map(box => ({ ...box, x: box.x - minX, y: box.y - minY })),
    links: links.map(link => ({ ...link, points: link.points.map(move), labelAt: move(link.labelAt) })) };
}

/** El SVG y su tamaño en píxeles. `font` es la Nunito en base 64: dentro de una imagen no se cargan las tipografías de la página. */
export function diagramPaperSvg(diagram: FoxyDiagram, font?: string): { svg: string; width: number; height: number } {
  const type = diagramTypeOf(diagram), map = type === 'CONCEPT_MAP', layout = map ? mapLayout(diagram) : diagramLayout(diagram);
  const near = map ? mapFigure(diagram).links : [], center = centralNode(diagram), pad = 14;
  const exits = new Set(diagram.edges.map(edge => edge.from)), entries = new Set(diagram.edges.map(edge => edge.to));
  const tone = (index: number) => {
    const id = diagram.nodes[index]!.id;
    if (index === center || (type === 'CAUSE_EFFECT' && entries.has(id) && !exits.has(id))) return { fill: lago, text: '#ffffff' };
    return { fill: type === 'CAUSE_EFFECT' && entries.has(id) ? '#e3f0fb' : '#ffffff', text: tinta };
  };
  const body = [
    layout.axis ? `<line x1="${layout.axis[0][0]}" y1="${layout.axis[0][1]}" x2="${layout.axis[1][0]}" y2="${layout.axis[1][1]}" stroke="${sendero}" stroke-width="4" stroke-linecap="round"/>` : '',
    ...layout.links.map(link => arrow(link.points, map)),
    ...layout.boxes.map(box => {
      const look = tone(box.index);
      return `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="13" fill="${look.fill}"${look.fill === lago ? '' : ` stroke="${borde}"`}/>`
        + (layout.axis ? `<circle cx="${layout.axis[0][0]}" cy="${box.y + box.h / 2}" r="7" fill="${lago}"/>` : '')
        + (box.caption ? lines([box.caption], box.x + 14, box.y + 8, layoutFont.caption, '#b8420a', 'start', 900) : '')
        + lines(box.lines, box.x + 14, box.y + 10 + (box.caption ? layoutFont.caption * 1.6 : 0), layoutFont.label, look.text)
        + mark(String(box.index + 1), box.x + 2, box.y + 2, look.fill === lago ? '#ff782d' : lago, look.fill === lago ? tinta : '#ffffff');
    }),
    // En un mapa la relación se lee en la figura; en los demás alcanza con su letra, que está en la leyenda.
    ...layout.links.map(link => {
      const [x, y] = link.labelAt, letter = relationMark(link.index);
      if (!map || !link.label) return mark(letter, x, y, '#ffc94d', tinta);
      const text = wrapText(link.label, near[link.index]?.short ? 10 : 18, 3);
      const w = Math.max(...text.map(item => [...item].length)) * layoutFont.link * 0.56 + 22, h = text.length * layoutFont.link * layoutFont.lineHeight + 8;
      return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${Math.min(h / 2, 14)}" fill="#fff7ec" stroke="${sendero}" stroke-width="1.5"/>`
        + lines(text, x, y - h / 2 + 2, layoutFont.link, '#4b2417', 'middle') + mark(letter, x - w / 2 + 2, y - h / 2 - 5, '#ffc94d', tinta);
    }),
  ].join('');
  // Un esquema angosto o muy alto se centra en un ancho mínimo: así entra en la primera hoja, debajo del título. El eje del tiempo puede quedar fuera del cero.
  const height = layout.height + pad * 2, from = Math.min(0, (layout.axis?.[0][0] ?? 0) - 10), content = layout.width - from + pad * 2, width = Math.max(content, 640, height * 1.12);
  const left = from - pad - (width - content) / 2;
  const scale = Math.min(2.4, Math.max(1.4, 1600 / width));
  const face = font ? `<style>@font-face{font-family:Nunito;font-weight:200 1000;src:url(data:font/woff2;base64,${font}) format('woff2')}</style>` : '';
  const size = { width: Math.round(width * scale), height: Math.round(height * scale) };
  return { ...size, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="${left} ${-pad} ${width} ${height}"`
    + ` font-family="Nunito, sans-serif">${face}${body}</svg>` };
}
