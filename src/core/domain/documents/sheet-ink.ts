/**
 * Tinta de la hoja FoxMind (DO-2, D7): el color de la materia que escribe el PDF. Vive en el dominio para que el
 * navegador y el servidor dibujen la misma hoja.
 */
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
