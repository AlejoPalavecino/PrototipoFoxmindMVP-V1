import { learningCoverKey } from './parity-assets.ts';

/**
 * Color de la materia (DO-2, como D7). Sale de la portada del aula o de la carpeta de Mi estudio, con la misma
 * equivalencia que la cabecera del aula (AU-2): se deriva, no se guarda. Sin aula ni carpeta, la hoja usa pino.
 */
export const COVER_COLORS: Readonly<Record<string, string>> = {
  math: '#FF782D', creative: '#5A9FE0', literature: '#1D6B57',
  biology: '#7BC47F', society: '#D9A66B', science: '#2F7F8F', general: '#1B3A52',
};

export { contrastRatio, sheetSubjectInk } from '../../src/core/domain/documents/sheet-ink.ts';

/** El color de la portada; `undefined` sin portada conocida no pasa: cae en General, como la cabecera del aula. */
export function coverSubjectColor(coverKey?: string): string {
  return COVER_COLORS[learningCoverKey(coverKey)] ?? COVER_COLORS.general!;
}
