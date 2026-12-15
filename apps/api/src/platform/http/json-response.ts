import { randomUUID } from 'node:crypto';
import type { ServerResponse } from 'node:http';
import { isRecord } from '../../../../../src/core/domain/shared/record.ts';

/**
 * Shared JSON transport of the API hosts (D3). Each host passes its own code → status table, because
 * `platform/` never imports the error classes of the modules.
 */
export type ErrorStatuses = Readonly<Record<string, number>>;

/** The `code` of an error-like value, or '' when it has none. */
export function errorCode(error: unknown): string {
  return error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';
}

/** Public code and status of an error: a code missing from the table is answered as `fallback` (503 by default). */
export function publicError(error: unknown, statuses: ErrorStatuses, fallback = 'SERVICE_UNAVAILABLE'): { code: string; status: number } {
  const raw = errorCode(error);
  const code = Object.hasOwn(statuses, raw) ? raw : fallback;
  return { code, status: statuses[code] ?? 503 };
}

type Envelope = { error: { code: string; requestId: string; details?: Record<string, unknown>; quota?: unknown } };

/**
 * P1 (2026-12-13 audit): an error body `{ error: { code, ... } }` leaves as `{ error: { code, requestId, details? } }`.
 * The request id is the response's `X-Request-Id`, written here when the host did not set one. Any other field of
 * `error` moves into `details`; `quota` also stays at `error.quota` for one version, for clients that read it there.
 */
function envelope(response: ServerResponse, body: unknown): unknown {
  if (!isRecord(body) || !isRecord(body.error) || typeof body.error.code !== 'string') return body;
  const { code, requestId: _ignored, details, ...rest } = body.error;
  let requestId = typeof response.getHeader === 'function' ? response.getHeader('X-Request-Id') : undefined;
  if (typeof requestId !== 'string' || !requestId) { requestId = randomUUID(); response.setHeader('X-Request-Id', requestId); }
  const merged = { ...(isRecord(details) ? details : {}), ...rest };
  const normalized: Envelope['error'] = { code, requestId };
  if (Object.keys(merged).length) normalized.details = merged;
  if ('quota' in rest) normalized.quota = rest.quota;
  return { ...body, error: normalized };
}

/**
 * Writes `body` as JSON with `status` and any extra headers. Never writes twice or to a destroyed response;
 * a 204 ends without a body or Content-Type. BigInt values are sent as decimal strings.
 */
export function sendJson(response: ServerResponse, status: number, body: unknown, headers: Readonly<Record<string, string>> = {}): void {
  if (response.writableEnded || response.destroyed) return;
  response.statusCode = status;
  for (const [name, value] of Object.entries(headers)) response.setHeader(name, value);
  if (status === 204) { response.end(); return; }
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(envelope(response, body), (_key, value) => (typeof value === 'bigint' ? value.toString() : value)));
}
