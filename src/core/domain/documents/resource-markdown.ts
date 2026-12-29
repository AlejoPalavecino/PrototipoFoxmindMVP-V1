export const documentInk = { orange: '#a34519', green: '#31634e', blue: '#285c85' } as const;
export type DocumentInk = keyof typeof documentInk;
export type InlineRun = { text: string; style: 'plain' | 'bold' | 'italic' | 'code'; color?: DocumentInk };
export type ResourceBlock =
  | { kind: 'paragraph' | 'divider' | 'blank'; text: string }
  | { kind: 'heading'; text: string; level: number }
  | { kind: 'list'; text: string; marker: string; indent: number };

const mathSymbols: Readonly<Record<string, string>> = {
  times: '×', cdot: '·', div: '÷', pm: '±', le: '≤', leq: '≤',
  ge: '≥', geq: '≥', ne: '≠', neq: '≠', to: '→', rightarrow: '→', approx: '≈', circ: '°', quad: ' ', pi: 'π', Delta: 'Δ', alpha: 'α', beta: 'β',
  implies: '→', Rightarrow: '→', Longrightarrow: '→', longrightarrow: '→', therefore: '→', iff: '↔', Leftrightarrow: '↔', leftrightarrow: '↔',
  leftarrow: '←', gets: '←', ast: '×', mp: '±', qquad: ' ', theta: 'θ', infty: '∞', in: '∈', cup: '∪', cap: '∩', sum: 'Σ',
  ldots: '…', cdots: '…', dots: '…', left: '', right: '', displaystyle: '', sin: 'sen', cos: 'cos', tan: 'tan', log: 'log', ln: 'ln',
};
const digits = { '^': '⁰¹²³⁴⁵⁶⁷⁸⁹', _: '₀₁₂₃₄₅₆₇₈₉' } as const;
/** x^2 and H_2O as a person writes them: x², H₂O. Anything that is not a plain number keeps its notation. */
const raised = (value: string) => value.replace(/([\^_])(?:\{(\d+)\}|(\d))/gu,
  (_, sign: '^' | '_', braces?: string, digit?: string) => [...(braces ?? digit)!].map(n => digits[sign][Number(n)]).join(''));

