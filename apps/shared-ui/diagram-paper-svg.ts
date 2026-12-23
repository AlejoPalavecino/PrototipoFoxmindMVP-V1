import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import { diagramLayout, layoutFont, wrapText, type DiagramLayout, type Point } from '../../src/core/domain/foxy/diagram-layout.ts';
import { mapFigure, tonosEsquema, type TonoEsquema } from './diagram-figure.ts';
import { relationMark } from './diagram-sheet.ts';

/**
 * La figura de un esquema para la hoja en papel, con los colores de la maqueta y la numeración de la leyenda: cada parte con su
 * número y cada relación con su letra. El mapa se acomoda como en pantalla y los demás usan la geometría común (`diagramLayout`).
 * El cuadro comparativo no necesita figura: va como tabla. El PNG del servidor no pasa por acá.
 */
const lago = '#1b3a52', tinta = '#202c3d', sendero = '#d9a66b', huella = '#fff7ec';
/** Los tonos de esquemas.css: fuerte y suave. */
const tonos: Record<TonoEsquema, [string, string]> = {
  centro: [lago, '#2f5e7c'], brasa: ['#b8420a', '#ffe4d1'], cielo: ['#1f5f94', '#d6eafb'], pino: ['#1d6b57', '#d5ece2'],
  sol: ['#7d5200', '#ffebb0'], corteza: ['#6b3a22', '#f0dcc9'], lago: ['#24485f', '#d5e2ec'],
};
const fondos = `<defs>${Object.entries(tonos).map(([tono, [fuerte, suave]]) => `<linearGradient id="t-${tono}" x1="0" y1="0" x2=".5" y2="1">`
  + `<stop offset="0" stop-color="${tono === 'centro' ? suave : '#ffffff'}"/><stop offset="1" stop-color="${tono === 'centro' ? fuerte : suave}"/></linearGradient>`).join('')}</defs>`;
const escape = (value: string) => value.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;');
const lines = (values: string[], x: number, y: number, size: number, fill: string, anchor = 'start', weight = 800) =>
  `<text x="${x}" y="${y + size}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">`
  + values.map((value, index) => `<tspan x="${x}" dy="${index ? size * layoutFont.lineHeight : 0}">${escape(value)}</tspan>`).join('') + '</text>';
const mark = (value: string, x: number, y: number, fill: string, color: string) =>
  `<circle cx="${x}" cy="${y}" r="11" fill="${fill}" stroke="#f6ecdf" stroke-width="2"/>` + lines([value], x, y - 8, 11.5, color, 'middle', 900);

