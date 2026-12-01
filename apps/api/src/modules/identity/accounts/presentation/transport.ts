import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { clearSessionCookie, sessionCookie, sessionCookieName } from './session-cookies.ts';
import type { IdentitySecurityConfiguration } from '../application/ports.ts';
import { parseVerifier } from '../../domain/verifier-format.ts';
import { validateBodyShape } from '../../domain/security/inputs.ts';
import { IDENTITY_POLICY } from '../../domain/session-policy.ts';
import { IdentityHttpError, publicIdentityError } from '../../domain/errors.ts';
import { IdentityRuntime, publicUser } from '../application/runtime.ts';
import { sendJson } from '../../../../platform/http/json-response.ts';
import { JsonBodyError, readJsonBody, type JsonBodyPolicy } from '../../../../platform/http/json-body.ts';

const implemented = new Set(['GET /auth/session', 'GET /auth/csrf', 'POST /auth/login', 'POST /auth/logout', 'POST /auth/register', 'GET /account', 'PATCH /account',
  'POST /auth/email-verification/confirm', 'POST /auth/email-verification/resend',
  'POST /auth/password-recovery/request', 'POST /auth/password-recovery/confirm', 'POST /account/password']);
// Account deletion (S8, C): these routes exist only while the flag is on; otherwise the request falls through to 404.
const deletionRoutes = new Set(['POST /account/deletion', 'POST /auth/account-deletion/cancel']);
/** Reads only the session cookie name of this configuration: with Secure cookies an unprefixed one is ignored. */
export function readSessionCookie(header: string | undefined, config: Pick<IdentitySecurityConfiguration, 'secureCookies'>):
  { present: boolean; verifier: string | null } {
  const prefix = `${sessionCookieName(config)}=`;
  const values = (header ?? '').split(';').map(part => part.trim()).filter(part => part.startsWith(prefix));
  if (!values.length) return { present: false, verifier: null };
  if (values.length !== 1) return { present: true, verifier: null };
  try { return { present: true, verifier: parseVerifier(values[0].slice(prefix.length)) }; }
  catch { return { present: true, verifier: null }; }
}
/** Read actual bytes with a bounded buffer; do not trust Content-Length or destroy the response socket on overflow. */
export function readIdentityJson(request: IncomingMessage): Promise<unknown> {
  const type = request.headers['content-type'];
  const hasBody = request.headers['transfer-encoding'] !== undefined || Number(request.headers['content-length'] ?? 0) > 0;
  if ((type !== undefined && !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(type))
    || (hasBody && type === undefined) || request.headers['content-encoding'] !== undefined) {
    request.resume(); return Promise.reject(new IdentityHttpError('MEDIA_TYPE_UNSUPPORTED'));
  }
  return readJsonBody(request, IDENTITY_BODY).catch((error: unknown) => {
    const failure = error instanceof JsonBodyError ? error.failure : 'aborted';
    throw new IdentityHttpError(failure === 'too-large' ? 'REQUEST_TOO_LARGE' : failure === 'malformed' ? 'VALIDATION_ERROR' : 'SERVICE_UNAVAILABLE');
  });
}
const IDENTITY_BODY: JsonBodyPolicy = { limit: IDENTITY_POLICY.bodyLimitBytes, mediaType: null, rejectEncoding: false,
  drainRejectedMediaType: false, strictUtf8: true, timeoutMs: null, afterFailure: 'resume', empty: { value: {} } };
