// Compara modelos con los mismos pedidos que arma FoxMind: adaptadores, ejecutor y validación son los de la aplicación.
// No lee claves ni elige proveedor: quien llama entrega el transporte de cada modelo. Los materiales son sintéticos.
import { defaultExecutionSnapshot } from '../apps/api/src/platform/ai/execution-snapshot.ts';
import { textProfileForSnapshot } from '../apps/api/src/platform/ai/text-profiles.ts';
import { createAiTextClient } from '../apps/api/src/platform/ai/text-client.ts';
import { executeAiText } from '../apps/api/src/platform/ai/text-execution.ts';
import { GeminiFoxyTextAdapter } from '../apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-adapter.ts';
import { GeminiActivityGenerationAdapter } from '../apps/api/src/modules/activities/generation/infrastructure/providers/activity-adapter.ts';
import { GeminiExtractionAdapter } from '../apps/api/src/modules/curriculum/generation/infrastructure/providers/gemini-adapter.ts';
import { GeminiGradingAiProvider } from '../apps/api/src/modules/grading/assistance/infrastructure/grading-ai/provider.ts';
import { GeminiStudentAiProvider } from '../apps/api/src/modules/grading/student-analysis/infrastructure/student-ai/provider.ts';
import { studyTextAnswer, studyTextRequest } from '../apps/api/src/modules/study/generation/infrastructure/providers/study-adapter.ts';
import { createStudyChatPreviewDecoder } from '../apps/api/src/modules/study/generation/infrastructure/providers/study-chat-preview.ts';
import { executeStudy } from '../apps/api/src/modules/study/generation/application/study-engine.ts';
import { workerAnswer } from '../apps/api/src/modules/foxy/turns/infrastructure/worker-output.ts';
import { proposal as activityProposal } from '../apps/api/src/modules/activities/generation/infrastructure/activity-ai/execution.ts';
import { proposal as curriculumProposal } from '../apps/api/src/modules/curriculum/generation/infrastructure/ai/execution.ts';
import { validateGradingAiProposal } from '../src/core/domain/grading/grading-ai.ts';
import { validateStudentAiReport } from '../src/core/domain/grading/student-ai.ts';
import { foxyMaterialRequest } from '../src/core/domain/foxy/foxy-material.ts';
import { foxyQuizRequest } from '../src/core/domain/foxy/foxy-quiz.ts';

/** Tarifas en USD por millón. Las de Gemini son las del registro del 17/11/2026; las de Claude, las publicadas al 28/12/2026. */
export const defaultCandidates = [
  { label: 'gemini-flash', provider: 'gemini', model: 'gemini-3.8-flash', inputUsdPerMillion: 0.75, outputUsdPerMillion: 3.75 },
  { label: 'claude-haiku', provider: 'anthropic', model: 'claude-haiku-5-5', inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.5 },
  { label: 'claude-sonnet', provider: 'anthropic', model: 'claude-sonnet-5-6', inputUsdPerMillion: 2, outputUsdPerMillion: 10 },
];
const candidateKeys = ['label', 'provider', 'model', 'inputUsdPerMillion', 'outputUsdPerMillion'];
export function readCandidates(value) {
  if (!Array.isArray(value) || !value.length || value.length > 8) throw new Error('La lista de modelos debe tener entre 1 y 8.');
  for (const item of value) if (!item || Object.keys(item).length !== candidateKeys.length || candidateKeys.some(key => !Object.hasOwn(item, key))
    || !/^[a-z0-9-]{1,40}$/u.test(item.label) || !['gemini', 'anthropic'].includes(item.provider) || !/^[a-zA-Z0-9._/-]{1,150}$/u.test(item.model)
    || ![item.inputUsdPerMillion, item.outputUsdPerMillion].every(rate => Number.isFinite(rate) && rate > 0))
    throw new Error(`Cada modelo lleva sólo ${candidateKeys.join(', ')}, con tarifas positivas.`);
  if (new Set(value.map(item => item.label)).size !== value.length) throw new Error('Hay nombres de modelo repetidos.');
  return value;
}

const material = `La célula y su membrana. Todas las células tienen una membrana que las separa del medio. La membrana es selectiva: deja pasar agua, oxígeno y dióxido de carbono, y regula el paso de sales y glucosa mediante proteínas.
En la ósmosis, el agua atraviesa la membrana hacia el lado con mayor concentración de sales. Si una célula animal queda en agua muy salada, pierde agua y se achica. Si queda en agua pura, recibe agua y puede romperse.
La célula vegetal tiene además una pared rígida de celulosa. En agua pura se hincha, pero la pared evita que se rompa. Por eso una planta recién regada se ve firme y una planta sin agua se marchita.`;
const sources = [{ id: 'fuente-1', version: 'v1', title: 'La célula y su membrana', text: material }];
const topics = [{ id: 'membrana', title: 'La membrana celular' }, { id: 'osmosis', title: 'Ósmosis' }];