function formatMath(expression: string): string | undefined {
  const format = (value: string) => value
    .replace(/\\(?:text|math(?:rm|bf|bb|it|cal)|text(?:bf|it)|operatorname|boxed|vec|overline|hat|bar)\{([^{}]*)\}/gu, '$1')
    .replace(/\\sqrt\{([^{}]+)\}/gu, (_, body: string) => /^[\p{L}\p{N}]+$/u.test(body) ? `√${body}` : `√(${body})`)
    .replace(/\\([%$#&_{}])/gu, '$1').replace(/\\[,;:! ]/gu, ' ')
    .replace(/\\([a-z]+)(?![a-z])/giu, (command, word: string) => mathSymbols[word] ?? command);
  const value = format(raised(expression.trim()).replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/gu, (_, up: string, down: string) =>
    /^[\p{L}\p{N}]+$/u.test(up) && /^[\p{L}\p{N}]+$/u.test(down) ? `${up}/${down}` : `(${up}) / (${down})`));
  // An unknown command loses its bar and its braces: a word that reads is better than notation nobody asked to see.
  return value.replace(/[\\{}]/gu, '').replace(/ {2,}/gu, ' ').trim() || undefined;
}

function readableMath(text: string): string {
  return text.replace(/\\\(([^\r\n]+?)\\\)|(?<![\w$\\])\$(?!\s)([^$\r\n]+)(?<!\s)\$(?![$\p{L}\p{N}])/gu,
    (original, parentheses: string | undefined, dollars: string | undefined) => {
      const expression = parentheses ?? dollars ?? '';
      // A price such as "$300" is ordinary text. Treat paired dollars as
      // mathematics only when the body looks like notation.
      const notation = parentheses !== undefined || /^[\p{L}\p{N}.,]+$/u.test(expression)
        || /\\|[=+×÷^_<>]|\d\s*[-*/]\s*\d/u.test(expression)
        || (/[-*/(]/u.test(expression) && !/\p{L}{3}/u.test(expression));
      return notation ? formatMath(expression) ?? original : original;
    });
}

export function resourceInlineRuns(text: string): InlineRun[] {
  const inline: InlineRun[] = [];
  let start = 0;
  // The editor's color token is data. Consumers render the content as text.
  for (const match of text.matchAll(/<span data-foxmind-ink="(orange|green|blue)">([^<>\r\n]*)<\/span>/gu)) {
    inline.push(...plainInlineRuns(text.slice(start, match.index)));
    inline.push(...plainInlineRuns(match[2]!).map(run => ({ ...run, color: match[1] as DocumentInk })));
    start = match.index + match[0].length;
  }
  return inline.concat(plainInlineRuns(text.slice(start)));
}

/** Keeps the stored body intact and avoids displaying the document title twice. */
export function resourceBodyWithoutRepeatedTitle(title: string, markdown: string): string {
  const opening = /^(?:[ \t]*\r?\n)*#{1,6}[ \t]+([^\r\n]+)(?:\r?\n|$)/u.exec(markdown);
  if (!opening || !title.trim()) return markdown;
  const comparable = (text: string) => text.normalize('NFC').trim().replace(/\s+/gu, ' ');
  const heading = resourceInlineRuns(opening[1]!).map(run => run.text).join('');
  return comparable(title) === comparable(heading)
    ? markdown.slice(opening[0].length).replace(/^(?:[ \t]*\r?\n)*/u, '')
    : markdown;
}

const spacing = /\\(?:[vh]space\*?\s*\{[^{}\n]*\}|(?:newline|newpage|pagebreak|clearpage|bigskip|medskip|smallskip|noindent|hrulefill|hfill|vfill)(?![a-z]))/giu;
const looseTag = /<\/?(?:u|b|i|em|strong|sup|sub|p|div|center|small|font|mark)(?:\s[^<>]*)?>/giu;
/** A line that only orders a gap (`\vspace{2cm}`): room to write in, never words to read. */
export const isResourceSpacing = (line: string): boolean => /\\[a-z]/iu.test(line) && !line.replace(spacing, '').trim();

/** Escapes (`\*`), emphasis marks without a pair and a spaced `*` used as «por» never reach the reader. */
function readablePlain(text: string): string {
  return readableMath(text).replace(spacing, '').replace(/<br\s*\/?>/giu, ' ').replace(looseTag, '')
    .replace(/(?<=[\p{L}\p{N})] ?)(?:\\\*|\*)(?= ?[\p{L}\p{N}(])/gu, (mark, at: number, whole: string) =>
      /[\p{N})] ?$/u.test(whole.slice(0, at)) || (whole[at - 1] === ' ' && whole[at + mark.length] === ' ') ? '×' : mark)
    .replace(/(?<!\\)\*{2,3}/gu, '')
    .replace(/\\([*_`#~[\]>|])/gu, '$1');
}

function plainInlineRuns(text: string): InlineRun[] {
  // Bold may contain an italic aside (`**Label (*note*):**`); the run keeps one style, so the inner markers are dropped.
  const marks = /((?<!\\)\*\*\*(?!\s)[^*\n]+\*\*\*|(?<!\\)\*\*(?:[^*\n]|\*[^*\n]+\*)+\*\*|(?<![\\*])\*(?![\s*])(?:[^*\n]*[^\s*\\])?\*(?!\*)|(?<![\p{L}\p{N}_\\])__(?!\s)[^_\n]+__(?![\p{L}\p{N}_])|(?<![\p{L}\p{N}_\\])_(?![\s_])[^_\n]+_(?![\p{L}\p{N}_])|~~[^~\n]+~~|`[^`\n]+`|!?\[[^\]\n]*\]\([^\n]*?\))/gu;
  return text.split(marks).map((part): InlineRun => {
    const wrapped = (mark: string) => part.startsWith(mark) && part.endsWith(mark) && part.length > mark.length * 2;
    if (wrapped('***')) return { text: readablePlain(part.slice(3, -3)), style: 'bold' };
    if (wrapped('**')) return { text: readablePlain(part.slice(2, -2).replace(/\*([^*\n]+)\*/gu, '$1')), style: 'bold' };
    if (/^__[^_]/u.test(part) && wrapped('__')) return { text: readablePlain(part.slice(2, -2)), style: 'bold' };
    if (wrapped('~~')) return { text: readablePlain(part.slice(2, -2)), style: 'plain' };
    if (/^([*_])[^*_\s]/u.test(part) && wrapped(part[0]!)) return { text: readablePlain(part.slice(1, -1)), style: 'italic' };
    if (wrapped('`')) return { text: part.slice(1, -1), style: 'code' };
    const label = /^!?\[([^\]]*)\]\(.+\)$/u.exec(part);
    return { text: readablePlain(label?.[1] ?? part), style: 'plain' };
  }).filter(run => run.text.length > 0);
}

const fence = /^ {0,3}(?:`{3,}|~{3,})[\w-]*[ \t]*$/u;
const tableRule = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/u;
const quote = /^ {0,3}(?:> ?)+/u;

/** The cells of a `| a | b |` line, or null when the line is not a table row. */
export function resourceTableRow(line: string): string[] | null {
  const row = line.trim();
  if (!/^\|.*\|$/u.test(row) || row.length < 3) return null;
  return row.slice(1, -1).split(/(?<!\\)\|/u).map(cell => cell.trim());
}
export const isResourceTableRule = (line: string): boolean => line.includes('|') && tableRule.test(line);
export const isResourceFence = (line: string): boolean => fence.test(line);
export const withoutResourceQuote = (line: string): string => line.replace(quote, '');

export function resourceBlocks(markdown: string): ResourceBlock[] {
  const headings: number[] = [];
  return markdown.replace(/\r\n?/gu, '\n').split('\n').map((line): ResourceBlock => {
    // Quotes, tables and code fences have no block of their own in documents: their words stay, their marks do not.
    line = withoutResourceQuote(line);
    if (!line.trim() || isResourceFence(line) || isResourceTableRule(line) || isResourceSpacing(line)) return { kind: 'blank', text: '' };
    const cells = resourceTableRow(line);
    if (cells) return { kind: 'paragraph', text: cells.filter(Boolean).join(' · ') };
    if (/^ {0,3}-{3,}[ \t]*$/u.test(line)) return { kind: 'divider', text: '' };
    const heading = /^(#{1,6})\s+(.+)$/u.exec(line);
    if (heading) {
      const sourceLevel = heading[1]!.length;
      while (headings.length && headings.at(-1)! >= sourceLevel) headings.pop();
      headings.push(sourceLevel);
      return { kind: 'heading', level: headings.length, text: heading[2]! };
    }
    const item = /^(\s*)([-*+]|\d+[.)])\s+(.+)$/u.exec(line);
    if (item) return { kind: 'list', indent: item[1]!.replaceAll('\t', '    ').length, marker: item[2]!, text: item[3]! };
    return { kind: 'paragraph', text: line };
  });
}

export function resourcePlainText(markdown: string): string {
  return resourceBlocks(markdown).map(block => {
    if (block.kind === 'divider') return '---';
    const text = resourceInlineRuns(block.text).map(run => run.text).join('');
    return block.kind === 'list' ? `${' '.repeat(block.indent)}${block.marker} ${text}` : text;
  }).join('\n');
}

/** «Membrana (d2), página 1» names the source; the code between brackets is only for the model. */
export const readableSource = (source: string): string => source.replace(/\s*\([a-z]\d{1,3}\)/giu, '');

/** One line for a field or label that shows plain text. */
export function readableLine(text: string): string {
  return resourceInlineRuns(text).map(run => run.text).join('');
}

/** What a person reads when the text cannot carry format: a form field, the clipboard, the instructions of an activity. */
export function readableText(markdown: string): string {
  return resourceBlocks(markdown).map(block => {
    if (block.kind === 'divider') return '';
    const text = readableLine(block.text);
    if (block.kind !== 'list') return text;
    return `${' '.repeat(block.indent)}${/^\d/u.test(block.marker) ? block.marker : '•'} ${text}`;
  }).join('\n').replace(/\n{3,}/gu, '\n\n').trim();
}

/** An answer still being written ends mid-mark (`**Obj`, `##`, `| a`): closes or hides what is open in its last line. */
export function unfinishedMarkdown(markdown: string): string {
  const cut = markdown.lastIndexOf('\n') + 1;
  let last = markdown.slice(cut);
  if (/^\s*(?:#{1,6}|[-*+]|\d+[.)]|>|`{1,3}[\w-]*|-{2,}|\|[\s:|-]*)\s*$/u.test(last)) return markdown.slice(0, cut);
  if (/^\s*\|/u.test(last) && !/\|\s*$/u.test(last)) last += ' |';
  last = last.replace(/!?\[[^\]]*$|!?\[([^\]]*)\]\([^)]*$/u, '$1').replace(/\\[([]?$/u, '');
  if ((last.match(/`/gu)?.length ?? 0) % 2) last = /`$/u.test(last) ? last.slice(0, -1) : last + '`';
  const body = last.replace(/^\s*[*+-]\s+/u, ''), strong = body.match(/\*\*/gu)?.length ?? 0;
  if (strong % 2) return markdown.slice(0, cut) + (/\*\*\s*$/u.test(last) ? last.replace(/\*\*\s*$/u, '') : last.replace(/\*?\s*$/u, '') + '**');
  if ((body.replaceAll('**', '').match(/\*/gu)?.length ?? 0) % 2) last = /\*\s*$/u.test(last) ? last.replace(/\*\s*$/u, '') : last.trimEnd() + '*';
  return markdown.slice(0, cut) + last;
}
