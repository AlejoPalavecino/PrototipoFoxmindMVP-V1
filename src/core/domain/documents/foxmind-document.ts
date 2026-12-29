/**
 * Formato FoxMind (F0): la IA devuelve bloques tipados y FoxMind decide la forma.
 *
 * El documento estructurado es la fuente para el lector, el PDF y el Word. Para
 * guardarlo y editarlo con los editores existentes se serializa a un Markdown
 * canónico (`foxMindDocumentToMarkdown`) que se lee bien aun en un visor que no
 * conoce el formato, y se recupera con `markdownToFoxMindDocument`. Ver
 * docs/product/foxy-estudio-herramientas-propuesta.md, sección 6.
 */

export const foxMindBlockTypes = ['paragraph', 'key', 'definition', 'example', 'warning', 'connection', 'check', 'source', 'list'] as const;
export type FoxMindBlockType = typeof foxMindBlockTypes[number];

export type FoxMindBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'key'; text: string }
  | { type: 'definition'; term: string; text: string }
  | { type: 'example'; text: string }
  | { type: 'warning'; text: string }
  | { type: 'connection'; text: string }
  | { type: 'check'; question: string; answer: string }
  | { type: 'source'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] };

export type FoxMindNote = { term: string; text: string };
export type FoxMindSection = { heading: string; blocks: FoxMindBlock[]; notes: FoxMindNote[] };
export type FoxMindCheck = { question: string; answer: string };

export const foxMindDocumentFormats = ['apunte', 'resumen', 'guia-teorica', 'ficha', 'glosario', 'guia-lectura'] as const;
export type FoxMindDocumentFormat = typeof foxMindDocumentFormats[number];

export type FoxMindDocument = {
  title: string;
  /** Bajada: una o dos oraciones en la fuente de lectura. */
  dek: string;
  /** «Al terminar vas a poder…»: de tres a cinco líneas. */
  objectives: string[];
  sections: FoxMindSection[];
  checks: FoxMindCheck[];
  sources: string[];
};

/** Datos de la cabecera que no escribe la IA: los pone FoxMind desde el contexto. */
export type FoxMindDocumentMeta = {
  /** Etiqueta del tipo, por ejemplo «Guía teórica». */
  kindLabel: string;
  /** Número opcional del documento («material 03»). */
  serial?: string;
  /** Ruta en el plan: materia, unidad, tema. */
  trail: string[];
  preparedFor?: string;
  date?: string;
  level?: string;
  /** Color de la materia en #rrggbb. */
  subjectColor?: string;
};

export const foxMindBlockLabels: Readonly<Record<Exclude<FoxMindBlockType, 'paragraph' | 'list'>, string>> = {
  key: 'Idea clave', definition: 'Definición', example: 'Ejemplo', warning: 'Ojo con esto',
  connection: 'Conexión', check: 'Para comprobar', source: 'Fuente',
};

export const foxMindFormatLabels: Readonly<Record<FoxMindDocumentFormat, string>> = {
  apunte: 'Apunte', resumen: 'Resumen', 'guia-teorica': 'Guía teórica', ficha: 'Ficha de repaso',
  glosario: 'Glosario', 'guia-lectura': 'Guía de lectura',
};

export const foxMindLimits = {
  title: 160, dek: 400, objective: 200, objectivesMin: 1, objectivesMax: 5, heading: 140,
  sections: 12, blocksPerSection: 30, text: 2400, term: 80, listItems: 12, item: 600,
  notes: 4, noteText: 300, checks: 6, question: 500, answer: 900, sources: 12, source: 400,
  characters: 60_000,
} as const;