/** Un tramo del sendero: la senda de tierra, las huellas claras y la punta. */
function arrow(points: readonly Point[]) {
  const [ex, ey] = points.at(-1)!, [sx, sy] = points.at(-2)!, length = Math.hypot(ex - sx, ey - sy) || 1;
  const ux = (ex - sx) / length, uy = (ey - sy) / length, bx = ex - ux * 11, by = ey - uy * 11;
  const line = [...points.slice(0, -1), [bx, by]].map(point => point.join(',')).join(' ');
  const senda = (color: string, ancho: number, corte = '') => `<polyline points="${line}" fill="none" stroke="${color}" stroke-width="${ancho}"`
    + ` stroke-linejoin="round" stroke-linecap="round"${corte}/>`;
  return senda(sendero, 7) + senda(huella, 2, ' stroke-dasharray="4 8"')
    + `<polygon points="${ex},${ey} ${bx - uy * 9},${by + ux * 9} ${bx + uy * 9},${by - ux * 9}" fill="${sendero}"/>`;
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

/** Las cajas, el sendero y las relaciones. `marcas` suma los números y las letras de la leyenda del PDF. */
function figura(diagram: FoxyDiagram, layout: DiagramLayout, marcas: boolean): string {
  const map = diagramTypeOf(diagram) === 'CONCEPT_MAP', near = map ? mapFigure(diagram).links : [], colores = tonosEsquema(diagram);
  const eje = layout.axis;
  return [
    eje ? `<line x1="${eje[0][0]}" y1="${eje[0][1]}" x2="${eje[1][0]}" y2="${eje[1][1]}" stroke="${sendero}" stroke-width="10" stroke-linecap="round"/>`
      + `<line x1="${eje[0][0]}" y1="${eje[0][1]}" x2="${eje[1][0]}" y2="${eje[1][1]}" stroke="${huella}" stroke-width="2" stroke-dasharray="5 9"/>` : '',
    ...layout.links.map(link => arrow(link.points)),
    ...layout.boxes.map(box => {
      const tono = colores[box.index]!, [fuerte] = tonos[tono], centro = tono === 'centro';
      return `<rect x="${box.x + 1}" y="${box.y + 5}" width="${box.w - 2}" height="${box.h}" rx="15" fill="${fuerte}" opacity=".18"/>`
        + `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="15" fill="url(#t-${tono})"${centro ? '' : ` stroke="${fuerte}" stroke-width="1.6"`}/>`
        + (eje ? `<circle cx="${eje[0][0]}" cy="${box.y + box.h / 2}" r="9" fill="${fuerte}" stroke="#ffffff" stroke-width="3"/>` : '')
        + (box.caption ? lines([box.caption], box.x + 14, box.y + 8, layoutFont.caption, fuerte, 'start', 900) : '')
        + lines(box.lines, box.x + 14, box.y + 10 + (box.caption ? layoutFont.caption * 1.6 : 0), layoutFont.label, centro ? '#ffffff' : tinta)
        + (marcas ? mark(String(box.index + 1), box.x + 2, box.y + 2, centro ? '#ff782d' : fuerte, centro ? tinta : '#ffffff') : '');
    }),
    // En un mapa la relación se lee en la figura; en los demás alcanza con su letra, que está en la leyenda.
    ...layout.links.map(link => {
      const [x, y] = link.labelAt, letter = relationMark(link.index);
      if (marcas && (!map || !link.label)) return mark(letter, x, y, '#ffc94d', tinta);
      if (!link.label) return '';
      const text = wrapText(link.label, near[link.index]?.short ? 10 : 18, 3);
      const w = Math.max(...text.map(item => [...item].length)) * layoutFont.link * 0.56 + 22, h = text.length * layoutFont.link * layoutFont.lineHeight + 8;
      return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${Math.min(h / 2, 14)}" fill="#ffffff" stroke="${sendero}" stroke-width="1.5"/>`
        + lines(text, x, y - h / 2 + 2, layoutFont.link, '#4b2417', 'middle') + (marcas ? mark(letter, x - w / 2 + 2, y - h / 2 - 5, '#ffc94d', tinta) : '');
    }),
    ...layout.cells.filter(cell => cell.lines.length).map(cell => {
      const tono = cell.column === undefined || cell.column < 0 ? undefined : colores[cell.column], [fuerte] = tonos[tono ?? 'lago'], cabeza = cell.header && tono && cell.row === undefined;
      return `<rect x="${cell.x + 3}" y="${cell.y + 3}" width="${cell.w - 6}" height="${cell.h - 6}" rx="11" fill="${cabeza ? fuerte : tono ? `url(#t-${tono})` : '#ffffff'}"/>`
        + lines(cell.lines, cell.x + 12, cell.y + 10, layoutFont.cell, cabeza ? '#ffffff' : tinta, 'start', cell.header ? 900 : 700);
    }),
  ].join('');
}
const tipografia = (font?: string) => font ? `<style>@font-face{font-family:Nunito;font-weight:200 1000;src:url(data:font/woff2;base64,${font}) format('woff2')}</style>` : '';

/** El SVG y su tamaño en píxeles. `font` es la Nunito en base 64: dentro de una imagen no se cargan las tipografías de la página. */
export function diagramPaperSvg(diagram: FoxyDiagram, font?: string): { svg: string; width: number; height: number } {
  const layout = diagramTypeOf(diagram) === 'CONCEPT_MAP' ? mapLayout(diagram) : diagramLayout(diagram), pad = 14;
  // Un esquema angosto o muy alto se centra en un ancho mínimo: así entra en la primera hoja, debajo del título. El eje del tiempo puede quedar fuera del cero.
  const height = layout.height + pad * 2, from = Math.min(0, (layout.axis?.[0][0] ?? 0) - 10), content = layout.width - from + pad * 2, width = Math.max(content, 640, height * 1.12);
  const left = from - pad - (width - content) / 2;
  const scale = Math.min(2.4, Math.max(1.4, 1600 / width));
  const size = { width: Math.round(width * scale), height: Math.round(height * scale) };
  return { ...size, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="${left} ${-pad} ${width} ${height}"`
    + ` font-family="Nunito, sans-serif">${tipografia(font)}${fondos}${figura(diagram, layout, true)}</svg>` };
}

/** «Descargar imagen»: el mismo dibujo con su título, sobre el paisaje FoxMind y sin las marcas de la leyenda. */
export function diagramImageSvg(diagram: FoxyDiagram, font?: string): { svg: string; width: number; height: number } {
  const layout = diagramTypeOf(diagram) === 'CONCEPT_MAP' ? mapLayout(diagram) : diagramLayout(diagram), margen = 34, lomas = 40;
  const from = Math.min(0, (layout.axis?.[0][0] ?? 0) - 10), ancho = Math.max(layout.width - from + margen * 2, 560);
  const titulo = wrapText(diagram.title, Math.floor((ancho - margen * 2) / (26 * 0.58)), 2), arriba = margen + titulo.length * 26 * layoutFont.lineHeight + 18;
  const alto = arriba + layout.height + margen + lomas, scale = Math.min(2.4, Math.max(1.4, 1600 / ancho));
  const loma = (puntos: string, color: string) => `<path transform="translate(0 ${alto - 46}) scale(${ancho / 1200} ${46 / 60})" d="${puntos}" fill="${color}"/>`;
  const size = { width: Math.round(ancho * scale), height: Math.round(alto * scale) };
  return { ...size, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${ancho} ${alto}"`
    + ` font-family="Nunito, sans-serif">${tipografia(font)}${fondos}`
    + `<defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3f0fb"/>`
    + `<stop offset=".46" stop-color="#fdf6ee"/><stop offset="1" stop-color="#f6ecdf"/></linearGradient></defs>`
    + `<rect width="${ancho}" height="${alto}" fill="url(#cielo)"/>`
    + loma('M0 34C160 4 330 2 520 28S900 52 1200 12V60H0Z', '#c9e2d6') + loma('M0 50C220 22 420 34 640 48S1010 40 1200 34V60H0Z', '#a9cfbd')
    + lines(titulo, margen, margen - 8, 26, '#4b2417', 'start', 900)
    + `<g transform="translate(${(ancho - (layout.width - from)) / 2 - from} ${arriba})">${figura(diagram, layout, false)}</g></svg>` };
}
