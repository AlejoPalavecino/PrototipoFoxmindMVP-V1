import type { CitedSourceRef, SourceRef, StudyDocument } from '../../../../../../../src/core/domain/study/engine.ts';

/**
 * Parte 11k: la página o sección (`locator`) y el pasaje exacto (`quote`) de cada fuente en que se apoyó
 * una respuesta de Mi estudio, para «Se apoyó en». Son opcionales: un dato que no pasa la validación se
 * descarta sin rechazar la respuesta, como el extracto de Foxy (9e).
 */
export const studyLocatorMax = 80, studyQuoteMax = 300;
/** Las respuestas que se leen en el chat y llevan «Se apoyó en». */
export const studyCitedActions: readonly string[] = ['CHAT', 'EXPLANATION', 'NOTE', 'OUTLINE'];

/** Instrucción que se suma al pedido: dónde está y qué dice el pasaje usado de cada fuente. */
export const studyCitationGuidance = ' En cada elemento de sourceRefs del nivel superior incluí locator, la página o sección del material donde está lo que usaste'
  + ` (por ejemplo «pág. 3» o «Unidad 2»), de hasta ${studyLocatorMax} caracteres, y quote, el pasaje exacto del material en que te apoyaste, copiado tal cual,`
  + ` de hasta ${studyQuoteMax} caracteres. Si no podés indicar alguno, dejalo vacío; nunca lo inventes. Citá cada material una sola vez, con su pasaje más importante.`;

const normal = (value: string) => value.normalize('NFC').toLocaleLowerCase('es').replace(/\s+/gu, ' ').trim();
const control = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;

function clean(value: unknown, max: number) {
  if (typeof value !== 'string') return undefined;
  const result = value.replace(/\s+/gu, ' ').trim();
  return result && [...result].length <= max && !control.test(value) ? result : undefined;
}

type Material = { id: string; version: string; text: string };
const key = (ref: SourceRef) => `${ref.id}\u0000${ref.version}`;

/**
 * Suma `locator` y `quote` a las referencias ya validadas. El pasaje de un material de texto se conserva sólo si
 * aparece en lo que Foxy leyó, sin distinguir mayúsculas ni espacios; el de un PDF no se puede comprobar acá y
 * se guarda como llegó, igual que en Foxy.
 */
export function citedReferences(raw: unknown, refs: SourceRef[], sources: readonly Material[],
  documents: readonly { sourceRef: SourceRef; document: StudyDocument }[]): CitedSourceRef[] {
  const items = Array.isArray(raw) ? raw : [];
  const pdf = new Set(documents.filter(entry => entry.document.kind === 'pdf').map(entry => key(entry.sourceRef)));
  const read = new Map<string, string>();
  for (const source of sources) read.set(key(source), source.text);
  for (const entry of documents) if (entry.document.kind === 'text') read.set(key(entry.sourceRef), `${read.get(key(entry.sourceRef)) ?? ''}\n${entry.document.text}`);
  return refs.map(ref => {
    // Un material puede venir citado más de una vez: se conserva la primera cita con pasaje comprobado, con su propia página.
    const cited = items.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && item.id === ref.id && item.version === ref.version)
      .map(item => {
        const locator = clean(item.locator, studyLocatorMax), candidate = clean(item.quote, studyQuoteMax);
        const quote = candidate && (pdf.has(key(ref)) || normal(read.get(key(ref)) ?? '').includes(normal(candidate))) ? candidate : undefined;
        return { ...(locator ? { locator } : {}), ...(quote ? { quote } : {}) };
      });
    return { id: ref.id, version: ref.version, ...(cited.find(item => item.quote) ?? cited.find(item => item.locator)) };
  });
}