/** Lectura en español escolar: unas 180 palabras por minuto. */
export function foxMindReadingMinutes(document: FoxMindDocument): number {
  const words = foxMindPlainText(document).split(/\s+/u).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

/** Quita los marcadores de énfasis admitidos (`**término**`, `*cursiva*`). */
export function foxMindInlineText(text: string): string {
  return text.replace(/\*\*([^*\n]+)\*\*/gu, '$1').replace(/\*([^*\n]+)\*/gu, '$1');
}

export type FoxMindInlineRun = { text: string; style: 'plain' | 'term' | 'italic' };
/** Texto con énfasis acotado: `**término**` marca el término que se define y `*…*` una cursiva. */
export function foxMindInlineRuns(text: string): FoxMindInlineRun[] {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/gu).filter(Boolean).map((part): FoxMindInlineRun => {
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) return { text: part.slice(2, -2), style: 'term' };
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return { text: part.slice(1, -1), style: 'italic' };
    return { text: part, style: 'plain' };
  });
}

export function foxMindPlainText(document: FoxMindDocument): string {
  const lines = [document.title, document.dek, ...document.objectives];
  for (const section of document.sections) {
    lines.push(section.heading);
    for (const block of section.blocks) {
      if (block.type === 'list') lines.push(...block.items);
      else if (block.type === 'definition') lines.push(`${block.term}: ${block.text}`);
      else if (block.type === 'check') lines.push(block.question, block.answer);
      else lines.push(block.text);
    }
    for (const note of section.notes) lines.push(`${note.term}: ${note.text}`);
  }
  for (const check of document.checks) lines.push(check.question, check.answer);
  lines.push(...document.sources);
  return lines.map(foxMindInlineText).join('\n');
}

// ---------------------------------------------------------------------------
// Validación de la estructura que devuelve la IA

export type FoxMindParseResult = { ok: true; document: FoxMindDocument } | { ok: false; errors: string[] };

