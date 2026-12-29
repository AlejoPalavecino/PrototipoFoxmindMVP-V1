/**
 * Modelo de cada tarea de texto cuando Claude está habilitado y no hay `AI_TEXT_PROFILES_JSON`.
 * Sale de la medición del 2026-12-28 (docs/work-log/2026-12-28-root-comparacion-modelos-ia.md): calidad primero,
 * velocidad después y costo sólo donde la calidad es pareja. Cambiar un modelo exige volver a medir y revisar sus tarifas.
 */
import type { AiProfileName } from '../../../../../src/core/contracts/ai-execution.ts';

type Recommended = { provider: 'gemini' | 'anthropic'; model: string; inputUsdPerMillion: number; outputUsdPerMillion: number; inputCeiling?: number };
const sonnet: Recommended = { provider: 'anthropic', model: 'claude-sonnet-5-6', inputUsdPerMillion: 2, outputUsdPerMillion: 10 };
/** Haiku 5.5 cobra cinco veces más cuando la entrada pasa los 100.000 tokens y FoxMind guarda una sola tarifa. */
const haiku: Recommended = { provider: 'anthropic', model: 'claude-haiku-5-5', inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.5, inputCeiling: 100_000 };

export const recommendedTextProfiles: Record<AiProfileName, Recommended> = {
  foxy: sonnet, activities: sonnet, grading: sonnet, study: sonnet,
  study_chat: haiku, curriculum: haiku, analysis: haiku,
};
export const recommendedProfileVersion = '2026-12-28';

/** La tabla con la misma forma que `AI_TEXT_PROFILES_JSON`, para que pase por la misma validación. */
export function recommendedProfilePatches(maxInputTokens: number): Record<string, Record<string, unknown>> {
  return Object.fromEntries(Object.entries(recommendedTextProfiles).map(([name, { inputCeiling, ...profile }]) =>
    [name, { ...profile, profileVersion: recommendedProfileVersion,
      ...(inputCeiling ? { maxInputTokens: Math.min(maxInputTokens, inputCeiling) } : {}) }]));
}
