import { transformJSONSchema } from '@anthropic-ai/sdk/lib/transform-json-schema';
import { isRecord } from '../../../../../src/core/domain/shared/record.ts';

/** Shapes the SDK transformer leaves invalid: a type beside anyOf, and Gemini's own ordering keyword. */
function prepare(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(prepare);
  if (!isRecord(value)) return value;
  const union = Array.isArray(value.anyOf);
  return Object.fromEntries(Object.entries(value)
    .filter(([key, item]) => !(union && key === 'type' && typeof item === 'string') && !(key === 'propertyOrdering' && Array.isArray(item)))
    .map(([key, item]) => [key, prepare(item)]));
}

/**
 * Claude rejects constraints Gemini accepts (list sizes, numeric ranges). The official SDK transformer moves them to the
 * description, where they only guide the model: every domain parser must still enforce them. The input is never modified.
 */
export function anthropicSchema(schema: Record<string, unknown>): Record<string, unknown> {
  return transformJSONSchema(prepare(schema) as Record<string, unknown>);
}