const controlCharacters = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseFoxMindDocument(value: unknown): FoxMindParseResult {
  const errors: string[] = [];
  const text = (input: unknown, path: string, max: number, { multiline = false, optional = false } = {}): string => {
    if (optional && (input === undefined || input === null || input === '')) return '';
    if (typeof input !== 'string') { errors.push(`${path}: debe ser texto`); return ''; }
    const value = input.normalize('NFC').replace(/\r\n?/gu, '\n').trim();
    if (!value) errors.push(`${path}: está vacío`);
    if ([...value].length > max) errors.push(`${path}: supera ${max} caracteres`);
    if (controlCharacters.test(value)) errors.push(`${path}: tiene caracteres de control`);
    if (!multiline && value.includes('\n')) errors.push(`${path}: debe ocupar una sola línea`);
    if (/^\s*(#{1,6}\s|>|[-*+]\s|\d+[.)]\s)/mu.test(value)) errors.push(`${path}: no admite sintaxis de Markdown de bloque`);
    return value.replace(/\n{3,}/gu, '\n\n');
  };
  const list = (input: unknown, path: string, min: number, max: number): unknown[] => {
    if (!Array.isArray(input)) { errors.push(`${path}: debe ser una lista`); return []; }
    if (input.length < min) errors.push(`${path}: necesita al menos ${min}`);
    if (input.length > max) errors.push(`${path}: admite hasta ${max}`);
    return input.slice(0, max);
  };
  if (!isRecord(value)) return { ok: false, errors: ['documento: debe ser un objeto'] };
  const L = foxMindLimits;
  const document: FoxMindDocument = {
    title: text(value.title, 'title', L.title),
    dek: text(value.dek, 'dek', L.dek),
    objectives: list(value.objectives, 'objectives', L.objectivesMin, L.objectivesMax).map((item, index) => text(item, `objectives[${index}]`, L.objective)),
    sections: list(value.sections, 'sections', 1, L.sections).map((input, index) => {
      const path = `sections[${index}]`;
      if (!isRecord(input)) { errors.push(`${path}: debe ser un objeto`); return { heading: '', blocks: [], notes: [] }; }
      return {
        heading: text(input.heading, `${path}.heading`, L.heading),
        blocks: list(input.blocks, `${path}.blocks`, 1, L.blocksPerSection).map((block, at) => parseBlock(block, `${path}.blocks[${at}]`)),
        notes: input.notes === undefined ? [] : list(input.notes, `${path}.notes`, 0, L.notes).map((note, at) => {
          const notePath = `${path}.notes[${at}]`;
          if (!isRecord(note)) { errors.push(`${notePath}: debe ser un objeto`); return { term: '', text: '' }; }
          return { term: text(note.term, `${notePath}.term`, L.term), text: text(note.text, `${notePath}.text`, L.noteText) };
        }),
      };
    }),
    checks: list(value.checks ?? [], 'checks', 0, L.checks).map((input, index) => {
      if (!isRecord(input)) { errors.push(`checks[${index}]: debe ser un objeto`); return { question: '', answer: '' }; }
      return { question: text(input.question, `checks[${index}].question`, L.question), answer: text(input.answer, `checks[${index}].answer`, L.answer, { multiline: true }) };
    }),
    sources: list(value.sources ?? [], 'sources', 0, L.sources).map((item, index) => text(item, `sources[${index}]`, L.source)),
  };
  function parseBlock(input: unknown, path: string): FoxMindBlock {
    if (!isRecord(input) || typeof input.type !== 'string' || !(foxMindBlockTypes as readonly string[]).includes(input.type)) {
      errors.push(`${path}: tipo de bloque desconocido`);
      return { type: 'paragraph', text: '' };
    }
    switch (input.type as FoxMindBlockType) {
      case 'definition': return { type: 'definition', term: text(input.term, `${path}.term`, L.term), text: text(input.text, `${path}.text`, L.text, { multiline: true }) };
      case 'check': return { type: 'check', question: text(input.question, `${path}.question`, L.question), answer: text(input.answer, `${path}.answer`, L.answer, { multiline: true }) };
      case 'list': {
        if (typeof input.ordered !== 'boolean') errors.push(`${path}.ordered: debe ser verdadero o falso`);
        return { type: 'list', ordered: input.ordered === true, items: list(input.items, `${path}.items`, 2, L.listItems).map((item, at) => text(item, `${path}.items[${at}]`, L.item)) };
      }
      default: return { type: input.type as 'paragraph', text: text(input.text, `${path}.text`, L.text, { multiline: true }) };
    }
  }
  if (!errors.length && [...foxMindPlainText(document)].length > L.characters) errors.push(`documento: supera ${L.characters} caracteres`);
  return errors.length ? { ok: false, errors } : { ok: true, document };
}

// ---------------------------------------------------------------------------
// JSON Schema para pedir la estructura al proveedor (salida estructurada)

// Los topes van como indicación: Gemini rechaza este esquema con maxItems y maxLength anidados («too many states for
// serving», comprobado el 2026-12-28). parseFoxMindDocument los hace cumplir con todos los proveedores.
const s = (max: number) => ({ type: 'string', description: `Hasta ${max} caracteres` });
const many = <T>(max: number, items: T, minItems = 0) =>
  ({ type: 'array', description: `Hasta ${max} elementos`, ...(minItems ? { minItems } : {}), items });
const obj = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false });
const textBlock = (type: string) => obj({ type: { type: 'string', enum: [type] }, text: s(foxMindLimits.text) });

