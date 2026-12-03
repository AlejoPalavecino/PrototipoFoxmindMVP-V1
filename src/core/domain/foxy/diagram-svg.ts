import type { FoxyDiagram } from './visual.ts';
import { diagramLayout, layoutFont, wrapText, type Point } from './diagram-layout.ts';

/**
 * F4 (D1): SVG de un esquema v3 con la misma geometría que el lector.
 * Lo rasteriza el servidor para el PNG guardado y el navegador para exportar.
 */
const ink = '#202c35', line = '#718d85', fill = '#f0f5f4', stroke = '#a6b9b3', head = '#dfeae7';
function escape(value: string): string {
  return value.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;').replace(/'/gu, '&apos;');
}
function lines(values: string[], x: number, y: number, size: number, weight = 400, anchor = 'start'): string {
  return `<text x="${x}" y="${y + size}" font-family="sans-serif" font-size="${size}" font-weight="${weight}" fill="${ink}" text-anchor="${anchor}">`
    + values.map((value, index) => `<tspan x="${x}" dy="${index ? size * layoutFont.lineHeight : 0}">${escape(value)}</tspan>`).join('') + '</text>';
}
function arrow(points: readonly Point[]): string {
  const [ex, ey] = points.at(-1)!, [sx, sy] = points.at(-2)!;
  const length = Math.hypot(ex - sx, ey - sy) || 1, ux = (ex - sx) / length, uy = (ey - sy) / length;
  const bx = ex - ux * 10, by = ey - uy * 10;
  return `<polyline points="${points.map(point => point.join(',')).join(' ')}" fill="none" stroke="${line}" stroke-width="2"/>`
    + `<polygon points="${ex},${ey} ${bx - uy * 5},${by + ux * 5} ${bx + uy * 5},${by - ux * 5}" fill="${line}"/>`;
}
const margin = 56;
const titleLines = (diagram: FoxyDiagram, width: number) => wrapText(diagram.title, Math.floor((width - margin * 2) / (30 * 0.56)), 2);
const titleHeight = (lines: number) => margin + lines * 39 + 16;

/** Tamaño de la exportación: el ancho sigue al dibujo, entre 900 y 1600 px, y el alto es justo, sin franjas vacías. */
export function diagramExportSize(diagram: FoxyDiagram): { width: number; height: number } {
  const layout = diagramLayout(diagram);
  const width = Math.min(1600, Math.max(900, Math.round(layout.width * 2 + margin * 2)));
  const scale = Math.min((width - margin * 2) / layout.width, 2.2);
  return { width, height: Math.ceil(titleHeight(titleLines(diagram, width).length) + layout.height * scale + margin) };
}

export function createTypedDiagramSvg(diagram: FoxyDiagram, width: number, height: number): string {
  const layout = diagramLayout(diagram);
  const title = titleLines(diagram, width);
  const top = titleHeight(title.length);
  const scale = Math.min((width - margin * 2) / layout.width, (height - top - margin) / layout.height, 2.2);
  const left = (width - layout.width * scale) / 2;
  const body = [
    layout.axis ? `<line x1="${layout.axis[0][0]}" y1="${layout.axis[0][1]}" x2="${layout.axis[1][0]}" y2="${layout.axis[1][1]}" stroke="${line}" stroke-width="3"/>` : '',
    ...layout.links.map(link => arrow(link.points)),
    ...layout.boxes.map(box => `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="10" fill="${fill}" stroke="${stroke}"/>`
      + (layout.axis ? `<circle cx="${layout.axis[0][0]}" cy="${box.y + box.h / 2}" r="7" fill="${line}"/>` : '')
      + (box.caption ? lines([box.caption], box.x + 12, box.y + 8, layoutFont.caption, 700) : '')
      + lines(box.lines, box.x + 12, box.y + 10 + (box.caption ? layoutFont.caption * 1.6 : 0), layoutFont.label, 600)),
    ...layout.links.filter(link => link.label).map(link => {
      const text = wrapText(link.label, 18, 2), w = Math.max(...text.map(item => [...item].length)) * layoutFont.link * 0.56 + 10;
      const h = text.length * layoutFont.link * layoutFont.lineHeight + 6;
      return `<rect x="${link.labelAt[0] - w / 2}" y="${link.labelAt[1] - h / 2}" width="${w}" height="${h}" rx="4" fill="#ffffff"/>`
        + lines(text, link.labelAt[0], link.labelAt[1] - h / 2 + 2, layoutFont.link, 400, 'middle');
    }),
    ...layout.cells.map(cell => `<rect x="${cell.x}" y="${cell.y}" width="${cell.w}" height="${cell.h}" fill="${cell.header ? head : '#ffffff'}" stroke="${stroke}"/>`
      + lines(cell.lines, cell.x + 12, cell.y + 10, layoutFont.cell, cell.header ? 700 : 400)),
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#ffffff"/>`
    + lines(title, margin, margin - 8, 30, 700) + `<g transform="translate(${left} ${top}) scale(${scale})">${body}</g></svg>`;
}