// Cada caso termina en la misma validación que su cola: lo que FoxMind rechazaría cuenta como inválido.
const grounding = { referenceMap: [], documents: [], sources: [], warnings: [] };
const foxy = (purpose, message) => async run => {
  const adapter = new GeminiFoxyTextAdapter({ client: run.client(), configuration: run.configuration });
  const { json } = await adapter.generate({ mode: 'GENERAL', purpose, message, curriculum: null, sources: [], documents: [], warnings: [], signal: run.signal }, run.preview);
  return { status: json.status, ...workerAnswer(json, grounding).answer };
};
const study = input => run => executeStudy({ message: 'Ayudame con estos temas.', topics, sources, ...input }, { async generate(prepared) {
  const action = prepared.context?.action, decode = createStudyChatPreviewDecoder(run.preview);
  const result = await executeAiText({ profile: run.profile, transport: run.transport, request: studyTextRequest(prepared), signal: run.signal,
    ...(action === 'CHAT' ? { preview: () => decode } : {}) });
  return studyTextAnswer(result.text, action);
} });
const pointQuestion = { prompt: '¿Por qué una célula animal se achica en agua muy salada?', points: '5' };
const analysisEvidence = { completion: { expected: 3, delivered: 2, pending: 1, onTime: 1, late: 1, pendingResubmissions: 0, percentage: '66.67' },
  performance: { graded: 2, average: '6.50' }, activities: [
    { ref: 'A1', type: 'QUESTIONNAIRE', expected: true, submitted: true, onTime: true, grade: '8.00', pendingResubmission: false },
    { ref: 'A2', type: 'PRACTICAL', expected: true, submitted: true, onTime: false, grade: '5.00', pendingResubmission: false },
    { ref: 'A3', type: 'EVALUATION', expected: true, submitted: false, onTime: null, grade: null, pendingResubmission: false }] };
const chatQuestion = '¿Cómo le explico la ósmosis a un curso de segundo año sin usar fórmulas?';

export const comparisonCases = [
  { id: 'foxy-chat', task: 'foxy', title: 'Foxy docente: pregunta en el chat', request: chatQuestion, run: foxy('CHAT', chatQuestion) },
  { id: 'foxy-plan', task: 'foxy', title: 'Foxy docente: plan de clase', request: 'Plan de 80 minutos sobre ósmosis',
    run: foxy('LESSON_PLAN', 'Prepará un plan de clase de 80 minutos sobre ósmosis para segundo año, con una experiencia con papa y sal.') },
  { id: 'foxy-quiz', task: 'foxy', title: 'Foxy docente: quiz', request: 'Quiz de 5 preguntas sobre membrana y ósmosis',
    run: foxy('ACTIVITY_IDEAS', foxyQuizRequest(5, 'La membrana celular y la ósmosis, para segundo año.')) },
  { id: 'foxy-material', task: 'foxy', title: 'Foxy docente: apunte', request: 'Apunte sobre la membrana celular',
    run: foxy('STUDY_MATERIAL', foxyMaterialRequest('apunte', 'La membrana celular y la ósmosis, para segundo año.')) },
  { id: 'estudio-chat', task: 'study', title: 'Mi estudio: pregunta en el chat', request: 'No entiendo por qué la planta no explota y la célula animal sí',
    run: study({ action: 'CHAT', message: 'No entiendo por qué la planta no explota y la célula animal sí.' }) },
  { id: 'estudio-apunte', task: 'study', title: 'Mi estudio: apunte', request: 'Apunte de los temas elegidos', run: study({ action: 'NOTE' }) },
  { id: 'estudio-quiz', task: 'study', title: 'Mi estudio: quiz', request: 'Quiz de 5 preguntas', run: study({ action: 'QUIZ', questionCount: 5 }) },
  { id: 'actividad', task: 'activities', title: 'Actividad para el aula', request: 'Cuestionario: 1 de desarrollo y 2 de selección simple', async run(run) {
    const adapter = new GeminiActivityGenerationAdapter({ client: run.client(), configuration: run.configuration });
    const input = { schemaVersion: 'activity-proposal-v1', type: 'QUESTIONNAIRE', unit: { id: 'u1', name: 'La célula' },
      topics: topics.map(({ id, title }) => ({ id, name: title })), objective: 'Explicar qué le pasa a una célula según el medio', groupLevel: 'Segundo año',
      difficulty: 'INTERMEDIATE', durationMinutes: 40, context: material, counts: { assignment: 0, development: 1, singleChoice: 2, multipleChoice: 0 },
      sources: [], signal: run.signal };
    const result = activityProposal((await adapter.generateActivity(input)).json, input);
    return result.missing ? { status: 'INSUFFICIENT_CONTENT', ...result } : result.proposal;
  } },
  { id: 'programa', task: 'curriculum', title: 'Lectura del programa', request: 'Unidades y temas de un programa breve', async run(run) {
    const adapter = new GeminiExtractionAdapter({ client: run.client(), configuration: run.configuration });
    return curriculumProposal((await adapter.extractStudyPlan({ schemaVersion: 'study-plan-v1', signal: run.signal, document: { kind: 'text',
      text: 'Programa de Biología. Unidad 1: La célula. Membrana celular. Ósmosis. Célula animal y vegetal. Unidad 2: Nutrición. Fotosíntesis. Respiración celular.' } })).json);
  } },
  { id: 'correccion', task: 'grading', title: 'Propuesta de corrección', request: 'Respuesta parcial sobre ósmosis', async run(run) {
    const adapter = new GeminiGradingAiProvider(run.client(), run.configuration);
    const input = { signal: run.signal, evidence: { type: 'EVALUATION', instructions: 'Respondé con tus palabras.', rubric: 'Nombra la ósmosis y explica hacia dónde va el agua.',
      questions: [{ ref: 'Q1', type: 'DEVELOPMENT', manual: true, ...pointQuestion, options: [] }],
      answers: [{ ref: 'Q1', text: 'Porque la sal chupa el agua de la célula y queda más chica.', selectedOptionRefs: [] }], files: [] } };
    return validateGradingAiProposal((await adapter.generateGradingAi(input)).json,
      { type: 'EVALUATION', questions: [{ ref: 'Q1', maxPoints: pointQuestion.points, manual: true }] });
  } },
  { id: 'informe', task: 'analysis', title: 'Análisis de un estudiante', request: 'Tres actividades anónimas', async run(run) {
    const adapter = new GeminiStudentAiProvider(run.client(), run.configuration);
    return validateStudentAiReport((await adapter.generateStudentAi({ evidence: analysisEvidence, signal: run.signal })).json, analysisEvidence);
  } },
];

