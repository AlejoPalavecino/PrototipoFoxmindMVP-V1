import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, PDFName, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import {
  foxMindBlockLabels, foxMindInlineRuns, foxMindReadingMinutes,
  type FoxMindBlock, type FoxMindDocumentMeta, type FoxMindNote,
} from '../domain/documents/foxmind-document.ts';
import {
  pageWidth, pageHeight, left, right, contentWidth, top, bottom, bandHeight, marginColumn, noteWidth, bandTopoPaths, substitutes, color,
  drawSheetBlock, isSheetExtra, type FontKey, type SheetToken, type FoxMindSheetBlock, type FoxMindSheetDocument, type Line, type Style,
} from './foxmind-pdf-sheet.ts';
import { foxMindBlockStyles, foxMindPalette } from '../domain/documents/foxmind-docx.ts';
import { spanishHyphenationPoints } from '../domain/documents/spanish-hyphenation.ts';
import { readableSource } from '../domain/documents/resource-markdown.ts';
import { createTagger, type TagElement, type TagTarget } from './foxmind-pdf-tags.ts';
import { drawSideBlock, drawSideRoute } from './foxmind-pdf-side.ts';
import { sheetSubjectInk } from '../domain/documents/sheet-ink.ts';

/**
 * PDF A4 con la plantilla FoxMind (F0). Es puro: recibe las tipografías y las
 * imágenes como bytes, así corre igual en el navegador y en las pruebas.
 * Nunito para títulos y etiquetas; Literata justificada con división silábica
 * para el texto corrido; marca de agua del trazo del logo en cada hoja.
 */

export type FoxMindPdfAssets = {
  nunitoRegular: Uint8Array; nunitoHeavy: Uint8Array;
  literataRegular: Uint8Array; literataSemibold: Uint8Array; literataItalic: Uint8Array;
  logoPng?: Uint8Array; watermarkPng?: Uint8Array;
};

/**
 * `metadataDate` fija las fechas del archivo: el servidor lo usa para que la misma revisión dé siempre los mismos bytes.
 * `strictGlyphs` rechaza un carácter sin glifo ni sustituto en lugar de dibujar «?».
 */
export type FoxMindPdfOptions = { metadataDate?: Date; strictGlyphs?: boolean; /** PDF etiquetado: estructura, orden de lectura y artefactos (foxy-pdf-v3). */ tagged?: boolean;
  /** Etiqueta de cada bloque al costado, como la maqueta. Sólo la descarga del navegador: cambia el dibujo publicado (foxy-pdf-v3). */ sideLabels?: boolean };

export type { FoxMindSheetBlock, FoxMindSheetDocument, FoxMindSheetSection, FoxMindSheetTable } from './foxmind-pdf-sheet.ts';
/** Lo que se escribió en cada hoja, para las pruebas: no cambia el PDF. */
export type FoxMindPdfTrace = { page: number; text: string; x: number; y: number; color: string };


