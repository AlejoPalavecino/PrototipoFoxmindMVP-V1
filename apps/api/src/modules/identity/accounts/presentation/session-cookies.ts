import type { IdentitySecurityConfiguration as IdentityConfiguration } from '../application/ports.ts';
import { IdentitySecurityError } from '../../domain/security/errors.ts';
import { parseVerifier } from '../../domain/verifier-format.ts';

const timestamp = (value: number): boolean => Number.isSafeInteger(value) && value >= 0;
/**
 * With Secure cookies the name carries the `__Host-` prefix, so the browser accepts it only from a secure
 * origin, with Path=/ and no Domain: a subdomain or a plain-HTTP response cannot plant or overwrite it.
 * Local HTTP keeps the bare name, because a `__Host-` cookie without Secure is rejected.
 */
export function sessionCookieName(config: Pick<IdentityConfiguration, 'secureCookies'>): string {
  return config.secureCookies ? '__Host-foxmind_session' : 'foxmind_session';
}
function cookieScope(config: Pick<IdentityConfiguration, 'secureCookies'>): string {
  return `Path=/; HttpOnly; SameSite=Lax${config.secureCookies ? '; Secure' : ''}`;
}
export function sessionCookie(
  config: Pick<IdentityConfiguration, 'secureCookies'>, raw: unknown, absoluteExpiresAt: number, now: number,
): string {
  const verifier = parseVerifier(raw);
  if (!timestamp(absoluteExpiresAt) || !timestamp(now) || absoluteExpiresAt <= now) {
    throw new IdentitySecurityError('SESSION_INVALID');
  }
  const seconds = Math.min(43200, Math.floor((absoluteExpiresAt - now) / 1000));
  return `${sessionCookieName(config)}=${verifier}; ${cookieScope(config)}; Max-Age=${seconds}`;
}
export function clearSessionCookie(config: Pick<IdentityConfiguration, 'secureCookies'>): string {
  return `${sessionCookieName(config)}=; ${cookieScope(config)}; Max-Age=0`;
}
