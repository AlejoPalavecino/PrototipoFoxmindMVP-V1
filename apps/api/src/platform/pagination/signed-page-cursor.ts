import { createHmac, timingSafeEqual } from 'node:crypto';

export type CursorNamespace = 'wall-cursor-v1:' | 'notification-cursor-v1:' | 'search-cursor-v1:'
  | 'home-cursor-v1:' | 'agenda-cursor-v1:' | 'classrooms-cursor-v1:' | 'activities-cursor-v1:';
function mac(key: Buffer, namespace: CursorNamespace, body: string): Buffer {
  return createHmac('sha256', key).update(namespace).update(body).digest();
}
export function signPageCursor(key: Buffer, namespace: CursorNamespace, value: unknown): string {
  const body = Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${body}.${mac(key, namespace, body).toString('base64url')}`;
}
export function readPageCursor(key: Buffer, namespace: CursorNamespace, token: string, fail: (code: 'INVALID_INPUT') => never): unknown {
  if (typeof token !== 'string' || token.length > 2048 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) return fail('INVALID_INPUT');
  const [body, signature] = token.split('.') as [string, string];
  const decodedBody = Buffer.from(body, 'base64url'), supplied = Buffer.from(signature, 'base64url');
  if (decodedBody.toString('base64url') !== body || supplied.toString('base64url') !== signature || supplied.length !== 32)
    return fail('INVALID_INPUT');
  if (!timingSafeEqual(supplied, mac(key, namespace, body))) return fail('INVALID_INPUT');
  return JSON.parse(decodedBody.toString());
}
/** P4: a signer that keeps its key inside the closure, so the configuration that holds it never exposes the key. */
export interface PageCursorSigner {
  sign(namespace: CursorNamespace, value: unknown): string;
  read(namespace: CursorNamespace, token: string, fail: (code: 'INVALID_INPUT') => never): unknown;
}
export function pageCursorSigner(key: Buffer): PageCursorSigner {
  const own = Buffer.from(key);
  return Object.freeze({
    sign: (namespace: CursorNamespace, value: unknown) => signPageCursor(own, namespace, value),
    read: (namespace: CursorNamespace, token: string, fail: (code: 'INVALID_INPUT') => never) => readPageCursor(own, namespace, token, fail),
  });
}
/** P4: a list cursor codec bound to one key and namespace; an invalid token is rejected with the caller's error. */
/**
 * P4: a list cursor codec bound to one key and namespace; an invalid token is rejected with the caller's error. The key is
 * read on the first cursor, so a runtime composed without one (tests) builds fine and fails only if it pages.
 */
export function namespacedPageCursors(key: () => Buffer, namespace: CursorNamespace, fail: (code: 'INVALID_INPUT') => never) {
  let signer: PageCursorSigner | undefined;
  const bound = () => (signer ??= pageCursorSigner(key()));
  return Object.freeze({ sign: (value: unknown) => bound().sign(namespace, value), read: (token: string) => bound().read(namespace, token, fail) });
}