const cost = (candidate, input, output) => (input * candidate.inputUsdPerMillion + output * candidate.outputUsdPerMillion) / 1e6;
const errorCode = error => [error?.code, error?.message].find(value => typeof value === 'string' && /^[A-Z][A-Z_]{2,49}$/u.test(value)) ?? 'ERROR';

async function attempt(item, candidate, limits, transport, state) {
  const base = { ...limits, model: candidate.model, inputUsdPerMillion: candidate.inputUsdPerMillion, outputUsdPerMillion: candidate.outputUsdPerMillion };
  const snapshot = { ...defaultExecutionSnapshot(base, item.task), provider: candidate.provider };
  const profile = textProfileForSnapshot(snapshot), started = performance.now();
  const result = { case: item.id, candidate: candidate.label, code: 'OK', firstTextMs: null, totalMs: 0, usd: 0, usage: null, output: null };
  try {
    const output = await item.run({ profile, transport, configuration: { ...base, executionProfile: snapshot }, signal: AbortSignal.timeout(limits.deadlineMs),
      // Las colas cuentan y generan por separado; el cliente lo resuelve en una sola llamada con el mismo recorrido.
      client: () => createAiTextClient({ profile, transport, autoCount: true }),
      preview: text => { if (text) result.firstTextMs ??= performance.now() - started; } });
    result.output = output;
    if (String(output?.status).startsWith('INSUFFICIENT')) result.code = 'SIN_CONTENIDO';
  } catch (error) { result.code = state.code ?? errorCode(error); }
  result.totalMs = performance.now() - started;
  return result;
}

/** Arma cada pedido de verdad y lo frena antes de generar: sirve para saber cuántos son y cuánto podrían costar. */
export async function planComparison({ cases, candidates, repeats, limits }) {
  const rows = [];
  for (const item of cases) {
    const state = { code: 'PLAN' }; let bytes = 0;
    const stop = async () => { throw new Error('PLAN'); };
    await attempt(item, { ...candidates[0], provider: 'gemini' }, limits, { provider: 'gemini', generate: stop, stream: stop, async count(input) {
      bytes = Buffer.byteLength(input.system + JSON.stringify(input.schema ?? '') + input.messages.flatMap(message => message.parts.map(part => part.text ?? '')).join(''));
      return 1;
    } }, state);
    if (!bytes) throw new Error(`No se pudo armar el caso ${item.id}`);
    // Tres bytes por token exagera a propósito lo que ocupa un texto en español.
    rows.push({ case: item.id, estimatedInputTokens: Math.ceil(bytes / 3) });
  }
  return { rows, generations: cases.length * candidates.length * repeats, maximumUsd: repeats * rows.reduce((sum, row) =>
    sum + candidates.reduce((total, candidate) => total + cost(candidate, row.estimatedInputTokens, limits.maxOutputTokens), 0), 0) };
}