export const foxMindDocumentSchemaV1 = obj({
  title: s(foxMindLimits.title),
  dek: s(foxMindLimits.dek),
  objectives: many(foxMindLimits.objectivesMax, s(foxMindLimits.objective), 1),
  sections: many(foxMindLimits.sections, obj({
    heading: s(foxMindLimits.heading),
    blocks: many(foxMindLimits.blocksPerSection, { anyOf: [
      ...(['paragraph', 'key', 'example', 'warning', 'connection', 'source'] as const).map(textBlock),
      obj({ type: { type: 'string', enum: ['definition'] }, term: s(foxMindLimits.term), text: s(foxMindLimits.text) }),
      obj({ type: { type: 'string', enum: ['check'] }, question: s(foxMindLimits.question), answer: s(foxMindLimits.answer) }),
      obj({ type: { type: 'string', enum: ['list'] }, ordered: { type: 'boolean' }, items: many(foxMindLimits.listItems, s(foxMindLimits.item), 2) }),
    ] }, 1),
    notes: many(foxMindLimits.notes, obj({ term: s(foxMindLimits.term), text: s(foxMindLimits.noteText) })),
  }), 1),
  checks: many(foxMindLimits.checks, obj({ question: s(foxMindLimits.question), answer: s(foxMindLimits.answer) })),
  sources: many(foxMindLimits.sources, s(foxMindLimits.source)),
});

/** Instrucciones de forma para el proveedor. El contenido y las fuentes los pide cada herramienta. */
export const foxMindDocumentInstructions = [
  'Devolvé el documento como JSON con el esquema indicado. No escribas Markdown: FoxMind compone el formato.',
  'title: un título que afirma algo («Por qué la célula necesita membrana»), no un rótulo.',
  'dek: una o dos oraciones que cuentan de qué trata y por qué importa.',
  'objectives: de tres a cinco logros concretos que completan la frase «Al terminar vas a poder…», sin repetir esa frase.',
  'sections: cada heading afirma algo; nunca «Introducción», «Desarrollo» ni «Conclusión».',
  'Bloques: paragraph para el texto corrido; key para la idea clave de la sección; definition con term y text; example para un ejemplo situado en el curso (si es hipotético, decilo); warning para un error frecuente; connection para el vínculo con otro tema; check para una pregunta con su respuesta; source para citar el material exacto; list sólo para pasos o enumeraciones reales.',
  'Preferí párrafos a listas. Usá **término** sólo para el término que se define, como máximo uno por párrafo. *Cursiva* para palabras en otro idioma o títulos de obras.',
  'notes: hasta cuatro notas al margen con un término breve del glosario de esa sección.',
  'checks: de dos a cuatro preguntas para comprobar con su respuesta; sources: las fuentes usadas con la cita del material exacto.',
  'Sin saludos, sin «¡Claro!», sin anunciar lo que vas a hacer ni resumir lo que acabás de decir, sin «En conclusión», sin emojis, sin tríadas de adjetivos ni rayas encadenadas.',
  'Como mucho un término en negrita por párrafo. Los títulos dicen la idea, nunca rótulos como «Introducción», «Desarrollo» o «Conclusión». No hables de vos como IA o modelo.',
  'Si las fuentes no alcanzan para un punto, decilo en un bloque warning en lugar de inventar.',
].join('\n');

// ---------------------------------------------------------------------------
// Markdown canónico para guardar y editar

const blockPrefixes: ReadonlyArray<[Exclude<FoxMindBlockType, 'paragraph' | 'list' | 'definition' | 'check'>, string]> = [
  ['key', 'Idea clave'], ['example', 'Ejemplo'], ['warning', 'Ojo con esto'], ['connection', 'Conexión'], ['source', 'Fuente'],
];
const routeHeading = 'Tu ruta';
const checksHeading = 'Para comprobar';
const sourcesHeading = 'Fuentes';
const answerLabel = 'Respuesta:';
const noteLabel = 'Nota al margen';

function quote(text: string): string {
  return text.split('\n').map(line => line ? `> ${line}` : '>').join('\n');
}

