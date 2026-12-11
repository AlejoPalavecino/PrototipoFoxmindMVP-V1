/** v3 dibuja la hoja FoxMind (DO-3). v1 y v2 se reproducen sólo para archivos ya reservados o publicados con ellas. */
export const FOXY_PDF_RENDERER_VERSION = 'foxy-pdf-v3';
export const REPLAYABLE_FOXY_PDF_VERSIONS = ['foxy-pdf-v1', 'foxy-pdf-v2', FOXY_PDF_RENDERER_VERSION] as const;
export const ACCEPTED_FOXY_PDF_VERSIONS = ['foxy-text-pdf-v1', ...REPLAYABLE_FOXY_PDF_VERSIONS] as const;
export type FoxyPdfRendererVersion = typeof REPLAYABLE_FOXY_PDF_VERSIONS[number];

export function canReplayFoxyPdf(version: string | null): version is FoxyPdfRendererVersion {
  return REPLAYABLE_FOXY_PDF_VERSIONS.some(value => value === version);
}

export function isFoxyPdfVersion(version: string): version is typeof ACCEPTED_FOXY_PDF_VERSIONS[number] {
  return ACCEPTED_FOXY_PDF_VERSIONS.some(value => value === version);
}