/** Un pedido por vez y sin reintentos. Antes de cada uno reserva su costo máximo; si no entra en el tope, no se manda. */
export async function runComparison({ cases, candidates, repeats, limits, maxUsd, transportFor, onResult }) {
  if (!Number.isFinite(maxUsd) || maxUsd <= 0) throw new Error('Falta un tope de gasto válido.');
  const transports = new Map(candidates.map(candidate => [candidate.label, transportFor(candidate)])), results = [];
  let spentUsd = 0;
  for (let repeat = 0; repeat < repeats; repeat++) for (const [position, item] of cases.entries()) {
    const turn = (repeat + position) % candidates.length;
    for (const candidate of [...candidates.slice(turn), ...candidates.slice(0, turn)]) {
      const provider = transports.get(candidate.label), state = {}; let tokens = 0, usage = null, usd = 0;
      const dispatch = send => async (...args) => {
        const worst = cost(candidate, tokens, limits.maxOutputTokens);
        if (spentUsd + worst > maxUsd) { state.code = 'TOPE_DE_GASTO'; throw new Error(state.code); }
        usd = worst;
        const answer = await send(...args);
        usage = answer.usage;
        if (usage.inputTokens !== null && usage.outputTokens !== null) usd = cost(candidate, usage.inputTokens, usage.outputTokens);
        return answer;
      };
      const measured = { provider: candidate.provider, async count(input) { tokens = await provider.count(input); return tokens; },
        generate: dispatch(input => provider.generate(input)),
        ...(provider.stream ? { stream: dispatch((input, preview) => provider.stream(input, preview)) } : {}) };
      const result = { ...await attempt(item, candidate, limits, measured, state), repeat: repeat + 1, usage, usd };
      spentUsd += usd; results.push(result); onResult?.(result);
    }
  }
  return { results, spentUsd };
}

const median = values => { const sorted = [...values].sort((a, b) => a - b), middle = sorted.length >> 1;
  return !sorted.length ? null : sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2; };
export function summarize(results) {
  const groups = Map.groupBy(results, item => `${item.case}\u0000${item.candidate}`);
  return [...groups.values()].map(items => { const good = items.filter(item => item.code === 'OK');
    return { case: items[0].case, candidate: items[0].candidate, runs: items.length, valid: good.length,
      // El primer pedido puede sumar la preparación del formato; se informa aparte de la mediana.
      firstRunMs: items[0].code === 'OK' ? items[0].totalMs : null, totalMs: median(good.map(item => item.totalMs)),
      firstTextMs: median(good.flatMap(item => item.firstTextMs ?? [])), usd: items.reduce((sum, item) => sum + item.usd, 0) / items.length,
      failures: items.filter(item => item.code !== 'OK').map(item => item.code) }; });
}

/** Lectura a ciegas: el texto va sin modelo, tiempo ni costo, y la clave queda en otro archivo. */
export function blindSamples(results, random = Math.random) {
  const lines = ['# Muestras para leer a ciegas', '', 'Puntuá cada muestra de 0 a 2 en exactitud y fidelidad a las fuentes, pertinencia, trabajo que deja al estudiante o evidencia para el docente, y claridad. Anotá tu preferencia por caso antes de abrir la clave.'];
  const key = [];
  for (const item of comparisonCases) {
    const pending = results.filter(result => result.case === item.id && result.code === 'OK');
    if (!pending.length) continue;
    lines.push('', `## ${item.title}`, '', `Pedido: ${item.request}`);
    for (let number = 1; pending.length; number++) {
      const [result] = pending.splice(Math.floor(random() * pending.length), 1), sample = `${item.id}-${number}`;
      key.push({ sample, candidate: result.candidate, repeat: result.repeat });
      const { markdown, ...rest } = result.output, plain = typeof markdown === 'string' && markdown;
      lines.push('', `### Muestra ${sample}`, '', ...(plain ? [markdown, ''] : []), '```json', JSON.stringify(plain ? rest : result.output, null, 1), '```');
    }
  }
  return { samples: lines.join('\n') + '\n', key };
}