export function foxMindDocumentToMarkdown(document: FoxMindDocument): string {
  const out: string[] = [];
  if (document.dek) out.push(`*${document.dek.replace(/\*/gu, '')}*`);
  if (document.objectives.length) {
    out.push(`## ${routeHeading}`, 'Al terminar vas a poder:', document.objectives.map((item, index) => `${index + 1}. ${item}`).join('\n'));
  }
  for (const section of document.sections) {
    out.push(`## ${section.heading}`);
    for (const note of section.notes) out.push(quote(`**${noteLabel} · ${note.term}.** ${note.text}`));
    for (const block of section.blocks) {
      switch (block.type) {
        case 'paragraph': out.push(block.text); break;
        case 'list': out.push(block.items.map((item, index) => `${block.ordered ? `${index + 1}.` : '-'} ${item}`).join('\n')); break;
        case 'definition': out.push(quote(`**Definición · ${block.term}.** ${block.text}`)); break;
        case 'check': out.push(quote(`**Para comprobar.** ${block.question}\n\n*${answerLabel}* ${block.answer}`)); break;
        default: out.push(quote(`**${foxMindBlockLabels[block.type]}.** ${block.text}`));
      }
    }
  }
  if (document.checks.length) {
    out.push(`## ${checksHeading}`, document.checks.map((check, index) => `${index + 1}. ${check.question}\n   *${answerLabel}* ${check.answer.replace(/\n+/gu, ' ')}`).join('\n'));
  }
  if (document.sources.length) out.push(`## ${sourcesHeading}`, document.sources.map((source, index) => `${index + 1}. ${source}`).join('\n'));
  return out.join('\n\n') + '\n';
}

/**
 * Lee un Markdown guardado. Reconoce el formato canónico y degrada cualquier otro
 * Markdown (apuntes anteriores) a secciones con párrafos y listas, para que el
 * lector, el PDF y el Word usen la misma plantilla con apuntes viejos y nuevos.
 */
