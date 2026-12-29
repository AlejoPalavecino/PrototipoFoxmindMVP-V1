import Anthropic from '@anthropic-ai/sdk';
import type { MessageCreateParamsNonStreaming, MessageCreateParamsStreaming, MessageCountTokensParams, MessageParam, RawMessageStreamEvent } from '@anthropic-ai/sdk/resources/messages';
import type { AiTextTransport, AiTransportRequest, AiTextResult } from './text-contract.ts';
import { anthropicUsage } from './usage.ts';
import { anthropicSchema } from './anthropic-schema.ts';
import { AiError } from './errors.ts';

export interface AnthropicTextClient {
  messages: {
    countTokens(input: MessageCountTokensParams, options?: Parameters<Anthropic['messages']['countTokens']>[1]): Promise<{ input_tokens: number }>;
    create(input: MessageCreateParamsNonStreaming, options?: Parameters<Anthropic['messages']['create']>[1]): Promise<{
      content: { type: string; text?: string }[]; stop_reason: string | null; usage?: unknown;
    }>;
    create(input: MessageCreateParamsStreaming, options?: Parameters<Anthropic['messages']['create']>[1]): Promise<AsyncIterable<RawMessageStreamEvent>>;
  };
}

function messages(input: AiTransportRequest): MessageParam[] {
  return input.messages.map(message => ({ role: message.role,
    content: message.parts.map(part => part.kind === 'text' ? { type: 'text' as const, text: part.text } : {
      type: 'document' as const,
      source: { type: 'base64' as const, media_type: 'application/pdf' as const, data: Buffer.from(part.bytes).toString('base64') },
    }),
  }));
}

// Claude has no level below low. Models released before effort existed reject the parameter.
const efforts = { minimal: 'low', low: 'low', medium: 'medium', high: 'high' } as const;
const supportsEffort = (model: string) => /^claude-(?:[a-z]+-[5-9]|(?:opus|sonnet)-4-[6-9])(?:-|$)/u.test(model);

function finish(reason: string | null): AiTextResult['finish'] {
  if (reason === 'end_turn' || reason === 'stop_sequence') return 'stop';
  if (reason === 'max_tokens' || reason === 'model_context_window_exceeded') return 'length';
  return reason === 'refusal' ? 'blocked' : 'other';
}

export function createAnthropicTextTransport(options: {
  apiKey: string; deadlineMs: number; client?: AnthropicTextClient;
}): AiTextTransport {
  const { deadlineMs } = options;
  if (!Number.isSafeInteger(deadlineMs) || deadlineMs <= 0) throw new TypeError('Invalid AI deadline');
  if (!options.client && (typeof options.apiKey !== 'string' || !options.apiKey.trim())) throw new TypeError('Invalid AI credential');
  const client: AnthropicTextClient = options.client ?? new Anthropic({ apiKey: options.apiKey, timeout: deadlineMs, maxRetries: 0 });
  const format = (input: AiTransportRequest) => input.schema
    ? { format: { type: 'json_schema' as const, schema: anthropicSchema(input.schema) } } : undefined;
  const params = (input: AiTransportRequest, output = format(input)): MessageCountTokensParams => ({
    model: input.model, ...(input.system ? { system: input.system } : {}), messages: messages(input),
    ...(output ? { output_config: output } : {}),
  });
  /** Temperature is never sent: current models reject it. Thinking is only steered through effort. */
  const generation = (input: AiTransportRequest) => {
    const effort = input.tuning?.thinking && supportsEffort(input.model) ? { effort: efforts[input.tuning.thinking] } : undefined;
    const output = format(input);
    return { ...params(input, output), ...(output || effort ? { output_config: { ...output, ...effort } } : {}), max_tokens: input.maxOutputTokens };
  };
  const requestOptions = (input: AiTransportRequest) => ({ signal: input.signal, timeout: deadlineMs, maxRetries: 0 });
  return {
    provider: 'anthropic',
    async count(input) {
      input.signal.throwIfAborted();
      const result = await client.messages.countTokens(params(input), requestOptions(input));
      if (!Number.isSafeInteger(result.input_tokens) || result.input_tokens < 0) throw new TypeError('Invalid AI token count');
      return result.input_tokens;
    },
    async generate(input) {
      input.signal.throwIfAborted();
      const result = await client.messages.create({ ...generation(input), stream: false }, requestOptions(input));
      return { text: result.content.filter(part => part.type === 'text').map(part => part.text ?? '').join(''),
        finish: finish(result.stop_reason), usage: anthropicUsage(result.usage) };
    },
    async stream(input, preview) {
      input.signal.throwIfAborted();
      const events = await client.messages.create({ ...generation(input), stream: true }, requestOptions(input));
      let text = '', bytes = 0, reason: string | null = null, usage: Record<string, unknown> = {};
      // Usage is cumulative; the closing event leaves null what it does not update.
      const account = (value: object) => { usage = { ...usage, ...Object.fromEntries(Object.entries(value).filter(([, item]) => item !== null)) }; };
      for await (const event of events) {
        input.signal.throwIfAborted();
        if (event.type === 'message_start') account(event.message.usage);
        else if (event.type === 'message_delta') { reason = event.delta.stop_reason; account(event.usage); }
        else if (event.type === 'content_block_delta' && event.delta.type === 'text_delta' && event.delta.text) {
          bytes += Buffer.byteLength(event.delta.text);
          if (bytes > 262144) throw new AiError('INVALID_AI_OUTPUT');
          text += event.delta.text;
          preview(text);
        }
      }
      // The SDK ends the loop quietly when the request is aborted.
      input.signal.throwIfAborted();
      const outcome = finish(reason);
      if (text && outcome !== 'stop') preview(undefined);
      return { text, finish: outcome, usage: anthropicUsage(usage) };
    },
  };
}
