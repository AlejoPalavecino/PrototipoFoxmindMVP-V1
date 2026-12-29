import test from 'node:test';
import assert from 'node:assert/strict';
import Anthropic from '@anthropic-ai/sdk';
import { createAnthropicTextTransport } from '../apps/api/src/platform/ai/anthropic-text-transport.ts';
import { createAiTextClient } from '../apps/api/src/platform/ai/text-client.ts';
import { executeAiText } from '../apps/api/src/platform/ai/text-execution.ts';
import { GeminiFoxyTextAdapter } from '../apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-adapter.ts';
import { defaultExecutionSnapshot } from '../apps/api/src/platform/ai/execution-snapshot.ts';

const start = { type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [], stop_reason: null,
  stop_sequence: null, usage: { input_tokens: 40, cache_creation_input_tokens: 0, cache_read_input_tokens: 5, output_tokens: 1 } } };
const delta = text => ({ type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text } });
const thinking = { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'PRIVADO' } };
const end = (reason = 'end_turn') => ({ type: 'message_delta', delta: { stop_reason: reason, stop_sequence: null },
  usage: { input_tokens: null, cache_creation_input_tokens: null, cache_read_input_tokens: null, output_tokens: 12, output_tokens_details: { thinking_tokens: 4 } } });
const stop = { type: 'message_stop' };
const sse = events => new Response(events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(''), { headers: { 'content-type': 'text/event-stream' } });
/** Official SDK over a synthetic network: serialization and event decoding are the real ones. */
function setup(events, calls = []) {
  const client = new Anthropic({ apiKey: 'synthetic', maxRetries: 0, fetch: async (url, options) => {
    if (String(url).includes('count_tokens')) return Response.json({ input_tokens: 45 });
    calls.push(JSON.parse(options.body));
    return typeof events === 'function' ? events(options) : sse(events);
  } });
  return createAnthropicTextTransport({ apiKey: 'synthetic', deadlineMs: 5000, client });
}
const request = (extra = {}) => ({ model: 'claude-haiku-5-5', system: 'S', maxOutputTokens: 100, signal: new AbortController().signal,
  messages: [{ role: 'user', parts: [{ kind: 'text', text: 'Hola' }] }], ...extra });

test('el texto llega acumulado, sin razonamiento y con el consumo completo', async () => {
  const seen = [], calls = [];
  const result = await setup([start, thinking, delta('Ho'), delta('la'), end(), stop], calls).stream(request(), text => seen.push(text));
  assert.deepEqual(seen, ['Ho', 'Hola']);
  assert.deepEqual(result, { text: 'Hola', finish: 'stop', usage: { inputTokens: 45, outputTokens: 12, reasoningTokens: 4, cachedInputTokens: 5 } });
  assert.equal(calls.length, 1); assert.equal(calls[0].stream, true);
});

test('un final que no sirve retira la vista previa', async () => {
  for (const [reason, finish] of [['refusal', 'blocked'], ['max_tokens', 'length'], ['schema_enforcement_failed', 'other']]) {
    const seen = [];
    const result = await setup([start, delta('Ho'), end(reason), stop]).stream(request(), text => seen.push(text));
    assert.deepEqual(seen, ['Ho', undefined]); assert.equal(result.finish, finish);
  }
});

test('una conexión que se corta sin cierre no se toma como respuesta completa', async () => {
  const seen = [];
  const result = await setup([start, delta('Ho')]).stream(request(), text => seen.push(text));
  assert.equal(result.finish, 'other'); assert.equal(seen.at(-1), undefined);
});

test('una respuesta desmedida corta el pedido', async () => {
  await assert.rejects(setup([start, delta('x'.repeat(262145)), end(), stop]).stream(request(), () => {}), { code: 'INVALID_AI_OUTPUT' });
});