export function markdownToFoxMindDocument(title: string, markdown: string): FoxMindDocument {
  const document: FoxMindDocument = { title: title.trim() || 'Documento', dek: '', objectives: [], sections: [], checks: [], sources: [] };
  const lines = markdown.replace(/\r\n?/gu, '\n').split('\n');
  type Mode = 'body' | 'route' | 'checks' | 'sources';
  let mode: Mode = 'body';
  let section: FoxMindSection | undefined;
  let paragraph: string[] = [];
  let listItems: string[] = [];
  let listOrdered = false;
  let quoteLines: string[] = [];
  const ensureSection = () => {
    if (!section) { section = { heading: '', blocks: [], notes: [] }; document.sections.push(section); }
    return section;
  };
  const flushParagraph = () => {
    const text = paragraph.join(' ').trim();
    paragraph = [];
    if (!text) return;
    if (mode === 'route') { if (!/^Al terminar vas a poder:?$/iu.test(text)) document.objectives.push(text); return; }
    if (mode === 'checks' || mode === 'sources') { ensureSection().blocks.push({ type: 'paragraph', text }); return; }
    if (!section && !document.dek && !document.sections.length && /^\*[^*].*[^*]\*$|^_[^_].*[^_]_$/u.test(text)) { document.dek = text.slice(1, -1).trim(); return; }
    if (!section && document.title && sameText(text.replace(/^\*\*|\*\*$/gu, ''), document.title)) return;
    ensureSection().blocks.push({ type: 'paragraph', text });
  };
  const flushList = () => {
    if (!listItems.length) return;
    const items = listItems;
    listItems = [];
    if (mode === 'route') { document.objectives.push(...items); return; }
    if (mode === 'sources') { document.sources.push(...items); return; }
    if (mode === 'checks') {
      for (const item of items) {
        const [question, answer = ''] = item.split(new RegExp(`\\s*\\*${escapeRegExp(answerLabel)}\\*\\s*`, 'u'));
        document.checks.push({ question: question!.trim(), answer: answer.trim() });
      }
      return;
    }
    const target = ensureSection();
    if (items.length === 1) target.blocks.push({ type: 'paragraph', text: items[0]! });
    else target.blocks.push({ type: 'list', ordered: listOrdered, items });
  };
  const flushQuote = () => {
    if (!quoteLines.length) return;
    const text = quoteLines.join('\n').replace(/\n{3,}/gu, '\n\n').trim();
    quoteLines = [];
    if (!text) return;
    const labelled = /^\*\*([^*\n]+?)\.\*\*\s*([\s\S]*)$/u.exec(text);
    const target = ensureSection();
    if (labelled) {
      const [label, rest] = [labelled[1]!.trim(), labelled[2]!.trim()];
      const definition = /^Definición\s*·\s*(.+)$/u.exec(label);
      const note = new RegExp(`^${noteLabel}\\s*·\\s*(.+)$`, 'u').exec(label);
      if (definition) { target.blocks.push({ type: 'definition', term: definition[1]!.trim(), text: rest }); return; }
      if (note) { target.notes.push({ term: note[1]!.trim(), text: rest }); return; }
      if (label === 'Para comprobar') {
        const [question, answer = ''] = rest.split(new RegExp(`\\s*\\*${escapeRegExp(answerLabel)}\\*\\s*`, 'u'));
        target.blocks.push({ type: 'check', question: question!.trim(), answer: answer.trim() });
        return;
      }
      const known = blockPrefixes.find(([, name]) => name === label);
      if (known) { target.blocks.push({ type: known[0], text: rest } as FoxMindBlock); return; }
    }
    target.blocks.push({ type: 'key', text: text.replace(/\n+/gu, ' ') });
  };
  const flushAll = () => { flushParagraph(); flushList(); flushQuote(); };
  for (const raw of lines) {
    const line = raw.replace(/\s+$/u, '');
    const heading = /^#{1,6}\s+(.+)$/u.exec(line);
    if (heading) {
      flushAll();
      const name = foxMindInlineText(heading[1]!.trim());
      if (sameText(name, routeHeading)) { mode = 'route'; continue; }
      if (sameText(name, checksHeading) && /^#{1,2}\s/u.test(line)) { mode = 'checks'; continue; }
      if (sameText(name, sourcesHeading) || /^Fuentes (de|usadas)/iu.test(name)) { mode = 'sources'; continue; }
      if (!document.sections.length && !section && sameText(name, document.title)) continue;
      mode = 'body';
      section = { heading: name, blocks: [], notes: [] };
      document.sections.push(section);
      continue;
    }
    if (/^>/u.test(line)) {
      flushParagraph(); flushList();
      quoteLines.push(line.replace(/^>\s?/u, ''));
      continue;
    }
    if (quoteLines.length) flushQuote();
    const item = /^\s*([-*+]|\d+[.)])\s+(.+)$/u.exec(line);
    if (item) {
      flushParagraph();
      const ordered = /^\d/u.test(item[1]!);
      if (listItems.length && ordered !== listOrdered) flushList();
      listOrdered = ordered;
      listItems.push(item[2]!.trim());
      continue;
    }
    if (listItems.length && /^\s{2,}\S/u.test(line)) { listItems[listItems.length - 1] += ` ${line.trim()}`; continue; }
    if (!line.trim() || /^ {0,3}-{3,}$/u.test(line)) { flushParagraph(); flushList(); continue; }
    flushList();
    paragraph.push(line.trim());
  }
  flushAll();
  document.sections = document.sections.filter(entry => entry.blocks.length || entry.notes.length);
  return document;
}

function sameText(left: string, right: string): boolean {
  const normal = (value: string) => value.normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('es');
  return normal(left) === normal(right);
}
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

/** Indica si el Markdown ya usa el formato canónico (bloques con etiqueta o ruta). */
export function isFoxMindMarkdown(markdown: string): boolean {
  return new RegExp(`^## ${routeHeading}$|^> \\*\\*(?:${['Idea clave', 'Definición', 'Ejemplo', 'Ojo con esto', 'Conexión', 'Para comprobar', 'Fuente', noteLabel].join('|')})`, 'mu').test(markdown);
}
