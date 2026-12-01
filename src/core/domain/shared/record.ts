/** A plain JSON-like object: not null, not an array (D14 of the 2026-11-26 audit; the one copy of this check). */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
