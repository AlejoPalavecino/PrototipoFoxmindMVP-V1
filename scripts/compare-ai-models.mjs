// Plan (sin red ni claves):  npm run ai:compare
// Corrida real: sólo con autorización del usuario. Lee AI_API_KEY y AI_ANTHROPIC_API_KEY del entorno y exige un tope:
//   node --env-file=.env --experimental-transform-types scripts/compare-ai-models.mjs --live --max-usd 1
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { createGeminiTextTransport } from '../apps/api/src/platform/ai/gemini-text-transport.ts';
import { createAnthropicTextTransport } from '../apps/api/src/platform/ai/anthropic-text-transport.ts';
import { blindSamples, comparisonCases, defaultCandidates, planComparison, readCandidates, runComparison, summarize } from './ai-model-comparison.mjs';

const keyNames = { gemini: 'AI_API_KEY', anthropic: 'AI_ANTHROPIC_API_KEY' };
const seconds = value => value === null ? '—' : (value / 1000).toFixed(1);
function positive(value, name, integer = true) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0 || (integer && !Number.isSafeInteger(number))) throw new Error(`Valor inválido para --${name}`);
  return number;
}
async function main() {
  const { values } = parseArgs({ options: { live: { type: 'boolean', default: false }, 'max-usd': { type: 'string' }, repeats: { type: 'string', default: '3' },
    cases: { type: 'string' }, candidates: { type: 'string' }, 'max-output': { type: 'string', default: '16384' }, 'deadline-ms': { type: 'string', default: '120000' } } });
  const candidates = readCandidates(values.candidates ? JSON.parse(readFileSync(values.candidates, 'utf8')) : defaultCandidates);
  const wanted = values.cases?.split(',');
  const unknown = wanted?.filter(id => !comparisonCases.some(item => item.id === id)) ?? [];
  if (unknown.length) throw new Error(`Casos desconocidos: ${unknown.join(', ')}. Disponibles: ${comparisonCases.map(item => item.id).join(', ')}`);
  const cases = comparisonCases.filter(item => !wanted || wanted.includes(item.id)), repeats = positive(values.repeats, 'repeats');
  const limits = { maxInputTokens: 100_000, maxOutputTokens: positive(values['max-output'], 'max-output'), deadlineMs: positive(values['deadline-ms'], 'deadline-ms') };
  const plan = await planComparison({ cases, candidates, repeats, limits });
  console.log(`Modelos: ${candidates.map(item => `${item.label} (${item.model})`).join(', ')}`);
  console.table(plan.rows.map(row => ({ caso: row.case, 'entrada estimada (tokens)': row.estimatedInputTokens })));
  console.log(`Respuestas a generar: ${plan.generations}, con un conteo de tokens previo cada una. Repeticiones por caso: ${repeats}.`);
  console.log(`Costo máximo si cada respuesta usara todo su límite de salida: USD ${plan.maximumUsd.toFixed(2)}. Lo normal es bastante menos.`);
  if (!values.live) { console.log('No se llamó a ningún proveedor.'); return; }

  if (values['max-usd'] === undefined) throw new Error('La corrida real exige un tope: --max-usd');
  const maxUsd = positive(values['max-usd'], 'max-usd', false);
  const missing = [...new Set(candidates.map(item => keyNames[item.provider]))].filter(name => !process.env[name]?.trim());
  if (missing.length) throw new Error(`Falta en el entorno: ${missing.join(', ')}`);
  const folder = `.test-artifacts/comparacion-ia/${new Date().toISOString().replace(/[:.]/gu, '-')}`;
  mkdirSync(folder, { recursive: true });
  const { results, spentUsd } = await runComparison({ cases, candidates, repeats, limits, maxUsd,
    transportFor: item => (item.provider === 'gemini' ? createGeminiTextTransport : createAnthropicTextTransport)({ apiKey: process.env[keyNames[item.provider]], deadlineMs: limits.deadlineMs }),
    onResult(result) { // Lo ya pagado queda guardado aunque la corrida se corte.
      appendFileSync(`${folder}/resultados.jsonl`, `${JSON.stringify(result)}\n`);
      console.log(`${result.case} · ${result.candidate} · ${result.code} · ${seconds(result.totalMs)} s`);
    } });
  const { samples, key } = blindSamples(results), summary = summarize(results);
  writeFileSync(`${folder}/muestras.md`, samples);
  writeFileSync(`${folder}/clave.json`, JSON.stringify(key, null, 2));
  writeFileSync(`${folder}/resumen.json`, JSON.stringify({ spentUsd, maxUsd, limits, candidates, summary }, null, 2));
  console.table(summary.map(row => ({ caso: row.case, modelo: row.candidate, válidas: `${row.valid}/${row.runs}`, 'primer texto (s)': seconds(row.firstTextMs),
    'total (s)': seconds(row.totalMs), 'primera corrida (s)': seconds(row.firstRunMs), 'USD por pedido': row.usd.toFixed(5) })));
  console.log(`Gasto contabilizado: USD ${spentUsd.toFixed(4)} de ${maxUsd}. Resultados en ${folder}; leé muestras.md antes de abrir los otros archivos.`);
}
try { await main(); } catch (error) { console.error(error instanceof Error ? error.message : 'La comparación falló.'); process.exitCode = 1; }