const json = (response: ServerResponse, status: number, body?: unknown): void => sendJson(response, status, body);
/** Registered before Nest's ordinary parser. Only implemented method/path pairs intercept traffic. */
export function installIdentityTransport(app: INestApplication, runtime: IdentityRuntime): void {
  app.use((request: IncomingMessage, response: ServerResponse, next: () => void) => {
    const path = request.url?.split('?')[0];
    if (!path?.startsWith('/api/v1')) { next(); return; }
    const route = `${request.method} ${path.slice('/api/v1'.length)}`;
    if (!implemented.has(route) && !(deletionRoutes.has(route) && runtime.accountDeletionEnabled)) { next(); return; }
    const requestId = randomUUID();
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Request-Id', requestId);
    void (async () => {
      const config = runtime.configuration.security;
      const cookie = readSessionCookie(request.headers.cookie, config);
      const context = cookie.verifier ? await runtime.authenticateVerifier(cookie.verifier) : null;
      if (cookie.present && !context) response.setHeader('Set-Cookie', clearSessionCookie(config));
      const ip = config.clientAddress(request);
      if (!ip) throw new IdentityHttpError('SERVICE_UNAVAILABLE');
      await runtime.generalAdmission(ip, context);
      if (request.method === 'POST' || request.method === 'PATCH') {
        config.assertOrigin(request.headers.origin);
        // Authenticate persisted active state FIRST; HMAC alone must never grant authorization.
        if (context && !config.validateCsrf(context.verifier, request.headers['x-csrf-token'])) throw new IdentityHttpError('CSRF_INVALID');
        const body = await readIdentityJson(request);
        if (route === 'POST /auth/login') {
          const result = await runtime.login(body, ip, context);
          response.setHeader('Set-Cookie', sessionCookie(config, result.verifier, result.expiresAt.getTime(), Math.max(Date.now(), result.now.getTime())));
          json(response, 200, result.state);
        } else if (route === 'POST /auth/register') {
          await runtime.register(body, ip);
          json(response, 202, { status: 'accepted' });
        } else if (route === 'POST /auth/email-verification/confirm') {
          const rotation = await runtime.confirmEmailVerification(body, ip, context);
          if (rotation) response.setHeader('Set-Cookie', sessionCookie(config, rotation.verifier, rotation.expiresAt.getTime(), Math.max(Date.now(), rotation.now.getTime())));
          json(response, 200, { status: 'verified' });
        } else if (route === 'POST /auth/email-verification/resend') {
          await runtime.resendEmailVerification(body, ip, context);
          json(response, 202, { status: 'accepted' });
        } else if (route === 'POST /auth/password-recovery/request') {
          await runtime.requestPasswordRecovery(body, ip);
          json(response, 202, { status: 'accepted' });
        } else if (route === 'POST /auth/password-recovery/confirm') {
          await runtime.confirmPasswordRecovery(body, ip, context);
          response.setHeader('Set-Cookie', clearSessionCookie(config));
          json(response, 204);
        } else if (route === 'POST /account/password') {
          const rotation = await runtime.changePassword(body, ip, context);
          response.setHeader('Set-Cookie', sessionCookie(config, rotation.verifier, rotation.expiresAt.getTime(), Math.max(Date.now(), rotation.now.getTime())));
          json(response, 204);
        } else if (route === 'POST /account/deletion') {
          const scheduled = await runtime.requestAccountDeletion(body, ip, context);
          response.setHeader('Set-Cookie', clearSessionCookie(config));
          json(response, 202, { status: 'scheduled', deleteAfter: scheduled.deleteAfter.toISOString() });
        } else if (route === 'POST /auth/account-deletion/cancel') {
          await runtime.cancelAccountDeletion(body, ip);
          json(response, 200, { status: 'cancelled' });
        } else if (route === 'PATCH /account') {
          json(response, 200, await runtime.profile(context, ip, body));
        } else {
          validateBodyShape(body, []);
          await runtime.logout(context);
          response.setHeader('Set-Cookie', clearSessionCookie(config));
          json(response, 204);
        }
      } else if (route === 'GET /account') {
        json(response, 200, await runtime.profile(context, ip));
      } else if (route === 'GET /auth/session') {
        json(response, 200, context ? { authenticated: true, user: publicUser(context.user) } : { authenticated: false });
      } else {
        if (!context) throw new IdentityHttpError('AUTH_REQUIRED');
        json(response, 200, { csrfToken: config.csrfToken(context.verifier) });
      }
    })().catch(error => {
      request.resume();
      const safe = publicIdentityError(error);
      if (safe.retryAfter) response.setHeader('Retry-After', String(safe.retryAfter));
      json(response, safe.status, { error: { code: safe.code, requestId } });
    });
  });
}