test('cancelar a mitad de camino hace fallar el pedido y corta la conexión', async () => {
  const controller = new AbortController(); let closed = false;
  const transport = setup(options => new Response(new ReadableStream({
    start(stream) {
      const encode = event => new TextEncoder().encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      stream.enqueue(encode(start)); stream.enqueue(encode(delta('Ho')));
      options.signal.addEventListener('abort', () => { closed = true; stream.error(options.signal.reason); }, { once: true });
    },
  }), { headers: { 'content-type': 'text/event-stream' } }));
  await assert.rejects(transport.stream(request({ signal: controller.signal }), () => controller.abort()));
  assert.equal(closed, true);
});

test('un error del receptor de la vista previa hace fallar el pedido', async () => {
  await assert.rejects(setup([start, delta('Ho'), end(), stop]).stream(request(), () => { throw new Error('RECEPTOR'); }), /RECEPTOR/u);
});

test('el nivel de razonamiento viaja como effort y nunca se manda temperatura', async () => {
  for (const [thinkingLevel, effort] of [['minimal', 'low'], ['low', 'low'], ['medium', 'medium'], ['high', 'high']]) {
    const calls = [];
    await setup([start, delta('x'), end(), stop], calls).stream(request({ schema: { type: 'object', properties: {}, additionalProperties: false }, tuning: { thinking: thinkingLevel, temperature: 1 } }), () => {});
    assert.equal(calls[0].output_config.effort, effort); assert.equal(calls[0].output_config.format.type, 'json_schema');
    for (const key of ['temperature', 'thinking', 'fallbacks']) assert.equal(Object.hasOwn(calls[0], key), false);
  }
  const calls = [];
  await setup([start, delta('x'), end(), stop], calls).stream(request(), () => {});
  assert.equal(Object.hasOwn(calls[0], 'output_config'), false, 'sin pedido explícito rige el valor del modelo');
  await setup([start, delta('x'), end(), stop], calls).stream(request({ model: 'claude-haiku-4-5', tuning: { thinking: 'low' } }), () => {});
  assert.equal(Object.hasOwn(calls[1], 'output_config'), false, 'los modelos sin effort no lo reciben');
});

const base = { model: 'claude-haiku-5-5', maxInputTokens: 1000, maxOutputTokens: 100, deadlineMs: 5000, inputUsdPerMillion: 1, outputUsdPerMillion: 1 };
const profile = task => ({ id: 'p', version: '1', task, provider: 'anthropic', model: base.model, capabilities: ['text', 'json'],
  maxInputTokens: 1000, maxOutputTokens: 100, deadlineMs: 5000, maxDocumentBytes: 1000 });

test('el ejecutor entrega la vista previa también con Claude', async () => {
  const seen = [];
  await executeAiText({ profile: profile('study'), transport: setup([start, delta('{"a"'), delta(':1}'), end(), stop]),
    request: { system: 'S', messages: request().messages, schema: { type: 'object' } }, preview: () => text => seen.push(text) });
  assert.deepEqual(seen, ['{"a"', '{"a":1}']);
});

test('el chat general de Foxy muestra el texto de Claude por partes', async () => {
  const seen = [];
  const answer = JSON.stringify({ schemaVersion: 'foxy-text-response-v1', status: 'READY', title: 'T', markdown: 'Hola profe', references: [], warnings: [], missingInformation: [] });
  const cut = answer.indexOf(' profe');
  const configuration = { ...base, executionProfile: { ...defaultExecutionSnapshot(base, 'foxy'), provider: 'anthropic' } };
  const adapter = new GeminiFoxyTextAdapter({ configuration,
    client: createAiTextClient({ profile: profile('foxy'), transport: setup([start, delta(answer.slice(0, cut)), delta(answer.slice(cut)), end(), stop]) }) });
  const input = { mode: 'GENERAL', purpose: 'CHAT', message: 'Hola', curriculum: null, sources: [], documents: [], warnings: [], signal: new AbortController().signal };
  await adapter.countTokens(input);
  const result = await adapter.generate(input, text => seen.push(text));
  assert.deepEqual(seen, ['Hola', 'Hola profe']); assert.equal(result.json.markdown, 'Hola profe');
});
