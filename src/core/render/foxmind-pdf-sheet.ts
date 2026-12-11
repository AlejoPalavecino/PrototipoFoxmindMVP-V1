import { rgb, type PDFImage, type PDFPage } from 'pdf-lib';
import { foxMindPalette } from '../domain/documents/foxmind-docx.ts';
import type { FoxMindBlock, FoxMindDocument, FoxMindSection } from '../domain/documents/foxmind-document.ts';

// Geometría de la hoja FoxMind (A4, en puntos) y la hoja armada desde otros recursos (corte 10).

/**
 * Tabla de la hoja (corte 10, parte 10c): la rúbrica y los momentos del plan. Vive sólo en el PDF,
 * fuera del formato que devuelve la IA. Una fila no se parte entre hojas y la cabecera se repite.
 */
export type FoxMindSheetTable = { type: 'table'; columns: string[]; rows: string[][]; widths?: number[]; /** Una casilla por fila (10d). */ check?: boolean };
/** Opciones con una casilla para marcar y renglones para escribir (práctica en papel, 10d). */
export type FoxMindSheetChoices = { type: 'choices'; items: string[] };
export type FoxMindSheetLines = { type: 'lines'; count: number };
/** Figura (10e): una imagen PNG con su leyenda numerada, que no se parte entre hojas. */
export type FoxMindSheetFigure = { type: 'figure'; png: Uint8Array; caption: string };
export type FoxMindSheetExtra = FoxMindSheetTable | FoxMindSheetChoices | FoxMindSheetLines | FoxMindSheetFigure;
export type FoxMindSheetBlock = FoxMindBlock | FoxMindSheetExtra;
export type FoxMindSheetSection = Omit<FoxMindSection, 'blocks'> & { blocks: FoxMindSheetBlock[];
  /** Junto al título, p. ej. los minutos de un momento. */ aside?: string; /** Empieza en una hoja nueva (las respuestas, aparte). */ breakBefore?: boolean };
/** Un documento FoxMind o una hoja armada desde otro recurso; `facts` reemplaza «Lectura» en la fila de datos. */
export type FoxMindSheetDocument = Omit<FoxMindDocument, 'sections'> & { sections: FoxMindSheetSection[]; facts?: [string, string][] };

export const pageWidth = 595.28;
export const pageHeight = 841.89;
export const left = 62;
export const right = 62;
export const contentWidth = pageWidth - left - right;
export const top = 74;
export const bottom = 70;

export const bandHeight = 48; // 17 mm, la franja de la maqueta
export const marginColumn = 150; // columna de notas al margen, con su separación
export const noteWidth = 130;
/** Curvas de nivel de la franja (maqueta, viewBox 400×120): se dibujan en blanco, tenues. */
export const bandTopoPaths = [
  'M180 130c20-50 70-40 90-70s60-50 140-40', 'M210 130c18-36 60-32 82-58s52-40 118-32', 'M244 130c14-24 46-24 66-44s46-30 100-24',
  'M282 130c10-14 30-16 46-28s40-20 82-16', 'M324 130c8-8 18-8 30-14s28-10 56-8',
];

export const substitutes: Readonly<Record<string, string>> = { ' ': ' ', ' ': ' ', ' ': ' ', '‑': '-', '→': '->', '←': '<-', '≤': '<=', '≥': '>=', '≠': '!=', '­': '' };

export function color(value: string) {
  const channels = [1, 3, 5].map(index => Number.parseInt(value.slice(index, index + 2), 16) / 255);
  return rgb(channels[0]!, channels[1]!, channels[2]!);
}

export type FontKey = 'sans' | 'sansHeavy' | 'read' | 'readStrong' | 'readItalic';
export type Style = { font: FontKey; size: number; color: string };
export type Line = { segments: { text: string; style: Style; x: number }[]; height: number };
export type SheetToken = { text: string; style: Style; space: boolean };
type Laid = { lines: Line[]; justified: boolean[] };
/** Lo que el dibujo de la hoja le presta a estos bloques: la hoja actual, la posición y la composición de texto. */
export type SheetKit = {
  page(): PDFPage; y: number; readonly columnWidth: number; subject: string;
  layout(input: SheetToken[], maxWidth: number, options?: { indent?: number; leading?: number; hyphenate?: boolean }): Laid;
  tokens(text: string, base: Style, term: Style, italic: Style): SheetToken[];
  drawLines(laid: Laid, x: number, maxWidth: number): void;
  ensure(height: number): void; newPage(): void; color: typeof color;
  /** Las imágenes de las figuras, ya incrustadas en el PDF. */ image(png: Uint8Array): PDFImage;
};

const box = (kit: SheetKit, x: number, top: number, size = 9) => kit.page().drawRectangle({ x, y: pageHeight - top - size, width: size, height: size,
  borderColor: color(foxMindPalette.muted), borderWidth: 0.8 });

export const isSheetExtra = (block: FoxMindSheetBlock): block is FoxMindSheetExtra => ['table', 'choices', 'lines', 'figure'].includes(block.type);

