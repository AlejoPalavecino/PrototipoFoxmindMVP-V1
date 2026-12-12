import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument } from 'pdf-lib';
import { createFoxMindPdf, type FoxMindPdfAssets } from '../../../../../../../src/core/render/foxmind-pdf.ts';
import { markdownToFoxMindDocument } from '../../../../../../../src/core/domain/documents/foxmind-document.ts';
import { resourceInlineRuns } from '../../../../../../../src/core/domain/documents/resource-markdown.ts';

/**
 * foxy-pdf-v3 (DO-3): el PDF que se publica en Biblioteca usa la misma hoja FoxMind que el navegador.
 * La hoja vive en `src/core/render` y recibe las tipografías y las imágenes como bytes: este módulo las lee del
 * único lugar donde están, `apps/web/public/foxmind` (las sirve la web y llevan sus licencias OFL al lado).
 */
const ASSET_DIRECTORY = join('apps', 'web', 'public', 'foxmind');
const FILES = {
  nunitoRegular: 'nunito-regular.woff', nunitoHeavy: 'nunito-extrabold.woff',
  literataRegular: 'literata-regular.woff', literataSemibold: 'literata-semibold.woff', literataItalic: 'literata-italic.woff',
  watermarkPng: 'foxmind-trazo-marca.png', logoPng: 'logo-pdf.png',
} as const satisfies Record<keyof FoxMindPdfAssets, string>;
const FIXED_DATE = new Date('2000-01-01T00:00:00.000Z');

let assets: FoxMindPdfAssets | undefined;

const LINE = /^((?:>[ \t]?)*[ \t]*(?:(?:#{1,6}|[-*+]|\d+[.)])[ \t]+)?)(.*)$/u;

/**
 * La hoja sólo entiende **término** y *cursiva*. El texto publicado puede traer el resto del Markdown del recurso (color del
 * editor, enlaces, código, notación matemática): se lee como lo lee el PDF v2 y queda texto llano, sin marcas literales.
 */
export function sheetMarkdown(markdown: string): string {
  return markdown.split(/\r\n|\r|\n/u).map(line => {
    const [, prefix = '', body = ''] = LINE.exec(line) ?? [];
    return prefix + resourceInlineRuns(body).map(run => run.style === 'bold' ? `**${run.text}**` : run.style === 'italic' ? `*${run.text}*` : run.text).join('');
  }).join('\n');
}

/** Sube desde este archivo hasta la raíz del repositorio: sirve igual desde el código fuente y desde `.build/api`. */
function assetDirectory(): string {
  let directory = dirname(fileURLToPath(import.meta.url));
  for (;;) {
    const candidate = join(directory, ASSET_DIRECTORY);
    if (existsSync(join(candidate, FILES.nunitoRegular))) return candidate;
    const parent = dirname(directory);
    if (parent === directory || directory === parse(directory).root) throw new Error('FoxMind PDF assets unavailable');
    directory = parent;
  }
}

export function loadFoxMindPdfAssets(): FoxMindPdfAssets {
  if (assets) return assets;
  const directory = assetDirectory();
  const read = (name: string) => new Uint8Array(readFileSync(join(directory, name)));
  assets = Object.fromEntries(Object.entries(FILES).map(([key, name]) => [key, read(name)])) as FoxMindPdfAssets;
  return assets;
}

/** La misma revisión da siempre los mismos bytes: sin fecha en la cabecera y con las fechas del archivo fijas. */
export async function renderFoxMindSheetPdf(input: { title: string; markdown: string }, maxPages: number, signal: AbortSignal): Promise<{
  bytes: Uint8Array; pageCount: number;
}> {
  const document = markdownToFoxMindDocument(input.title.replace(/\s*\n\s*/gu, ' '), sheetMarkdown(input.markdown));
  signal.throwIfAborted();
  const bytes = await createFoxMindPdf(document, { kindLabel: 'Material', trail: [] }, loadFoxMindPdfAssets(), undefined,
    { metadataDate: FIXED_DATE, strictGlyphs: true, tagged: true });
  signal.throwIfAborted();
  const pageCount = (await PDFDocument.load(bytes, { updateMetadata: false })).getPageCount();
  if (pageCount > maxPages) throw Object.assign(new Error('AI_INPUT_LIMIT'), { code: 'AI_INPUT_LIMIT' });
  return { bytes, pageCount };
}
