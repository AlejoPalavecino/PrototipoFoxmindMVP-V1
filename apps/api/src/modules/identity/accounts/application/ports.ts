import type { AuthenticatedContext, IdentityUserRecord } from '../../sessions/public.ts';

export interface Budget { readonly limit: number; readonly windowSeconds: number }
/** `identifierPerIp` counts one identifier from one address; `identifier` is the wider ceiling for that identifier from any address. */
export interface RateRule { readonly ip: Budget; readonly identifier?: Budget; readonly identifierPerIp?: Budget; readonly session?: Budget; readonly cooldownSeconds?: number }
export type RateAction = 'registration' | 'login' | 'recovery-request' | 'verification-resend' | 'token-redemption' | 'password-change' | 'profile-update' | 'general-identity';
export type RateLimits = Readonly<Record<RateAction, RateRule>>;
export interface IdentitySecurityConfiguration {
  readonly origin: string; readonly secureCookies: boolean; readonly trustedProxyCidrs: readonly string[];
  readonly rateLimits: RateLimits;
  /** Client address for per-IP limits: the proxy-signed address when valid, otherwise the socket address. */
  clientAddress(request: { readonly socket: { readonly remoteAddress?: string }; readonly headers: Readonly<Record<string, string | string[] | undefined>> }): string | undefined;
  assertOrigin(origin: unknown): void;
  csrfToken(sessionVerifier: unknown): string;
  validateCsrf(sessionVerifier: unknown, submitted: unknown): boolean;
  abuseDigest(action: RateAction, identifier: string): string;
}
export interface IdentityApplicationConfiguration { readonly security: IdentitySecurityConfiguration }
export interface AdmissionBucket { readonly action: RateAction; readonly namespace: 'ip' | 'identifier' | 'identifier-ip' | 'session'; readonly subject: string; readonly budget: Budget }
export interface PasswordHasher { hash(password: string): Promise<string>; verify(password: string, hash: string): Promise<boolean>; dummyCheck(password: string): Promise<boolean> }
export type AccountTokenPurpose = 'EMAIL_VERIFICATION' | 'PASSWORD_RESET' | 'ACCOUNT_DELETION_CANCEL';
export interface TokenCodec { generateVerifier(): string; randomUUID(): string; sessionTokenDigest(raw: unknown): string; accountTokenDigest(purpose: AccountTokenPurpose, raw: unknown): string }
export interface AccountTokenRecord { id: string; user_id: string; purpose: AccountTokenPurpose; token_hash: string; created_at: Date; expires_at: Date; consumed_at: Date | null; invalidated_at: Date | null }
export interface IdentitySessionRecord { id: string; user_id: string; token_hash: string; created_at: Date; last_seen_at: Date; expires_at: Date; revoked_at: Date | null }
type UserKey = { id: string } | { email_normalized: string };
type TokenKey = { id: string } | { token_hash: string };
type UserChange = Partial<Pick<IdentityUserRecord, 'first_name' | 'last_name' | 'avatar_key' | 'password_hash' | 'email_verified_at'>>;
/** Operations available inside the exact transaction admitted by the store. No driver or SQL capabilities escape. */
export interface IdentityTransactionPort {
  readonly user: {
    findUnique(input: { where: UserKey }): Promise<IdentityUserRecord | null>;
    update(input: { where: { id: string }; data: UserChange }): Promise<IdentityUserRecord>;
  };
  readonly session: {
    findUniqueOrThrow(input: { where: { id: string } }): Promise<IdentitySessionRecord>;
    update(input: { where: { id: string }; data: Partial<Pick<IdentitySessionRecord, 'revoked_at' | 'last_seen_at'>> }): Promise<unknown>;
    updateMany(input: { where: { user_id: string; revoked_at: null }; data: { revoked_at: Date } }): Promise<unknown>;
    create(input: { data: Pick<IdentitySessionRecord, 'user_id' | 'token_hash' | 'created_at' | 'last_seen_at' | 'expires_at'> }): Promise<unknown>;
  };
  readonly accountToken: {
    findUnique(input: { where: TokenKey }): Promise<AccountTokenRecord | null>;
    findFirst(input: { where: { user_id: string; purpose: AccountTokenPurpose }; orderBy: { created_at: 'desc' } }): Promise<AccountTokenRecord | null>;
    findMany(input: { where: { user_id: string; purpose: AccountTokenPurpose; consumed_at: null; invalidated_at: null }; orderBy: { id: 'asc' } }): Promise<AccountTokenRecord[]>;
    create(input: { data: Pick<AccountTokenRecord, 'id' | 'user_id' | 'purpose' | 'token_hash' | 'created_at' | 'expires_at'> }): Promise<unknown>;
    update(input: { where: { id: string }; data: { invalidated_at: Date } }): Promise<unknown>;
  };
}
export interface IdentityStorePort {
  transaction<T>(run: (tx: IdentityTransactionPort) => Promise<T>): Promise<T>;
  now(tx: IdentityTransactionPort): Promise<Date>;
  canonicalEmail(email: string): Promise<string>;
  findUser(canonical: string): Promise<IdentityUserRecord | null>;
  lockUsers(tx: IdentityTransactionPort, ids: readonly string[]): Promise<void>;
  authenticate(verifier: string): Promise<AuthenticatedContext | null>;
  activeInTransaction(tx: IdentityTransactionPort, context: AuthenticatedContext): Promise<boolean>;
  admit(config: IdentitySecurityConfiguration, buckets: readonly AdmissionBucket[]): Promise<void>;
  insertRegistration(tx: IdentityTransactionPort, input: { userId: string; email: string; canonical: string; firstName: string; lastName: string; hash: string; accountRole: 'teacher' | 'student' }): Promise<{ id: string }[]>;
  consumeToken(tx: IdentityTransactionPort, snapshot: AccountTokenRecord, digest: string, purpose: AccountTokenPurpose): Promise<{ id: string }[]>;
  recoveryMarker(tx: IdentityTransactionPort, id: string, action: string, key: string): Promise<{ last_requested_at: Date; request_count: number }>;
  acceptRecovery(tx: IdentityTransactionPort, now: Date, action: string, key: string): Promise<number>;
  /** Clears the account's per-identifier attempt buckets; only after proof of ownership, in the caller's transaction. */
  /** Also clears the identifier+address bucket of `ip`; other addresses keep theirs until their window ends. */
  releaseIdentifierBuckets(tx: IdentityTransactionPort, config: IdentitySecurityConfiguration, actions: readonly RateAction[], canonical: string, ip: string): Promise<void>;
  deletionState(tx: IdentityTransactionPort, userId: string): Promise<{ requestedAt: Date | null; deletedAt: Date | null }>;
  markDeletionRequested(tx: IdentityTransactionPort, userId: string): Promise<Date | null>;
  cancelDeletion(tx: IdentityTransactionPort, userId: string): Promise<boolean>;
}
/**
 * Account deletion (S8, C), behind a flag that starts disabled. `prepare` runs under the user lock in the request
 * transaction: for a teacher it rejects active classrooms with members and archives the empty active ones.
 */
export interface AccountDeletionPorts {
  readonly enabled: boolean;
  prepare(tx: IdentityTransactionPort, user: { readonly id: string; readonly accountRole: string }): Promise<'READY' | 'BLOCKED'>;
}
export interface AccountMailInput { jobId: string; tokenId: string; userId: string; purpose: AccountTokenPurpose; expiresAt: string; rawToken: string }
export interface AccountMailOutbox {
  enqueue(tx: IdentityTransactionPort, input: AccountMailInput): Promise<void>;
  cancel(tx: IdentityTransactionPort, tokenId: string): Promise<void>;
}
export type ValidateMailbox = (input: unknown) => string;
export interface IdentityApplicationDependencies {
  readonly tokens: TokenCodec;
  readonly mailOutbox: AccountMailOutbox;
  readonly validateMailbox: ValidateMailbox;
  readonly accountDeletion?: AccountDeletionPorts;
}