export function drawSheetBlock(kit: SheetKit, block: FoxMindSheetExtra, anchor: () => void) {
  if (block.type === 'table') return drawTable(kit, block, anchor);
  if (block.type === 'figure') return drawFigure(kit, block, anchor);
  const body: Style = { font: 'read', size: 10.5, color: foxMindPalette.ink };
  if (block.type === 'choices') {
    kit.y += 4;
    block.items.forEach((item, at) => {
      const laid = kit.layout(kit.tokens(item, body, { ...body, font: 'sansHeavy', color: kit.subject }, { ...body, font: 'readItalic' }), kit.columnWidth - 24, { leading: 1.55 });
      kit.ensure(laid.lines[0]!.height);
      if (!at) anchor();
      box(kit, left + 4, kit.y + laid.lines[0]!.height * 0.72 - 8.5);
      kit.drawLines(laid, left + 24, kit.columnWidth - 24);
      kit.y += 3;
    });
    kit.y += 4;
    return;
  }
  // Renglones para escribir: cada uno cabe entero en la hoja.
  const gap = 22;
  kit.y += 2;
  for (let at = 0; at < block.count; at++) {
    kit.ensure(gap);
    if (!at) anchor();
    kit.y += gap;
    kit.page().drawLine({ start: { x: left, y: pageHeight - kit.y }, end: { x: left + kit.columnWidth, y: pageHeight - kit.y }, thickness: 0.5, color: color(foxMindPalette.line) });
  }
  kit.y += 8;
}

/** Tabla: las filas no se parten entre hojas y la cabecera se repite en cada hoja. */
function drawTable(kit: SheetKit, table: FoxMindSheetTable, anchor: () => void) {
  const pad = 6;
  const columns = table.check ? ['', ...table.columns] : table.columns;
  const shares = columns.map((_, at) => table.check && !at ? 0.3 : table.widths?.[table.check ? at - 1 : at] ?? 1);
  const sum = shares.reduce((acc, share) => acc + share, 0);
  const widths = shares.map(share => kit.columnWidth * share / sum);
  const xs = widths.map((_, at) => left + widths.slice(0, at).reduce((acc, w) => acc + w, 0));
  const lay = (row: string[], head: boolean) => (table.check ? ['', ...row] : row).map((cell, at) => {
    const first = at === (table.check ? 1 : 0);
    const base: Style = head ? { font: 'sansHeavy', size: 8.5, color: kit.subject } : { font: first ? 'sansHeavy' : 'read', size: first ? 9.5 : 9, color: foxMindPalette.ink };
    return kit.layout(kit.tokens(cell, base, { ...base, font: 'sansHeavy', color: kit.subject }, { ...base, font: 'readItalic' }), widths[at]! - pad * 2, { leading: 1.4 });
  });
  const heightOf = (cells: Laid[]) => Math.max(0, ...cells.map(cell => cell.lines.reduce((acc, line) => acc + line.height, 0))) + pad * 2;
  const header = lay(table.columns, true), headerHeight = heightOf(header), rows = table.rows.map(row => lay(row, false));
  const rule = { thickness: 0.5, color: color(foxMindPalette.line) };
  const drawRow = (cells: Laid[], height: number, head: boolean) => {
    const rowTop = kit.y, page = kit.page();
    if (head) page.drawRectangle({ x: left, y: pageHeight - rowTop - height, width: kit.columnWidth, height, color: color(kit.subject), opacity: 0.1 });
    else if (table.check) box(kit, xs[0]! + (widths[0]! - 10) / 2, rowTop + pad + 1, 10);
    cells.forEach((cell, at) => { kit.y = rowTop + pad; kit.drawLines(cell, xs[at]! + pad, widths[at]! - pad * 2); });
    for (const [at, x] of xs.entries()) if (at) page.drawLine({ start: { x, y: pageHeight - rowTop }, end: { x, y: pageHeight - rowTop - height }, ...rule });
    page.drawLine({ start: { x: left, y: pageHeight - rowTop - height }, end: { x: left + kit.columnWidth, y: pageHeight - rowTop - height },
      thickness: head ? 1 : 0.5, color: color(head ? kit.subject : foxMindPalette.line) });
    kit.y = rowTop + height;
  };
  kit.y += 8;
  kit.ensure(headerHeight + (rows[0] ? heightOf(rows[0]) : 0));
  anchor();
  drawRow(header, headerHeight, true);
  for (const row of rows) {
    const height = heightOf(row);
    if (kit.y + height > pageHeight - bottom) { kit.newPage(); drawRow(header, headerHeight, true); }
    drawRow(row, height, false);
  }
  kit.y += 10;
}

/** La figura entra entera en una hoja, centrada en la columna, con marco y la leyenda debajo. */
function drawFigure(kit: SheetKit, figure: FoxMindSheetFigure, anchor: () => void) {
  const image = kit.image(figure.png);
  const caption: Style = { font: 'sans', size: 9, color: foxMindPalette.muted };
  const laid = kit.layout(kit.tokens(figure.caption, caption, { ...caption, font: 'sansHeavy', color: kit.subject }, caption), kit.columnWidth, { leading: 1.4, hyphenate: false });
  const captionHeight = laid.lines.reduce((acc, line) => acc + line.height, 0) + 8;
  const size = image.scaleToFit(kit.columnWidth - 16, pageHeight - top - bottom - captionHeight - 32);
  kit.y += 10;
  kit.ensure(size.height + 16 + captionHeight);
  anchor();
  const page = kit.page();
  page.drawRectangle({ x: left, y: pageHeight - kit.y - size.height - 16, width: kit.columnWidth, height: size.height + 16,
    borderColor: color(foxMindPalette.line), borderWidth: 0.6, color: rgb(1, 1, 1) });
  page.drawImage(image, { x: left + (kit.columnWidth - size.width) / 2, y: pageHeight - kit.y - 8 - size.height, ...size });
  kit.y += size.height + 16 + 8;
  kit.drawLines(laid, left, kit.columnWidth);
  kit.y += 12;
}

