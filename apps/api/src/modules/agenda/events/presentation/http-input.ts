import type { IncomingMessage } from 'node:http';
import { AgendaError, agendaObject } from '../../../../../../../src/core/domain/agenda/index.ts';
import { JsonBodyError, readJsonBody, type JsonBodyPolicy } from '../../../../platform/http/json-body.ts';

export function agendaQuery(url: URL, allowed: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of url.searchParams) {
    if (Object.hasOwn(result, key)) throw new AgendaError('INVALID_INPUT');
    result[key] = value;
  }
  agendaObject(result, allowed);
  return result;
}
export function readAgendaBody(request: IncomingMessage): Promise<unknown> {
  return readJsonBody(request, AGENDA_BODY).catch((error: unknown) => {
    throw new AgendaError(error instanceof JsonBodyError && error.failure === 'timeout' ? 'SERVICE_UNAVAILABLE' : 'INVALID_INPUT');
  });
}
const AGENDA_BODY: JsonBodyPolicy = { limit: 32768, mediaType: /^application\/json(?:\s*;\s*charset=utf-8)?$/i,
  rejectEncoding: true, drainRejectedMediaType: false, strictUtf8: true, timeoutMs: 10000, afterFailure: 'resume' };