export async function createFoxMindPdf(document: FoxMindSheetDocument, meta: FoxMindDocumentMeta, assets: FoxMindPdfAssets, trace?: FoxMindPdfTrace[], options: FoxMindPdfOptions = {}): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(document.title);
  pdf.setAuthor('FoxMind');
  pdf.setCreator('FoxMind');
  pdf.setLanguage('es-AR');
  if (options.metadataDate) { pdf.setCreationDate(options.metadataDate); pdf.setModificationDate(options.metadataDate); }
  pdf.registerFontkit(fontkit);
  const fonts: Record<FontKey, PDFFont> = {
    sans: await pdf.embedFont(assets.nunitoRegular, { subset: true }),
    sansHeavy: await pdf.embedFont(assets.nunitoHeavy, { subset: true }),
    read: await pdf.embedFont(assets.literataRegular, { subset: true }),
    readStrong: await pdf.embedFont(assets.literataSemibold, { subset: true }),
    readItalic: await pdf.embedFont(assets.literataItalic, { subset: true }),
  };
  const glyphs = Object.fromEntries(Object.entries(fonts).map(([key, font]) => [key, new Set(font.getCharacterSet())])) as Record<FontKey, Set<number>>;
  const logo: PDFImage | undefined = assets.logoPng ? await pdf.embedPng(assets.logoPng) : undefined;
  const watermark: PDFImage | undefined = assets.watermarkPng ? await pdf.embedPng(assets.watermarkPng) : undefined;
  const figures = new Map<Uint8Array, PDFImage>();
  for (const block of document.sections.flatMap(section => section.blocks)) if (block.type === 'figure') figures.set(block.png, await pdf.embedPng(block.png));
  const blockText = (block: FoxMindSheetBlock) => block.type === 'table' ? block.rows.flat().join(' ') : block.type === 'lines' ? ''
    : block.type === 'figure' ? block.caption : block.type === 'legend' ? block.items.map(item => `${item.title} ${item.text ?? ''}`).join(' ')
    : block.type === 'list' || block.type === 'choices' ? block.items.join(' ') : block.type === 'check' ? `${block.question} ${block.answer}`
    : block.type === 'definition' ? `${block.term} ${block.text}` : block.text;
  const reading = () => foxMindReadingMinutes({ ...document, sections: document.sections.map(section => ({ ...section,
    blocks: section.blocks.map(block => isSheetExtra(block) ? { type: 'paragraph' as const, text: blockText(block) } : block) })) });
  // ---- Etiquetas (sólo con `tagged`): cada párrafo o rótulo es un elemento de estructura; la franja, el pie y las marcas son artefactos.
  const tagger = options.tagged ? createTagger(pdf) : undefined;
  let forced: TagTarget | undefined, roleName = 'P', open: TagElement | undefined, inLines = 0;
  const target = (): TagTarget => forced ?? (open ??= tagger!.element(roleName));
  const withTag = (next: TagTarget | undefined, run: () => void) => { const saved = forced; forced = next; try { run(); } finally { forced = saved; } };
  const withRole = (role: string, run: () => void) => {
    const saved = roleName, savedOpen = open;
    roleName = role; open = undefined;
    try { run(); } finally { roleName = saved; open = savedOpen; }
  };
  const subject = sheetSubjectInk(meta.subjectColor, foxMindPalette.pine);

  /** Reemplaza caracteres sin glifo en la tipografía elegida. */
  const clean = (text: string, font: FontKey) => [...text].map(char => {
    const code = char.codePointAt(0)!;
    if (glyphs[font].has(code)) return char;
    const substitute = substitutes[char];
    if (substitute !== undefined) return substitute;
    if (options.strictGlyphs) throw new Error('Unsupported glyph');
    return glyphs[font].has(0x3f) ? '?' : '';
  }).join('');
  const width = (text: string, style: Style) => fonts[style.font].widthOfTextAtSize(clean(text, style.font), style.size);

  // ---- Composición de líneas: justificado, sangría y división silábica.
  type Token = SheetToken;
  const uniform = (text: string, style: Style) => tokens(text, style, style, style);
  const ink = (font: Style['font'], size: number, tone: string = foxMindPalette.ink): Style => ({ font, size, color: tone });
  function tokens(text: string, base: Style, term: Style, italic: Style): Token[] {
    const out: Token[] = [];
    for (const run of foxMindInlineRuns(text.replace(/\s*\n\s*/gu, ' '))) {
      const style = run.style === 'term' ? term : run.style === 'italic' ? italic : base;
      for (const part of run.text.split(/( +)/u)) if (part) out.push({ text: part.startsWith(' ') ? ' ' : part, style, space: part.startsWith(' ') });
    }
    return out;
  }
  function layout(input: Token[], maxWidth: number, { indent = 0, leading = 1.6, hyphenate = true } = {}): { lines: Line[]; justified: boolean[] } {
    const lines: Line[] = [];
    const justified: boolean[] = [];
    let current: Line['segments'] = [];
    let x = indent;
    let lineSize = 0;
    const push = (full: boolean) => {
      while (current.length && current.at(-1)!.text === ' ') current.pop();
      lines.push({ segments: current, height: Math.max(lineSize, 1) * leading });
      justified.push(full);
      current = []; x = 0; lineSize = 0;
    };
    const queue = [...input];
    while (queue.length) {
      const token = queue.shift()!;
      lineSize = Math.max(lineSize, token.style.size);
      if (token.space) { if (current.length) { current.push({ text: ' ', style: token.style, x }); x += width(' ', token.style); } continue; }
      const tokenWidth = width(token.text, token.style);
      if (x + tokenWidth <= maxWidth || (!current.length && tokenWidth <= maxWidth)) {
        current.push({ text: token.text, style: token.style, x }); x += tokenWidth; continue;
      }
      // Intentar cortar con guion en una sílaba.
      const word = /^([«“"(¿¡]*)(\p{L}+)([^\p{L}]*)$/u.exec(token.text);
      if (hyphenate && word) {
        const points = spanishHyphenationPoints(word[2]!).reverse();
        const cut = points.find(point => x + width(word[1]! + word[2]!.slice(0, point) + '-', token.style) <= maxWidth);
        if (cut !== undefined) {
          current.push({ text: word[1]! + word[2]!.slice(0, cut) + '-', style: token.style, x });
          push(true);
          queue.unshift({ text: word[2]!.slice(cut) + word[3]!, style: token.style, space: false });
          continue;
        }
      }
      if (!current.length) {
        // Palabra más larga que la línea: se corta por caracteres.
        let piece = '';
        for (const char of token.text) {
          if (width(piece + char, token.style) > maxWidth - x && piece) break;
          piece += char;
        }
        current.push({ text: piece, style: token.style, x });
        push(false);
        queue.unshift({ text: token.text.slice(piece.length), style: token.style, space: false });
        continue;
      }
      push(true);
      queue.unshift(token);
    }
    if (current.length) push(false);
    return { lines, justified };
  }

  // ---- Páginas.
  let page: PDFPage;
  let y = 0; // distancia desde el borde superior
  const pages: PDFPage[] = [];
  let marginBottom = 0; // hasta dónde llegan las notas al margen en la hoja actual
  function newPage(first: boolean) {
    page = pdf.addPage([pageWidth, pageHeight]);
    pages.push(page);
    tagger?.addPage(page, pages.length - 1);
    const savedTag = forced;
    forced = tagger ? 'Artifact' : undefined;
    marginBottom = 0;
    if (watermark) {
      const w = 270, h = w * watermark.height / watermark.width;
      for (let at = 160; at < pageHeight - 60; at += h + 120) page.drawImage(watermark, { x: pageWidth - w + 36, y: pageHeight - at - h, width: w, height: h });
    }
    const kind = meta.kindLabel;
    const label = meta.serial ? `${kind} · N.º ${meta.serial}` : kind;
    if (first) {
      // Franja de la maqueta con el color de la materia (DO-2): curvas de nivel, marca y tipo.
      page.drawRectangle({ x: 0, y: pageHeight - bandHeight, width: pageWidth, height: bandHeight, color: color(subject) });
      const scale = pageWidth / 400;
      for (const path of bandTopoPaths) page.drawSvgPath(path, { x: 0, y: pageHeight + (60 * scale - bandHeight / 2), scale, borderColor: color('#ffffff'), borderWidth: 1.2, borderOpacity: 0.22 });
      text('FoxMind', left, bandHeight / 2 + 5, { font: 'sansHeavy', size: 15, color: '#fff4e0' });
      const style: Style = { font: 'sansHeavy', size: 8.5, color: '#ffffff' };
      text(label, pageWidth - right - width(label, style), bandHeight / 2 + 3, style);
    } else {
      // Hojas siguientes: tipo a la izquierda y título en el color de la materia.
      const kindStyle: Style = { font: 'sansHeavy', size: 8.5, color: foxMindPalette.muted };
      const titleStyle: Style = { font: 'sansHeavy', size: 8.5, color: subject };
      text(label, left, 40, kindStyle);
      const room = contentWidth - width(label, kindStyle) - 24;
      const title = fit(document.title, titleStyle, room);
      text(title, pageWidth - right - width(title, titleStyle), 40, titleStyle);
    }
    forced = savedTag;
    y = first ? bandHeight + 22 : top;
  }
  /** Recorta con puntos suspensivos lo que no entra en `room`. */
  function fit(value: string, style: Style, room: number) {
    if (width(value, style) <= room) return value;
    let cut = value;
    while (cut.length > 1 && width(cut + '…', style) > room) cut = cut.slice(0, -1);
    return cut.trimEnd() + '…';
  }
  const spaced = (value: string, style: Style, spacing = 0.7) => width(value, style) + Math.max(0, [...value].length - 1) * spacing;
  function text(value: string, x: number, baseline: number, style: Style, characterSpacing = 0) {
    const content = clean(value, style.font);
    if (!content) return;
    trace?.push({ page: pages.indexOf(page) + 1, text: content, x, y: baseline, color: style.color });
    const paint = () => {
      if (!characterSpacing) { page.drawText(content, { x, y: pageHeight - baseline, size: style.size, font: fonts[style.font], color: color(style.color) }); return; }
      let at = x;
      for (const char of content) {
        page.drawText(char, { x: at, y: pageHeight - baseline, size: style.size, font: fonts[style.font], color: color(style.color) });
        at += fonts[style.font].widthOfTextAtSize(char, style.size) + characterSpacing;
      }
    };
    if (!tagger) { paint(); return; }
    tagger.mark(page, target(), paint);
    if (!inLines) open = undefined;
  }
  function ensure(height: number) {
    if (y + height <= pageHeight - bottom) return;
    newPage(false);
  }
  /** Dibuja líneas ya compuestas en x, con fondo opcional por tramo de página. */
  function drawLines(laid: { lines: Line[]; justified: boolean[] }, x: number, maxWidth: number, opts: { justify?: boolean; onPageBreak?: () => void } = {}) {
    inLines++;
    laid.lines.forEach((line, index) => {
      if (y + line.height > pageHeight - bottom) {
        newPage(false);
        opts.onPageBreak?.();
      }
      const baseline = y + line.height * 0.72;
      const words = line.segments.filter(segment => segment.text !== ' ');
      const spaces = line.segments.filter(segment => segment.text === ' ').length;
      const natural = line.segments.length ? line.segments.at(-1)!.x + width(line.segments.at(-1)!.text, line.segments.at(-1)!.style) : 0;
      const extra = opts.justify && laid.justified[index] && spaces ? (maxWidth - natural) / spaces : 0;
      let shift = 0;
      for (const segment of line.segments) {
        if (segment.text === ' ') { shift += extra; continue; }
        text(segment.text, x + segment.x + shift, baseline, segment.style);
      }
      void words;
      y += line.height;
    });
    if (!--inLines) open = undefined;
  }

  const body: Style = { font: 'read', size: 10.5, color: foxMindPalette.ink };
  const term: Style = { font: 'sansHeavy', size: 10.5, color: subject };
  const italic: Style = { font: 'readItalic', size: 10.5, color: foxMindPalette.ink };

  /** Ancho del texto: se angosta en las secciones con notas, que van al margen. */
  let columnWidth = contentWidth;
  // Lo que la hoja suma para otros recursos (tablas, casillas, renglones) se dibuja en foxmind-pdf-sheet.ts.
  const kit = { page: () => page!, get y() { return y; }, set y(value: number) { y = value; }, get columnWidth() { return columnWidth; },
    subject, layout, tokens, drawLines, ensure, newPage: () => newPage(false), color, image: (png: Uint8Array) => figures.get(png)! };

  // ---- Cabecera del documento.
  newPage(true);
  if (meta.trail.length) {
    let x = left;
    meta.trail.forEach((step, index) => {
      const style: Style = { font: 'sansHeavy', size: 9, color: index ? foxMindPalette.muted : subject };
      if (index) { text('›', x, y + 10, { font: 'sansHeavy', size: 9, color: foxMindPalette.faint }); x += 12; }
      const w = width(step, style);
      const tint = subject === foxMindPalette.pine ? { color: color(foxMindPalette.pineSoft) } : { color: color(subject), opacity: 0.12 };
      if (!index) page!.drawRectangle({ x: x - 6, y: pageHeight - y - 14, width: w + 12, height: 17, ...tint });
      text(step, x, y + 10, style);
      x += w + (index ? 8 : 14);
    });
    y += 30;
  }
  const titleLaid = layout(uniform(document.title, ink('sansHeavy', 24)), contentWidth * 0.86, { leading: 1.18, hyphenate: false });
  withRole('Title', () => drawLines(titleLaid, left, contentWidth));
  y += 8;
  page!.drawRectangle({ x: left, y: pageHeight - y - 4, width: 40, height: 4, color: color(foxMindPalette.orange) });
  y += 18;
  if (document.dek) {
    drawLines(layout(tokens(document.dek, ink('readItalic', 12.5, foxMindPalette.inkSoft), ink('readItalic', 12.5, foxMindPalette.inkSoft),
      ink('read', 12.5, foxMindPalette.inkSoft)), contentWidth * 0.82, { leading: 1.5 }), left, contentWidth);
    y += 12;
  }
  // Fila de datos.
  const facts: [string, string][] = [];
  if (meta.preparedFor) facts.push(['Preparado para', meta.preparedFor]);
  if (meta.date) facts.push(['Fecha', meta.date]);
  if (meta.level) facts.push(['Nivel', meta.level]);
  facts.push(...document.facts ?? [['Lectura', `${reading()} min`]]);
  page!.drawLine({ start: { x: left, y: pageHeight - y }, end: { x: pageWidth - right, y: pageHeight - y }, thickness: 0.6, color: color(foxMindPalette.line) });
  let factX = left;
  for (const [index, [name, value]] of facts.entries()) {
    const valueStyle: Style = { font: 'sansHeavy', size: 9.5, color: foxMindPalette.ink };
    const labelStyle: Style = { font: 'sansHeavy', size: 7, color: foxMindPalette.faint };
    if (index) page!.drawLine({ start: { x: factX - 11, y: pageHeight - y - 8 }, end: { x: factX - 11, y: pageHeight - y - 34 }, thickness: 0.6, color: color(foxMindPalette.line) });
    text(name.toLocaleUpperCase('es'), factX, y + 17, labelStyle, 0.6);
    text(value, factX, y + 30, valueStyle);
    factX += Math.max(width(value, valueStyle), spaced(name.toLocaleUpperCase('es'), labelStyle, 0.6)) + 22;
  }
  y += 44;
  page!.drawLine({ start: { x: left, y: pageHeight - y }, end: { x: pageWidth - right, y: pageHeight - y }, thickness: 0.6, color: color(foxMindPalette.line) });
  y += 16;
  // Ruta.
  if (document.objectives.length && options.sideLabels) drawSideRoute(kit, document.objectives);
  else if (document.objectives.length) {
    text('TU RUTA', left, y + 9, { font: 'sansHeavy', size: 8.5, color: foxMindPalette.lake }, 0.8);
    const minutes = `${reading()} min de lectura${document.checks.length ? ` · ${document.checks.length} preguntas para comprobar` : ''}`;
    const minutesStyle: Style = { font: 'sans', size: 8.5, color: foxMindPalette.muted };
    text(minutes, pageWidth - right - width(minutes, minutesStyle), y + 9, minutesStyle);
    y += 18;
    text('Al terminar vas a poder:', left, y + 9, { font: 'sans', size: 9.5, color: foxMindPalette.muted });
    y += 16;
    for (const [index, objective] of document.objectives.entries()) {
      const laid = layout(uniform(objective, ink('sansHeavy', 10)), contentWidth - 24, { leading: 1.45, hyphenate: false });
      ensure(laid.lines[0]!.height + 4);
      page!.drawCircle({ x: left + 7.5, y: pageHeight - y - 7.5, size: 7.5, color: color(foxMindPalette.orange) });
      const number = String(index + 1);
      text(number, left + 7.5 - width(number, { font: 'sansHeavy', size: 8, color: '#ffffff' }) / 2, y + 10.4, { font: 'sansHeavy', size: 8, color: '#ffffff' });
      drawLines(laid, left + 24, contentWidth - 24);
      y += 4;
    }
    y += 8;
    page!.drawLine({ start: { x: left, y: pageHeight - y }, end: { x: pageWidth - right, y: pageHeight - y }, thickness: 0.6, color: color(foxMindPalette.line), dashArray: [3, 3] });
    y += 6;
  }

  // ---- Secciones.
  /** Dibuja las notas en la columna del margen, a la altura del bloque que usa el término. */
  function placeNotes(notes: readonly FoxMindNote[]) {
    const x = pageWidth - right - noteWidth;
    const resume = y;
    for (const note of notes) {
      const muted = ink('sans', 8.5, foxMindPalette.muted);
      const laid = layout([...uniform(`${note.term}  `, ink('sansHeavy', 8.5)),
        ...tokens(note.text, muted, ink('sansHeavy', 8.5, foxMindPalette.muted), muted)], noteWidth - 9, { leading: 1.45, hyphenate: false });
      const height = laid.lines.reduce((sum, line) => sum + line.height, 0);
      const at = Math.max(top, Math.min(Math.max(resume, marginBottom + 8), pageHeight - bottom - height));
      page!.drawRectangle({ x, y: pageHeight - at - height, width: 1.6, height, color: color(foxMindPalette.trail) });
      y = at;
      drawLines(laid, x + 9, noteWidth - 9);
      marginBottom = at + height;
    }
    y = resume;
  }
  let numbered = 0; // Una sección sin título (la introducción de un plan) no toma número.
  document.sections.forEach(section => {
    if (section.breakBefore && y > top + 1) newPage(false);
    if (section.heading) {
      const index = numbered++;
      const asideStyle: Style = { font: 'sansHeavy', size: 9.5, color: subject };
      const asideWidth = section.aside ? width(section.aside, asideStyle) + 16 : 0;
      const headingLaid = layout(uniform(section.heading, ink('sansHeavy', 15)), contentWidth - 30 - asideWidth, { leading: 1.25, hyphenate: false });
      y += 20;
      ensure(headingLaid.lines.length * 19 + 60);
      withTag(tagger && 'Artifact', () => text(String(index + 1), left, y + 15, { font: 'sansHeavy', size: 17, color: foxMindPalette.orange }));
      if (section.aside) text(section.aside, pageWidth - right - asideWidth + 16, y + 14, asideStyle);
      withRole('H1', () => drawLines(headingLaid, left + 26, contentWidth - 26 - asideWidth));
      y += 8;
    }
    // Cada nota va junto al primer bloque que usa su término; si ninguno lo usa, junto al primero.
    columnWidth = section.notes.length ? contentWidth - marginColumn : contentWidth;
    const anchored = new Map<number, typeof section.notes>();
    for (const note of section.notes) {
      const found = section.blocks.findIndex(block => blockText(block).toLocaleLowerCase('es').includes(note.term.toLocaleLowerCase('es')));
      const at = Math.max(0, found);
      anchored.set(at, [...(anchored.get(at) ?? []), note]);
    }
    let previous: FoxMindSheetBlock['type'] | 'start' = 'start';
    section.blocks.forEach((block, blockIndex) => {
      const notes = anchored.get(blockIndex) ?? [];
      if (block.type === 'paragraph') {
        block.text.split(/\n{2,}/u).forEach((part, at) => {
          const indent = previous === 'paragraph' || at > 0 ? 16 : 0;
          const laid = layout(tokens(part, body, term, italic), columnWidth, { indent, leading: 1.62 });
          ensure(laid.lines[0]!.height * Math.min(2, laid.lines.length));
          if (!at) placeNotes(notes);
          // La sangría vive en la posición del primer segmento.
          drawLines(laid, left, columnWidth, { justify: true });
          y += 2;
        });
      } else if (block.type === 'list') {
        y += 4;
        const listTag = tagger?.element('L');
        block.items.forEach((item, at) => {
          const itemTag = listTag && tagger!.element('LI', listTag);
          const laid = layout(tokens(item, body, term, italic), columnWidth - 22, { leading: 1.55 });
          ensure(laid.lines[0]!.height);
          if (!at) placeNotes(notes);
          const marker = block.ordered ? `${at + 1}.` : '•';
          withTag(itemTag && tagger!.element('Lbl', itemTag), () => text(marker, left + 4, y + laid.lines[0]!.height * 0.72, { font: 'sansHeavy', size: 10, color: foxMindPalette.orange }));
          withTag(itemTag && tagger!.element('LBody', itemTag), () => drawLines(laid, left + 22, columnWidth - 22));
          y += 2;
        });
        y += 4;
      } else if (isSheetExtra(block)) {
        drawSheetBlock(kit, block, () => placeNotes(notes));
      } else {
        if (options.sideLabels) drawSideBlock(kit, block, () => placeNotes(notes)); else drawBlock(block, () => placeNotes(notes));
      }
      previous = block.type;
    });
    // El texto que sigue a la sección no se cruza con sus notas.
    if (section.notes.length && marginBottom > y && pages.at(-1) === page) y = marginBottom + 6;
    columnWidth = contentWidth;
  });

  /** Un bloque rotulado no se parte entre hojas; si es más largo que una hoja, sigue en la siguiente con «sigue» (DO-4). */
  function drawBlock(block: Exclude<FoxMindBlock, { type: 'paragraph' | 'list' }>, anchor: () => void = () => {}) {
    const style = foxMindBlockStyles[block.type];
    const pad = 11;
    const blockWidth = columnWidth;
    const inner = blockWidth - pad * 2 - 4;
    const labelText = (block.type === 'definition' ? `${foxMindBlockLabels.definition} · ${block.term}` : foxMindBlockLabels[block.type]).toLocaleUpperCase('es');
    const blockBody: Style = { font: 'read', size: 10, color: foxMindPalette.ink };
    const blockTerm: Style = { font: 'sansHeavy', size: 10, color: style.accent };
    const blockItalic: Style = { font: 'readItalic', size: 10, color: foxMindPalette.ink };
    const parts: { lines: Line[]; justified: boolean[] }[] = [];
    if (block.type === 'check') {
      parts.push(layout(tokens(block.question, blockBody, blockTerm, blockItalic), inner, { leading: 1.55 }));
      parts.push(layout([{ text: 'Respuesta:', style: { font: 'sansHeavy', size: 9, color: style.accent }, space: false }, { text: ' ', style: blockItalic, space: true },
        ...tokens(block.answer, blockItalic, blockTerm, blockBody)], inner, { leading: 1.55 }));
    } else parts.push(layout(tokens(block.text, blockBody, blockTerm, blockItalic), inner, { leading: 1.55 }));
    const labelHeight = 15;
    const textHeight = parts.reduce((sum, part) => sum + part.lines.reduce((acc, line) => acc + line.height, 0), 0);
    const total = pad + labelHeight + textHeight + pad - 4;
    y += 6;
    const firstLine = parts[0]?.lines[0]?.height ?? 0;
    ensure(total <= pageHeight - top - bottom ? total : pad + labelHeight + firstLine);
    anchor();
    const drawBackground = (from: number, to: number) => {
      const height = to - from;
      if (height <= 0) return;
      page!.drawRectangle({ x: left, y: pageHeight - to, width: blockWidth, height, color: color(style.fill),
        borderColor: style.border ? color(style.border) : undefined, borderWidth: style.border ? 0.6 : 0 });
      if (!style.border) page!.drawRectangle({ x: left, y: pageHeight - to, width: 3, height, color: color(style.accent) });
    };
    // Paginación en seco: tramos de fondo por hoja, que se dibujan antes que el texto.
    const segments: [number, number][] = [];
    let cursor = y, segmentStart = y;
    cursor += pad + labelHeight;
    for (const part of parts) for (const line of part.lines) {
      if (cursor + line.height > pageHeight - bottom) { segments.push([segmentStart, cursor]); cursor = top + pad + labelHeight; segmentStart = top; }
      cursor += line.height;
    }
    cursor += pad - 4;
    segments.push([segmentStart, cursor]);
    let next = 0;
    const paint = () => { const segment = segments[next++]; if (segment) drawBackground(segment[0], segment[1]); };
    const label = (value: string) => { y += pad; text(value, left + pad + 4, y + 8, { font: 'sansHeavy', size: 7.5, color: style.accent }, 0.8); y += labelHeight; };
    paint();
    label(labelText);
    for (const part of parts) drawLines(part, left + pad + 4, inner, { onPageBreak: () => { paint(); label(`${labelText} · SIGUE`); } });
    y = segments.at(-1)![1];
    y += 8;
  }

  // ---- Para comprobar y fuentes.
  if (document.checks.length) {
    y += 22;
    ensure(80);
    page!.drawRectangle({ x: left, y: pageHeight - y - 1.5, width: contentWidth, height: 1.5, color: color(foxMindPalette.ink) });
    y += 12;
    withRole('H1', () => text('Para comprobar', left, y + 14, { font: 'sansHeavy', size: 15, color: foxMindPalette.ink }));
    y += 26;
    document.checks.forEach((check, index) => {
      const laid = layout(tokens(check.question, body, term, italic), contentWidth - 24, { leading: 1.55 });
      const answer = layout([{ text: 'Respuesta:', style: { font: 'sansHeavy', size: 9, color: foxMindPalette.pine }, space: false }, { text: ' ', style: italic, space: true },
        ...tokens(check.answer, { ...italic, size: 9.5, color: foxMindPalette.muted }, term, body)], contentWidth - 24, { leading: 1.5 });
      ensure(laid.lines[0]!.height * 2);
      text(`${index + 1}.`, left, y + laid.lines[0]!.height * 0.72, { font: 'sansHeavy', size: 10.5, color: foxMindPalette.orange });
      drawLines(laid, left + 24, contentWidth - 24, { justify: true });
      drawLines(answer, left + 24, contentWidth - 24);
      y += 10;
    });
  }
  if (document.sources.length) {
    y += 10;
    ensure(40);
    page!.drawLine({ start: { x: left, y: pageHeight - y }, end: { x: pageWidth - right, y: pageHeight - y }, thickness: 0.6, color: color(foxMindPalette.line) });
    y += 10;
    withRole('H1', () => text('FUENTES', left, y + 8, { font: 'sansHeavy', size: 8, color: foxMindPalette.ink }, 0.8));
    y += 16;
    document.sources.forEach((source, index) => {
      const sourceStyle: Style = { font: 'read', size: 9, color: foxMindPalette.muted };
      const laid = layout(tokens(readableSource(source), sourceStyle, { ...sourceStyle, font: 'readStrong' }, { ...sourceStyle, font: 'readItalic' }), contentWidth - 20, { leading: 1.45 });
      ensure(laid.lines[0]!.height);
      text(String(index + 1), left, y + laid.lines[0]!.height * 0.72, { font: 'sansHeavy', size: 9, color: foxMindPalette.orangeInk });
      drawLines(laid, left + 20, contentWidth - 20);
      y += 3;
    });
  }

  // ---- Pie de la maqueta: marca, título, FoxMind y «Hoja n de N».
  pages.forEach((sheet, index) => {
    page = sheet;
    forced = tagger ? 'Artifact' : undefined;
    const baseline = pageHeight - bottom + 41;
    sheet.drawLine({ start: { x: left, y: bottom - 22 }, end: { x: pageWidth - right, y: bottom - 22 }, thickness: 0.6, color: color(foxMindPalette.line) });
    let x = left;
    if (logo) { const h = 13, w = h * logo.width / logo.height; sheet.drawImage(logo, { x, y: bottom - 44, width: w, height: h }); x += w + 7; }
    const counter = `Hoja ${index + 1} de ${pages.length}`;
    const counterStyle: Style = { font: 'sansHeavy', size: 8, color: foxMindPalette.ink };
    const brandStyle: Style = { font: 'sans', size: 8, color: foxMindPalette.muted };
    const counterX = pageWidth - right - width(counter, counterStyle);
    const brandX = counterX - 14 - width('FoxMind', brandStyle);
    const titleStyle: Style = { font: 'sansHeavy', size: 8, color: foxMindPalette.ink };
    text(fit(document.title, titleStyle, brandX - 14 - x), x, baseline, titleStyle);
    text('FoxMind', brandX, baseline, brandStyle);
    text(counter, counterX, baseline, counterStyle);
  });
  forced = undefined;
  tagger?.finish(pdf.getPageCount());
  if (tagger) for (const sheet of pages) sheet.node.delete(PDFName.of('Annots')); // sin enlaces ni acciones, como el PDF v2
  return pdf.save();
}
