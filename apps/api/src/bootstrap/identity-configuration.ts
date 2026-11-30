import { readIdentityConfiguration, type IdentityConfiguration } from '../modules/identity/accounts/infrastructure/security/configuration.ts';
import { loadOutboxKeyring, type OutboxKeyring } from '../modules/identity/mail-delivery/infrastructure/outbox/crypto.ts';
import { readMailConfiguration, type MailConfiguration } from '../modules/identity/mail-delivery/infrastructure/mail/configuration.ts';

export interface IdentityRuntimeConfiguration {
  readonly security: IdentityConfiguration;
  readonly outbox: OutboxKeyring;
  readonly mail: MailConfiguration;
  /** Account deletion (S8, C) stays disabled until a legal review; `ACCOUNT_DELETION_ENABLED=true` turns it on. */
  readonly accountDeletion: { readonly enabled: boolean };
}
export function readIdentityRuntimeConfiguration(env: Readonly<Record<string, string | undefined>>): IdentityRuntimeConfiguration {
  const security = readIdentityConfiguration(env, '127.0.0.1');
  // Proxy-chain parsing is not implemented in D1. Reject opt-in rather than imply trust.
  if (security.trustedProxyCidrs.length) throw new Error('Identity configuration unavailable.');
  const flag = env.ACCOUNT_DELETION_ENABLED;
  if (flag !== undefined && flag !== 'true' && flag !== 'false') throw new Error('Identity configuration unavailable.');
  return Object.freeze({ security, outbox: loadOutboxKeyring(env), mail: readMailConfiguration(env),
    accountDeletion: Object.freeze({ enabled: flag === 'true' }) });
}
