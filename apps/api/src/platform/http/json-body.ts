import type { IncomingMessage } from 'node:http';

/**
 * The one bounded JSON body reader of the API (D3 of the 2026-11-26 audit). Each transport keeps its own policy and
 * maps the failure to its own error, so the reader decides how bytes are read and the caller decides what it means.
 *
 * - `media-type`: the Content-Type (or a Content-Encoding, when rejected) is not accepted; checked before reading.
 * - `too-large`: more than `limit` bytes arrived; the rest of the body is drained or paused, never buffered.
 * - `aborted`: the client went away or the stream failed.
 * - `timeout`: the whole body did not arrive within `timeoutMs`.
 * - `malformed`: the bytes are not JSON (or not UTF-8, with `strictUtf8`).
 */
export type JsonBodyFailure = 'media-type' | 'too-large' | 'aborted' | 'timeout' | 'malformed';

export class JsonBodyError extends Error {
  constructor(readonly failure: JsonBodyFailure) {
    super(failure);
  }
}

export interface JsonBodyPolicy {
  readonly limit: number;
  /** Accepted Content-Type; `null` when the caller checked it already. */
  readonly mediaType: RegExp | null;
  readonly rejectEncoding: boolean;
  /** Drain the rest of the request after a media-type rejection. */
  readonly drainRejectedMediaType: boolean;
  readonly strictUtf8: boolean;
  readonly timeoutMs: number | null;
  /** After a failure while reading: `resume` drains what is left, `pause` stops reading it. */
  readonly afterFailure: 'resume' | 'pause';
  /** Value of an empty body; without it an empty body is `malformed`. */
  readonly empty?: { readonly value: unknown };
  /** Runs when the last byte arrived, before parsing. */
  readonly onEnd?: () => void;
}

export function readJsonBody(request: IncomingMessage, policy: JsonBodyPolicy): Promise<unknown> {
  if ((policy.mediaType && !policy.mediaType.test(request.headers['content-type'] ?? ''))
    || (policy.rejectEncoding && request.headers['content-encoding'] !== undefined)) {
    if (policy.drainRejectedMediaType) request.resume();
    return Promise.reject(new JsonBodyError('media-type'));
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0, settled = false;
    const finish = (failure?: JsonBodyFailure) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      request.off('data', data); request.off('end', end); request.off('aborted', abort); request.off('error', abort);
      if (failure) {
        if (policy.afterFailure === 'resume') request.resume(); else request.pause();
        reject(new JsonBodyError(failure));
        return;
      }
      const bytes = Buffer.concat(chunks, size);
      if (!bytes.length && policy.empty) { resolve(policy.empty.value); return; }
      try { resolve(JSON.parse(policy.strictUtf8 ? new TextDecoder('utf-8', { fatal: true }).decode(bytes) : bytes.toString('utf8'))); }
      catch { reject(new JsonBodyError('malformed')); }
    };
    const data = (chunk: Buffer) => {
      size += chunk.length;
      if (size > policy.limit) finish('too-large'); else chunks.push(chunk);
    };
    const end = () => { policy.onEnd?.(); finish(); };
    const abort = () => finish('aborted');
    const timer = policy.timeoutMs === null ? null : setTimeout(() => finish('timeout'), policy.timeoutMs);
    request.on('data', data); request.once('end', end); request.once('aborted', abort); request.once('error', abort);
  });
}
