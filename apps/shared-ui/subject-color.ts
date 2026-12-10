import { learningCoverKey } from './parity-assets.ts';

/**
 * Color de la materia (DO-2, como D7). Sale de la portada del aula o de la carpeta de Mi estudio, con la misma
 * equivalencia que la cabecera del aula (AU-2): se deriva, no se guarda. Sin aula ni carpeta, la hoja usa pino.
 */
export const COVER_COLORS: Readonly<Record<string, string>> = {
  math: '#FF782D', creative: '#5A9FE0', literature: '#1D6B57',
  biology: '#7BC47F', society: '#D9A66B', science: '#2F7F8F', general: '#1B3A52',
};

const HEX = /^#[0-9a-f]{6}$/iu;
const channels = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map(value => value / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
export const contrastRatio = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};

/** El color de la portada; `undefined` sin portada conocida no pasa: cae en General, como la cabecera del aula. */
export function coverSubjectColor(coverKey?: string): string {
  return COVER_COLORS[learningCoverKey(coverKey)] ?? COVER_COLORS.general!;
}

/**
 * La hoja escribe en blanco sobre la franja y usa el color para términos sobre el papel: se oscurece, sin cambiar
 * el tono, hasta llegar a 4,5:1 contra el blanco. Un valor que no es #rrggbb devuelve `fallback`.
 */
export function sheetSubjectInk(hex: string | undefined, fallback: string): string {
  if (!hex || !HEX.test(hex)) return fallback;
  let [r, g, b] = channels(hex) as [number, number, number];
  const toHex = () => `#${[r, g, b].map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
  for (let step = 0; step < 40 && contrastRatio(toHex(), '#ffffff') < 4.5; step += 1) [r, g, b] = [r * 0.94, g * 0.94, b * 0.94];
  return toHex();
}
