#!/usr/bin/env node
// S0 (D6): ¿cuánto consume un buen uso de Foxy y de las carpetas frente a la cuota de USD 3?
// Uso:
//   node scripts/simulate-ai-quota.mjs                       (tokens estimados y tarifas de ejemplo)
//   node scripts/simulate-ai-quota.mjs --input-usd 0.3 --output-usd 2.5 --image-usd 30
//   node scripts/simulate-ai-quota.mjs --observed costos.json (salida de consumo-cuota-por-capacidad.sql)
//   node scripts/simulate-ai-quota.mjs --input-scale 5         (fuentes cinco veces más extensas)
//   node scripts/simulate-ai-quota.mjs --json
import { readFileSync } from 'node:fs';
import { examplePricing, formatSimulation, simulateQuota } from './ai-quota-simulation.mjs';

const args = process.argv.slice(2);
const option = name => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : undefined; };
const number = (name, fallback) => {
  const value = option(name);
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) { console.error(`Valor inválido para ${name}`); process.exit(1); }
  return parsed;
};
const pricing = {
  inputUsdPerMillion: number('--input-usd', examplePricing.inputUsdPerMillion),
  outputUsdPerMillion: number('--output-usd', examplePricing.outputUsdPerMillion),
  imageOutputUsdPerMillion: number('--image-usd', examplePricing.imageOutputUsdPerMillion),
};
let observedMicrousd = {};
const observedPath = option('--observed');
if (observedPath) {
  const parsed = JSON.parse(readFileSync(observedPath, 'utf8'));
  observedMicrousd = Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, Number(value)]));
}
const inputScale = number('--input-scale', 1);
const simulation = simulateQuota({ pricing, observedMicrousd, inputScale });
if (args.includes('--json')) console.log(JSON.stringify(simulation, null, 2));
else {
  console.log(formatSimulation(simulation));
  if (!observedPath) console.log(`\nTarifas: entrada USD ${pricing.inputUsdPerMillion}, salida USD ${pricing.outputUsdPerMillion}, imagen USD ${pricing.imageOutputUsdPerMillion} por millón de tokens. Tokens por operación: supuestos de scripts/ai-quota-simulation.mjs${inputScale !== 1 ? `, entrada ×${inputScale}` : ''}.`);
}
