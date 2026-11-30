import { randomUUID } from 'node:crypto';
import { IdentityRuntime as ApplicationRuntime, type IdentityRuntimePorts } from '../modules/identity/accounts/application/runtime.ts';
import { IdentityMailLifecycle } from './identity-mail-lifecycle.ts';
import { IdentityControlsPurge } from './identity-controls-purge.ts';
import { purgeDeletedFoxyConversations } from '../modules/foxy/conversations/infrastructure/conversation-retention.ts';
import { eraseDueAccounts } from '../modules/identity/accounts/infrastructure/account-erasure.ts';
import { classroomsErasureStep } from '../modules/classrooms/memberships/infrastructure/account-deletion.ts';
import { studyErasureStep } from '../modules/study/folders/infrastructure/account-erasure.ts';
import { agendaErasureStep } from '../modules/agenda/events/infrastructure/account-erasure.ts';
import { communicationErasureStep } from '../modules/communication/wall/infrastructure/account-erasure.ts';
import { foxyErasureStep } from '../modules/foxy/conversations/infrastructure/account-erasure.ts';
import { createIdentityStoreAdapter } from '../modules/identity/accounts/infrastructure/store-adapter.ts';
import type { IdentityStore } from '../modules/identity/accounts/infrastructure/persistence.ts';
import type { IdentityRuntimeConfiguration } from './identity-configuration.ts';
import { enqueueAccountMail, cancelAccountMailForToken } from '../modules/identity/mail-delivery/infrastructure/outbox/repository.ts';
import { generateVerifier, sessionTokenDigest, accountTokenDigest } from '../modules/identity/accounts/infrastructure/security/verifiers.ts';
import type { PasswordService } from '../modules/identity/accounts/infrastructure/security/passwords.ts';
import { validateMailbox } from '../modules/identity/mail-delivery/infrastructure/mail/mailbox.ts';
import { prepareClassroomsForAccountDeletion } from '../modules/classrooms/memberships/infrastructure/account-deletion.ts';

/** Compatibility constructor and explicit host composition; all account decisions live in application. */
export class IdentityRuntime extends ApplicationRuntime {
  private readonly mail: IdentityMailLifecycle;
  private readonly purge: IdentityControlsPurge;
  constructor(readonly configuration: IdentityRuntimeConfiguration, store: IdentityStore,
    passwords: PasswordService, ports: IdentityRuntimePorts = {}) {
    const adapter = createIdentityStoreAdapter(store);
    super(configuration, adapter.store, passwords, {
      tokens: { randomUUID, generateVerifier, sessionTokenDigest, accountTokenDigest },
      validateMailbox,
      mailOutbox: {
        async enqueue(tx, input) { await enqueueAccountMail(adapter.transactionOf(tx), configuration.outbox, input); },
        async cancel(tx, tokenId) { await cancelAccountMailForToken(adapter.transactionOf(tx), tokenId); },
      },
      accountDeletion: {
        enabled: configuration.accountDeletion?.enabled === true,
        prepare(tx, user) {
          const raw = adapter.transactionOf(tx);
          return prepareClassroomsForAccountDeletion({ query: <T>(sql: string, ...values: unknown[]) => raw.$queryRawUnsafe<T[]>(sql, ...values) }, user);
        },
      },
    }, ports);
    this.mail = new IdentityMailLifecycle(configuration, store);
    const transaction = <T>(work: (tx: { query<R>(sql: string, ...values: unknown[]): Promise<R[]> }) => Promise<T>) =>
      store.database.$transaction(raw => work({ query: <R>(sql: string, ...values: unknown[]) => raw.$queryRawUnsafe<R[]>(sql, ...values) }),
        { maxWait: 1500, timeout: 10000 });
    this.purge = new IdentityControlsPurge(store, configuration.security,
      { steps: [
        // Account erasure runs whether or not the request flag is on: a request already made is honoured. It goes
        // before the Foxy purge so an erased account's conversations leave on the same pass.
        limit => eraseDueAccounts(transaction, [classroomsErasureStep, studyErasureStep, agendaErasureStep, communicationErasureStep, foxyErasureStep], limit),
        limit => purgeDeletedFoxyConversations(transaction, limit),
      ] });
  }
  onApplicationBootstrap(): void { this.mail.start(); this.purge.start(); }
  stopMail(): Promise<void> { return this.mail.stop(); }
  shutdownMail(): Promise<void> { return this.mail.close(); }
  async onModuleDestroy(): Promise<void> { await this.purge.stop(); await this.shutdownMail(); }
}
export { publicUser, type IdentityRuntimePorts } from '../modules/identity/accounts/application/runtime.ts';
