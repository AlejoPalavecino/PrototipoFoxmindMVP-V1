import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { readIdentityConfiguration } from '../apps/api/src/modules/identity/accounts/infrastructure/security/configuration.ts';
import { nextCursor, readCursor } from '../apps/api/src/modules/home/dashboard/infrastructure/cursor.ts';
import { pageItems } from '../apps/api/src/modules/agenda/events/application/pagination.ts';
import { signedAgendaCursors } from '../apps/api/src/modules/agenda/events/infrastructure/page-cursor.ts';

// P4 of the 2026-12-13 audit: Home and Agenda cursors are signed with a key of the configuration, so a cursor still
// works after a restart or on another instance, and a client cannot forge or edit one.
const env = { APP_ORIGIN: 'http://127.0.0.1:3000', AUTH_LOCAL_HTTP: 'true',
  AUTH_CSRF_HMAC_KEY: randomBytes(32).toString('base64url'), AUTH_ABUSE_HMAC_KEY: randomBytes(32).toString('base64url') };
const code = error => error?.code;

const signer = source => readIdentityConfiguration(source, '127.0.0.1').pageCursors;
const otherEnv = () => ({ ...env, AUTH_ABUSE_HMAC_KEY: randomBytes(32).toString('base64url') });

test('the page cursor signer is stable for one configuration, differs between configurations and never exposes its key', () => {
  const config = readIdentityConfiguration(env, '127.0.0.1');
  const token = config.pageCursors.sign('home-cursor-v1:', ['x']);
  const fail = () => { throw Object.assign(new Error('invalid'), { code: 'INVALID_INPUT' }); };
  assert.deepEqual(signer({ ...env }).read('home-cursor-v1:', token, fail), ['x'], 'a restart reads the same cursor');
  assert.throws(() => signer(otherEnv()).read('home-cursor-v1:', token, fail), e => code(e) === 'INVALID_INPUT');
  assert.throws(() => config.pageCursors.read('agenda-cursor-v1:', token, fail), e => code(e) === 'INVALID_INPUT', 'namespaces do not mix');
  assert.ok(Object.isFrozen(config.pageCursors) && !Object.values(config.pageCursors).some(Buffer.isBuffer));
  assert.ok(!JSON.stringify(config).includes(env.AUTH_ABUSE_HMAC_KEY));
});

test('a Home cursor signed with the configured signer is read by another process with the same configuration, and only by it', () => {
  const actor = { userId: randomUUID(), now: '2026-12-14T12:00:00.000Z' };
  const query = { module: 'feedback', timeZone: 'UTC', cursor: null };
  const cursor = nextCursor(actor, query, '2026-12-01|x', signer(env));
  assert.equal(readCursor(actor, { ...query, cursor }, signer({ ...env })), '2026-12-01|x');
  assert.throws(() => readCursor(actor, { ...query, cursor }, signer(otherEnv())), e => code(e) === 'INVALID_INPUT');
  assert.throws(() => readCursor(actor, { ...query, cursor }), e => code(e) === 'INVALID_INPUT', 'the process signer does not read it');
  assert.throws(() => readCursor({ ...actor, userId: randomUUID() }, { ...query, cursor }, signer(env)), e => code(e) === 'INVALID_INPUT');
  const signature = cursor.split('.')[1];
  const edited = Buffer.from(JSON.stringify([actor.userId, 'feedback', 'UTC', 'desc', '9999'])).toString('base64url');
  assert.throws(() => readCursor(actor, { ...query, cursor: `${edited}.${signature}` }, signer(env)), e => code(e) === 'INVALID_INPUT');
});

test('an Agenda cursor is signed: it pages with the configured signer and an unsigned or edited one is rejected', () => {
  const codec = signedAgendaCursors(signer(env)), owner = randomUUID();
  const range = { startDate: '2026-12-01', endDateExclusive: '2027-01-01', timeZone: 'UTC' };
  const items = () => Array.from({ length: 201 }, (_, index) => ({ kind: 'ACADEMIC_DEADLINE', id: `id-${String(index).padStart(3, '0')}`,
    deadlineAt: '2026-12-10T12:00:00.000Z' }));
  const first = pageItems(items(), range, owner, null, codec);
  assert.equal(first.items.length, 200);
  assert.match(first.nextCursor, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/u);
  const second = pageItems(items(), range, owner, first.nextCursor, signedAgendaCursors(signer({ ...env })));
  assert.deepEqual(second.items.map(item => item.id), ['id-200']);
  assert.equal(second.nextCursor, null);
  const unsigned = first.nextCursor.split('.')[0];
  assert.throws(() => pageItems(items(), range, owner, unsigned, codec), e => code(e) === 'INVALID_INPUT');
  assert.throws(() => pageItems(items(), range, owner, first.nextCursor, signedAgendaCursors(signer(otherEnv()))), e => code(e) === 'INVALID_INPUT');
  assert.throws(() => pageItems(items(), range, randomUUID(), first.nextCursor, codec), e => code(e) === 'INVALID_INPUT');
});
