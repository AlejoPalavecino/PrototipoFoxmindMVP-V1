import type { IncomingMessage } from 'node:http';
import { agendaId, agendaRevision } from '../../../../../../src/core/domain/agenda/values.ts';
import { parseCreateFoxyConversation, parseSendFoxyMessage } from '../../../../../../src/core/domain/foxy/validation.ts';
import { parseStartFoxyVisual } from '../../../../../../src/core/domain/foxy/visual-validation.ts';
import { strictObject } from '../../../../../../src/core/domain/curriculum/plan.ts';
import { JsonBodyError, readJsonBody, type JsonBodyPolicy } from '../../../platform/http/json-body.ts';
function invalid(): never { throw Object.assign(new Error('INVALID_INPUT'), { code: 'INVALID_INPUT' }); }
export function query(url: URL, allowed: string[]): Record<string, string> {
  const result: Record<string, string> = Object.create(null);
  for (const [key, value] of url.searchParams) {
    if (!allowed.includes(key) || Object.hasOwn(result, key)) return invalid();
    result[key] = value;
  }
  return result;
}
export function integer(value: string | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined) return fallback;
  if (!/^(?:0|[1-9][0-9]*)$/u.test(value)) return invalid();
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < min || number > max) return invalid();
  return number;
}
export function cursor(value: string | undefined): unknown {
  if (value === undefined) return null;
  if (!/^[A-Za-z0-9_-]{1,4096}$/u.test(value)) return invalid();
  try {
    const raw = Buffer.from(value, 'base64url');
    if (raw.toString('base64url') !== value) return invalid();
    return JSON.parse(raw.toString('utf8'));
  } catch { return invalid(); }
}
export function body(request: IncomingMessage): Promise<unknown> {
  return readJsonBody(request, FOXY_BODY).catch((error: unknown) => {
    const failure = error instanceof JsonBodyError ? error.failure : 'aborted';
    const code = failure === 'too-large' ? 'PAYLOAD_TOO_LARGE' : failure === 'timeout' ? 'SERVICE_UNAVAILABLE' : 'INVALID_INPUT';
    throw Object.assign(new Error(code), { code });
  });
}
const FOXY_BODY: JsonBodyPolicy = { limit: 1048576, mediaType: /^application\/json(?:\s*;\s*charset=utf-8)?\s*$/iu,
  rejectEncoding: true, drainRejectedMediaType: false, strictUtf8: true, timeoutMs: 10000, afterFailure: 'resume' };
export const id = agendaId;
export function create(value: unknown) { return parseCreateFoxyConversation(value); }
export function rename(value: unknown) {
  const v = strictObject(value, ['revision', 'title']);
  return { revision: agendaRevision(v.revision), title: parseCreateFoxyConversation({ requestId: '00000000-0000-0000-0000-000000000000',
    title: v.title, context: { kind: 'GENERAL' } }).title };
}
export function remove(value: unknown) {
  const v = strictObject(value, ['revision', 'confirm']);
  if (v.confirm !== true) return invalid();
  return { revision: agendaRevision(v.revision), confirm: true };
}
export function message(value: unknown) {
  return parseSendFoxyMessage(value, { kind: 'CLASSROOM', classroomId: '00000000-0000-0000-0000-000000000000' });
}

export function visual(value: unknown) {
  return parseStartFoxyVisual(value, { kind: 'CLASSROOM', classroomId: '00000000-0000-0000-0000-000000000000' });
}
