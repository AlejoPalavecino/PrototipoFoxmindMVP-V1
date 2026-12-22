import { foxMindBlockLabels, type FoxMindBlock } from '../domain/documents/foxmind-document.ts';
import { bottom, color, left, pageHeight, roundedBox, top, type Laid, type SheetKit, type Style } from './foxmind-pdf-sheet.ts';

/**
 * Bloques con la etiqueta al costado, como la hoja de la maqueta (.d-b y .d-ruta). Se piden con `sideLabels`, que sólo usa la
 * descarga del navegador: el PDF que publica el servidor (foxy-pdf-v3) conserva su dibujo y sus bytes.
 */
type Labelled = Exclude<FoxMindBlock, { type: 'paragraph' | 'list' }>;
type Look = { fill?: string; accent: string; icon: string[]; border?: string };

/** Íconos de Lucide en su grilla de 24. */
const icons = {
  bulb: ['M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5', 'M9 18h6', 'M10 22h4'],
  book: ['M12 7v14', 'M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z'],
  edit: ['M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7', 'M18.4 2.6a1 1 0 0 1 3 3l-9 9L8 16l1-4z'],
  warning: ['m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3', 'M12 9v4', 'M12 17v.1'],
  link: ['M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'],
  check: ['M20 6 9 17l-5-5'],
  file: ['M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z', 'M14 2v4a2 2 0 0 0 2 2h4', 'M8 13h8', 'M8 17h8'],
  route: ['M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15', 'M9 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0', 'M21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
};
const looks: Readonly<Record<Labelled['type'], Look>> = {
  key: { fill: '#ffe9da', accent: '#b8420a', icon: icons.bulb }, definition: { fill: '#e3f0fb', accent: '#1b3a52', icon: icons.book },
  example: { fill: '#f6ecdf', accent: '#4b2417', icon: icons.edit }, warning: { fill: '#fff1cc', accent: '#8a5a00', icon: icons.warning },
  connection: { fill: '#e3f0fb', accent: '#1b3a52', icon: icons.link }, check: { fill: '#e2f0ea', accent: '#1d6b57', icon: icons.check },
  source: { accent: '#5b6672', icon: icons.file },
};
const ink = '#1c2e3b', padX = 11.5, padY = 9, labelWidth = 76, gap = 9, radius = 8.5;

type Part = { laid: Laid; bullet?: boolean };
const heightOf = (laid: Laid) => laid.lines.reduce((sum, line) => sum + line.height, 0);
const innerWidth = (kit: SheetKit) => kit.columnWidth - padX * 2 - labelWidth - gap;

/** No se parte entre hojas; si es más largo que una hoja, sigue en la siguiente con «sigue» (DO-4). */
function drawSide(kit: SheetKit, label: string, look: Look, parts: Part[], anchor: () => void) {
  const pad = look.fill || look.border ? padY : 2, inner = innerWidth(kit), textX = left + padX + labelWidth + gap;
  const labelStyle: Style = { font: 'sansHeavy', size: 8.3, color: look.accent };
  const layLabel = (value: string) => kit.layout(kit.tokens(value, labelStyle, labelStyle, labelStyle), labelWidth - 14, { leading: 1.3, hyphenate: false });
  const labelHeight = heightOf(layLabel(label)), textHeight = parts.reduce((sum, part) => sum + heightOf(part.laid), 0) + (parts.length - 1) * 4;
  const total = Math.max(labelHeight, textHeight) + pad * 2;
  kit.y += 5;
  kit.ensure(total <= pageHeight - top - bottom ? total : pad * 2 + Math.max(labelHeight, parts[0]?.laid.lines[0]?.height ?? 0));
  anchor();
  // Paginación en seco: el alto del fondo en cada hoja, que se dibuja antes que el texto.
  const segments: [number, number][] = [];
  let start = kit.y, cursor = start + pad;
  parts.forEach((part, at) => {
    if (at) cursor += 4;
    for (const line of part.laid.lines) {
      if (cursor + line.height > pageHeight - bottom) { segments.push([start, cursor + pad]); start = top; cursor = top + pad; }
      cursor += line.height;
    }
  });
  segments.push([start, Math.max(cursor, start + pad + labelHeight) + pad]);
  let next = 0;
  const open = (value: string) => {
    const [from, to] = segments[next++] ?? [kit.y, kit.y];
    const page = kit.page();
    if (look.fill || look.border) roundedBox(page, left, from, kit.columnWidth, to - from, radius, { fill: look.fill, border: look.border, borderWidth: 1.4 });
    for (const path of look.icon) page.drawSvgPath(path, { x: left + padX, y: pageHeight - from - pad - 0.5, scale: 0.42, borderColor: color(look.accent), borderWidth: 2.2 });
    kit.y = from + pad;
    kit.drawLines(layLabel(value), left + padX + 14, labelWidth - 14);
    kit.y = from + pad;
  };
  open(label);
  parts.forEach((part, at) => {
    if (at) kit.y += 4;
    if (part.bullet) kit.page().drawCircle({ x: textX + 2.5, y: pageHeight - kit.y - part.laid.lines[0]!.height * 0.5, size: 1.6, color: color(look.accent) });
    kit.drawLines(part.laid, textX + (part.bullet ? 11 : 0), inner, { onPageBreak: () => open(`${label} · sigue`) });
  });
  kit.y = segments.at(-1)![1] + 5;
}

export function drawSideBlock(kit: SheetKit, block: Labelled, anchor: () => void) {
  const look = looks[block.type], source = block.type === 'source';
  const body: Style = { font: 'read', size: source ? 8.8 : 10, color: source ? look.accent : ink };
  const term: Style = { font: 'sansHeavy', size: body.size, color: look.accent }, italic: Style = { ...body, font: 'readItalic' };
  const lay = (value: string, base = body, slanted = italic, lead = '') => ({ laid: kit.layout([
    ...(lead ? kit.tokens(`${lead} `, term, term, term) : []), ...kit.tokens(value, base, term, slanted)], innerWidth(kit), { leading: 1.52 }) });
  const parts = block.type === 'check' ? [lay(block.question), lay(block.answer, italic, body, 'Respuesta:')] : [lay(block.text)];
  drawSide(kit, block.type === 'definition' ? `${foxMindBlockLabels.definition} · ${block.term}` : foxMindBlockLabels[block.type], look, parts, anchor);
}

/** «Tu ruta» de la maqueta: sin fondo, con el borde en el color de la materia. */
export function drawSideRoute(kit: SheetKit, objectives: readonly string[]) {
  const style: Style = { font: 'read', size: 10, color: ink }, strong: Style = { ...style, font: 'sansHeavy' };
  drawSide(kit, 'Tu ruta', { accent: kit.subject, icon: icons.route, border: '#ead9c4' },
    objectives.map(text => ({ bullet: true, laid: kit.layout(kit.tokens(text, style, strong, { ...style, font: 'readItalic' }), innerWidth(kit) - 11, { leading: 1.5 }) })), () => {});
}
