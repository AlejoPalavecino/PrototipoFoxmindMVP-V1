/**
 * Transporte común de los clientes del navegador (Foxy, Mi estudio). Sólo usa `fetch` y no depende de
 * ninguna capa: cada cliente conserva sus plazos, sus rutas y su clase de error, y las inyecta acá.
 */
import type { CsrfTokenSource } from '../contracts/csrf.ts';

/** Builds the error a client throws for a failed reply; `code` is the API's code when it sent one. */
export type HttpFailure<E extends Error> = (status: number, code: string | undefined, body: unknown) => E;

export const csrfPath = '/api/v1/auth/csrf';

/** The caller's signal joined with a deadline; without a caller signal, just the deadline. */
export function withTimeout(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

/** Code and quota detail of the API's `{ error: { code, quota } }` envelope; each is absent when malformed. */
export function readErrorEnvelope(body: unknown): { code: string | undefined; quota: unknown } {
  const error = (body as { error?: { code?: unknown; quota?: unknown } } | null | undefined)?.error;
  return { code: typeof error?.code === 'string' ? error.code : undefined, quota: error?.quota };
}

export interface JsonRequestOptions<E extends Error> {
  signal: AbortSignal;
  failure: HttpFailure<E>;
  /** Resolve a 204 reply with `undefined` instead of reading a body. */
  allowNoContent?: boolean;
}

/**
 * Sends a request with the same-origin, no-store defaults and returns the parsed JSON body. A body that
 * is not JSON becomes 503 SERVICE_UNAVAILABLE, and a non-2xx reply becomes `failure(status, code, body)`.
 * Network errors and aborts propagate unchanged.
 */
export async function fetchJson<T, E extends Error>(
  fetcher: typeof fetch,
  url: string,
  init: RequestInit,
  { signal, failure, allowNoContent }: JsonRequestOptions<E>,
): Promise<T> {
  const response = await fetcher(url, { ...init, credentials: 'same-origin', cache: 'no-store', signal });
  if (allowNoContent && response.status === 204) return undefined as T;
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw failure(503, 'SERVICE_UNAVAILABLE', undefined);
  }
  if (!response.ok) throw failure(response.status, readErrorEnvelope(body).code, body);
  return body as T;
}

/** Reads a fresh CSRF token from the API; a reply without a token is a 503 SERVICE_UNAVAILABLE. */
export async function fetchCsrfToken<E extends Error>(
  fetcher: typeof fetch,
  options: JsonRequestOptions<E>,
): Promise<string> {
  const reply = await fetchJson<{ csrfToken?: unknown } | null, E>(fetcher, csrfPath, { method: 'GET' }, options);
  if (typeof reply?.csrfToken !== 'string' || !reply.csrfToken) throw options.failure(503, 'SERVICE_UNAVAILABLE', reply);
  return reply.csrfToken;
}

/**
 * Takes the token from a shared source. An abort propagates as is; any other failure becomes the client's
 * own error, keeping the status and code the source reported.
 */
export async function tokenFromSource<E extends Error>(
  source: CsrfTokenSource,
  signal: AbortSignal,
  failure: HttpFailure<E>,
): Promise<string> {
  try {
    return await source.token(signal);
  } catch (error) {
    if (signal.aborted) throw error;
    const { code, status } = (error ?? {}) as { code?: unknown; status?: unknown };
    throw failure(typeof status === 'number' ? status : 503, typeof code === 'string' ? code : undefined, undefined);
  }
}
