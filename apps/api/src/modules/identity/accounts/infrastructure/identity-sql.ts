import type { Prisma } from '../../../../../../../.generated/prisma/client.ts';
import type { AccountTokensRow, SessionsRow, UsersRow } from '../../../../platform/database/rows.generated.ts';
import type { AccountTokenRecord, IdentitySessionRecord, IdentityTransactionPort, UserChange } from '../application/ports.ts';
import type { IdentityUserRecord } from '../../sessions/public.ts';
import { sqlTransaction } from '../../../../../../../src/core/contracts/sql.ts';

/**
 * Identity's transaction port in SQL (D5 of the 2026-11-26 audit), over the generated row types: a renamed or dropped
 * column breaks these mappings at compile time, and tests/sql-prepare-database.test.mjs prepares the statements.
 */
type Tx = Pick<Prisma.TransactionClient, '$queryRawUnsafe'>;
type UserRow = Pick<UsersRow, 'id' | 'email' | 'email_normalized' | 'account_role' | 'first_name' | 'last_name' | 'avatar_key'
  | 'accessibility' | 'password_hash' | 'email_verified_at' | 'created_at' | 'updated_at'>;
type SessionRow = Pick<SessionsRow, 'id' | 'user_id' | 'token_hash' | 'created_at' | 'last_seen_at' | 'expires_at' | 'revoked_at'>;
type TokenRow = Pick<AccountTokensRow, 'id' | 'user_id' | 'purpose' | 'token_hash' | 'created_at' | 'expires_at' | 'consumed_at' | 'invalidated_at'>;
const user = (row: UserRow): IdentityUserRecord => ({ ...row, accessibility: row.accessibility as IdentityUserRecord['accessibility'] });
const session = (row: SessionRow): IdentitySessionRecord => ({ ...row });
const token = (row: TokenRow): AccountTokenRecord => ({ ...row });

const USER = 'id,email,email_normalized,account_role,first_name,last_name,avatar_key,accessibility,password_hash,email_verified_at,created_at,updated_at';
const SESSION = 'id,user_id,token_hash,created_at,last_seen_at,expires_at,revoked_at';
const TOKEN = 'id,user_id,purpose,token_hash,created_at,expires_at,consumed_at,invalidated_at';
const CHANGEABLE = ['first_name', 'last_name', 'avatar_key', 'accessibility', 'password_hash', 'email_verified_at'] as const satisfies readonly (keyof UsersRow)[];

export function identityTransaction(tx: Tx): IdentityTransactionPort {
  const db = sqlTransaction(tx);
  return {
    async userById(id) {
      const [row] = await db.query<UserRow>(`SELECT ${USER} FROM users WHERE id=$1::uuid`, id);
      return row ? user(row) : null;
    },
    async userByEmail(canonical) {
      const [row] = await db.query<UserRow>(`SELECT ${USER} FROM users WHERE email_normalized=$1`, canonical);
      return row ? user(row) : null;
    },
    async updateUser(id, change: UserChange) {
      const columns = CHANGEABLE.filter(column => Object.hasOwn(change, column));
      const values = columns.map(column => change[column]);
      const [row] = await db.query<UserRow>(`UPDATE users SET
        first_name=CASE WHEN $2 THEN $3 ELSE first_name END, last_name=CASE WHEN $4 THEN $5 ELSE last_name END,
        avatar_key=CASE WHEN $6 THEN $7 ELSE avatar_key END, accessibility=CASE WHEN $8 THEN $9::jsonb ELSE accessibility END,
        password_hash=CASE WHEN $10 THEN $11 ELSE password_hash END,
        email_verified_at=CASE WHEN $12 THEN $13::timestamptz ELSE email_verified_at END, updated_at=clock_timestamp()
        WHERE id=$1::uuid RETURNING ${USER}`, id,
      ...CHANGEABLE.flatMap(column => [columns.includes(column), columns.includes(column) ? values[columns.indexOf(column)] : null]));
      if (!row) throw new Error('Identity user unavailable.');
      return user(row);
    },
    async sessionById(id) {
      const [row] = await db.query<SessionRow>(`SELECT ${SESSION} FROM sessions WHERE id=$1::uuid`, id);
      return row ? session(row) : null;
    },
    async createSession(data) {
      await db.query(`INSERT INTO sessions(id,updated_at,user_id,token_hash,created_at,last_seen_at,expires_at)
        VALUES(gen_random_uuid(),clock_timestamp(),$1::uuid,$2,$3,$4,$5)`, data.user_id, data.token_hash, data.created_at, data.last_seen_at, data.expires_at);
    },
    async revokeSession(id, at) { await db.query('UPDATE sessions SET revoked_at=$2,updated_at=clock_timestamp() WHERE id=$1::uuid', id, at); },
    async touchSession(id, at) { await db.query('UPDATE sessions SET last_seen_at=$2,updated_at=clock_timestamp() WHERE id=$1::uuid', id, at); },
    async revokeUserSessions(userId, at) {
      await db.query('UPDATE sessions SET revoked_at=$2,updated_at=clock_timestamp() WHERE user_id=$1::uuid AND revoked_at IS NULL', userId, at);
    },
    async tokenByHash(tokenHash) {
      const [row] = await db.query<TokenRow>(`SELECT ${TOKEN} FROM account_tokens WHERE token_hash=$1`, tokenHash);
      return row ? token(row) : null;
    },
    async latestToken(userId, purpose) {
      const [row] = await db.query<TokenRow>(`SELECT ${TOKEN} FROM account_tokens WHERE user_id=$1::uuid AND purpose=$2::"TokenPurpose"
        ORDER BY created_at DESC LIMIT 1`, userId, purpose);
      return row ? token(row) : null;
    },
    async openTokens(userId, purpose) {
      return (await db.query<TokenRow>(`SELECT ${TOKEN} FROM account_tokens WHERE user_id=$1::uuid AND purpose=$2::"TokenPurpose"
        AND consumed_at IS NULL AND invalidated_at IS NULL ORDER BY id`, userId, purpose)).map(token);
    },
    async createToken(data) {
      await db.query(`INSERT INTO account_tokens(id,updated_at,user_id,purpose,token_hash,created_at,expires_at)
        VALUES($1::uuid,clock_timestamp(),$2::uuid,$3::"TokenPurpose",$4,$5,$6)`, data.id, data.user_id, data.purpose, data.token_hash, data.created_at, data.expires_at);
    },
    async invalidateToken(id, at) { await db.query('UPDATE account_tokens SET invalidated_at=$2,updated_at=clock_timestamp() WHERE id=$1::uuid', id, at); },
  };
}
