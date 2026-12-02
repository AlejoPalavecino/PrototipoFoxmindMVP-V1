// S0 (D6): simulación de consumo de la cuota mensual del estudiante por perfil de uso.
// Puro y sin red: los costos salen de tokens estimados por operación y de tarifas por millón,
// o de costos medios observados (microdólares) cuando se los provee.

export const studentMonthlyLimitMicrousd = 3_000_000;

/**
 * Supuestos por operación (tokens de entrada y de salida, salida incluye razonamiento).
 * Son estimaciones de orden de magnitud a calibrar con `consumo-cuota-por-capacidad.sql`.
 */
export const defaultOperations = {
  study_chat: { label: 'Pregunta en el chat', inputTokens: 6_000, outputTokens: 700 },
  study_note: { label: 'Apunte o explicación', inputTokens: 12_000, outputTokens: 3_000 },
  study_outline: { label: 'Esquema', inputTokens: 10_000, outputTokens: 2_500 },
  study_quiz: { label: 'Práctica de 10 preguntas', inputTokens: 10_000, outputTokens: 3_500 },
  study_exercise: { label: 'Ejercicios', inputTokens: 10_000, outputTokens: 3_000 },
  study_mock_exam: { label: 'Simulacro de 15 preguntas', inputTokens: 12_000, outputTokens: 5_000 },
  study_feedback: { label: 'Corrección de una respuesta de desarrollo', inputTokens: 4_000, outputTokens: 800 },
  study_review_plan: { label: 'Plan de repaso', inputTokens: 2_000, outputTokens: 700 },
  study_plan: { label: 'Analizar un programa', inputTokens: 15_000, outputTokens: 1_200 },
  study_image: { label: 'Imagen', inputTokens: 500, outputTokens: 0, imageOutputTokens: 1_290 },
};

/** Cantidades mensuales por perfil. «Buen uso» es la referencia de D6. */
export const defaultProfiles = {
  liviano: { label: 'Uso liviano', counts: { study_chat: 20, study_note: 2, study_quiz: 2, study_outline: 1, study_review_plan: 1 } },
  bueno: { label: 'Buen uso (3 sesiones por semana)', counts: {
    study_chat: 48, study_note: 6, study_outline: 4, study_quiz: 8, study_exercise: 2, study_mock_exam: 2,
    study_feedback: 10, study_review_plan: 2, study_plan: 1, study_image: 2 } },
  bueno_f1: { label: 'Buen uso con corrección de desarrollo (F1)', counts: {
    study_chat: 48, study_note: 6, study_outline: 4, study_quiz: 8, study_exercise: 2, study_mock_exam: 2,
    study_feedback: 34, study_review_plan: 2, study_plan: 1, study_image: 2 } },
  intensivo: { label: 'Intensivo (previa de examen)', counts: {
    study_chat: 100, study_note: 12, study_outline: 8, study_quiz: 16, study_exercise: 4, study_mock_exam: 4,
    study_feedback: 40, study_review_plan: 4, study_plan: 2, study_image: 4 } },
};

/** Tarifas de ejemplo registradas en el repositorio (USD por millón); reemplazar por las configuradas. */
export const examplePricing = { inputUsdPerMillion: 0.25, outputUsdPerMillion: 1.5, imageOutputUsdPerMillion: 30 };

export function operationMicrousd(operation, pricing, observed) {
  if (observed !== undefined) {
    if (!Number.isFinite(observed) || observed < 0) throw new Error('Costo observado inválido');
    return Math.round(observed);
  }
  for (const key of ['inputUsdPerMillion', 'outputUsdPerMillion']) {
    if (!Number.isFinite(pricing[key]) || pricing[key] < 0) throw new Error(`Tarifa inválida: ${key}`);
  }
  // USD por millón de tokens = microdólares por token.
  return Math.ceil(operation.inputTokens * pricing.inputUsdPerMillion + operation.outputTokens * pricing.outputUsdPerMillion
    + (operation.imageOutputTokens ?? 0) * (pricing.imageOutputUsdPerMillion ?? 0));
}

export function simulateQuota({ operations = defaultOperations, profiles = defaultProfiles, pricing = examplePricing,
  observedMicrousd = {}, limitMicrousd = studentMonthlyLimitMicrousd, inputScale = 1 } = {}) {
  if (!Number.isFinite(inputScale) || inputScale <= 0) throw new Error('Escala de entrada inválida');
  // inputScale modela fuentes más extensas que el supuesto (por ejemplo, un PDF largo en cada pedido).
  const unit = Object.fromEntries(Object.entries(operations).map(([key, operation]) => [key,
    operationMicrousd({ ...operation, inputTokens: Math.round(operation.inputTokens * inputScale) }, pricing, observedMicrousd[key])]));
  const results = Object.entries(profiles).map(([key, profile]) => {
    const lines = Object.entries(profile.counts).map(([operation, count]) => {
      if (!(operation in unit)) throw new Error(`Operación desconocida: ${operation}`);
      if (!Number.isSafeInteger(count) || count < 0) throw new Error(`Cantidad inválida: ${operation}`);
      return { operation, count, microusd: unit[operation] * count };
    });
    const total = lines.reduce((sum, line) => sum + line.microusd, 0);
    return { key, label: profile.label, totalMicrousd: total, shareOfLimit: total / limitMicrousd, fits: total <= limitMicrousd, lines };
  });
  const capacity = Object.fromEntries(Object.entries(unit).map(([key, value]) => [key, value ? Math.floor(limitMicrousd / value) : Infinity]));
  return { unit, results, capacity, limitMicrousd, source: Object.keys(observedMicrousd).length ? 'observado' : 'estimado' };
}

const usd = microusd => `USD ${(microusd / 1_000_000).toFixed(microusd < 10_000 ? 4 : 2).replace('.', ',')}`;
const percent = share => `${(share * 100).toFixed(1).replace('.', ',')} %`;

export function formatSimulation(simulation, operations = defaultOperations) {
  const rows = [
    `Cuota mensual del estudiante: ${usd(simulation.limitMicrousd)}. Costos por operación: ${simulation.source}.`, '',
    '| Perfil | Costo del mes | Parte de la cuota | ¿Alcanza? |', '|---|---|---|---|',
    ...simulation.results.map(result => `| ${result.label} | ${usd(result.totalMicrousd)} | ${percent(result.shareOfLimit)} | ${result.fits ? 'Sí' : 'No'} |`),
    '', '| Operación | Costo unitario | Cuántas entran solas en la cuota |', '|---|---|---|',
    ...Object.entries(simulation.unit).map(([key, value]) => `| ${operations[key]?.label ?? key} | ${usd(value)} | ${simulation.capacity[key]} |`),
  ];
  return rows.join('\n');
}
