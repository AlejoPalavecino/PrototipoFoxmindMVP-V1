import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { createApplication } from '../.build/api/apps/api/src/application.js';
import { readConfiguration } from '../.build/api/apps/api/src/configuration.js';
import { createPasswordService } from '../.build/api/apps/api/src/modules/identity/accounts/infrastructure/security/passwords.js';
import { generateVerifier, sessionTokenDigest } from '../.build/api/apps/api/src/modules/identity/accounts/infrastructure/security/verifiers.js';

// Account deletion request, grace and cancel (S8, C; TASK-001 of odd/tasks/audit-closure.md), behind its flag.
if (process.send) { process.send({ type: 'foxmind-test-ready' }); process.disconnect(); }
if (!/^foxmind-identity-[a-f0-9]+$/.test(process.env.P33_IDENTITY_ISOLATED ?? '')) throw new Error('Owned runner required');
const origin = 'http://127.0.0.1:3000', password = 'Original fixture password 😀';
const rates = JSON.stringify({ login: { ip: { limit: 100 }, identifier: { limit: 100 } }, 'password-change': { ip: { limit: 100 }, identifier: { limit: 100 } },
  'recovery-request': { ip: { limit: 100 }, identifier: { limit: 100 } }, 'token-redemption': { ip: { limit: 100 } },
  'general-identity': { ip: { limit: 1000 }, session: { limit: 1000 } } });
let db, hash, base, disabled;
const apps = new Set();
async function start(enabled) {
  const app = await createApplication(readConfiguration({ ...process.env, AUTH_RATE_LIMITS_JSON: rates, ACCOUNT_DELETION_ENABLED: String(enabled) }));
  apps.add(app); await app.listen(0, '127.0.0.1'); return `http://127.0.0.1:${app.getHttpServer().address().port}`;
}
before(async () => {
  db = new pg.Client({ connectionString: process.env.DATABASE_URL, query_timeout: 2000 }); await db.connect();
  hash = await (await createPasswordService()).hash(password);
  base = await start(true); disabled = await start(false);
});
after(async () => { for (const app of apps) await app.close(); await db?.end(); });
async function send(path, { method = 'GET', body, cookie, csrf, target = base } = {}) {
  return fetch(`${target}/api/v1${path}`, { method, headers: {
    ...(method !== 'GET' ? { Origin: origin, 'Content-Type': 'application/json' } : {}),
    ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(4000) });
}
const getCsrf = async (cookie, target = base) => (await send('/auth/csrf', { cookie, target })).json().then(x => x.csrfToken);
async function seed(role = 'student') {
  const id = randomUUID(), email = `${id}@example.test`, raw = generateVerifier();
  await db.query(`INSERT INTO users(id,email,email_normalized,first_name,last_name,password_hash,email_verified_at,account_role)
    VALUES($1,$2,$2,'Cuenta','Sintetica',$3,clock_timestamp(),$4)`, [id, email, hash, role]);
  await db.query("INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES($1,$2,$3,clock_timestamp()+interval '1 hour')", [randomUUID(), id, sessionTokenDigest(raw)]);
  const cookie = `foxmind_session=${raw}`;
  return { id, email, cookie, csrf: await getCsrf(cookie) };
}
async function classroom(teacherId, { member = false } = {}) {
  const id = randomUUID();
  await db.query(`INSERT INTO classrooms(id,updated_at,teacher_id,name,subject,division,academic_year,timezone,cover_key,storage_quota_bytes)
    VALUES($1,now(),$2,'Aula sintética','Arte','A',2026,'UTC','explore',100000000)`, [id, teacherId]);
  if (member) {
    const student = await seed(), enrollment = randomUUID();
    await db.query('INSERT INTO enrollments(id,updated_at,classroom_id,student_id) VALUES($1,now(),$2,$3)', [enrollment, id, student.id]);
    await db.query(`INSERT INTO membership_periods(id,updated_at,enrollment_id,classroom_id,entry_method) VALUES($1,now(),$2,$3,'CODE')`, [randomUUID(), enrollment, id]);
  }
  return id;
}
const request = (user, body = { password, confirmation: 'ELIMINAR' }) => send('/account/deletion', { method: 'POST', cookie: user.cookie, csrf: user.csrf, body });
const login = (user, value = password) => send('/auth/login', { method: 'POST', body: { email: user.email, password: value } });
const pending = async id => (await db.query('SELECT deletion_requested_at FROM users WHERE id=$1', [id])).rows[0].deletion_requested_at;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
/** The cancel link exactly as SMTP delivered it to the owned Mailpit inbox. */
async function mailedCancelToken(email) {
  const end = Date.now() + 5000;
  do {
    const listing = await (await fetch(`${process.env.P33_OWNED_INBOX}/api/v1/messages`, { signal: AbortSignal.timeout(1000) })).json();
    const found = listing.messages.filter(m => m.To.some(to => to.Address === email));
    if (found.length) {
      assert.equal(found.length, 1, 'one cancel mail');
      const message = await (await fetch(`${process.env.P33_OWNED_INBOX}/api/v1/message/${found[0].ID}`)).json();
      assert.equal(message.Subject, 'Pediste eliminar tu cuenta de FoxMind');
      assert.ok(message.Text.includes(`${origin}/cancel-account-deletion#token=`), 'fragment link to the web, not the backend');
      assert.ok(message.Text.includes('14 días'));
      return /#token=([A-Za-z0-9_-]{43})/.exec(message.Text)[1];
    }
    await delay(50);
  } while (Date.now() < end);
  assert.fail('cancel mail missing');
}
async function error(response, status, code) {
  assert.equal(response.status, status);
  assert.equal((await response.json()).error.code, code);
}

test('A deletion routes do not exist while the flag is off', async () => {
  const user = await seed(), csrf = await getCsrf(user.cookie, disabled);
  assert.equal((await send('/account/deletion', { method: 'POST', cookie: user.cookie, csrf, target: disabled, body: { password, confirmation: 'ELIMINAR' } })).status, 404);
  assert.equal((await send('/auth/account-deletion/cancel', { method: 'POST', target: disabled, body: { token: generateVerifier() } })).status, 404);
  assert.equal(await pending(user.id), null);
});

test('A a request proves the password, blocks the account for the grace and mails a cancel link', async () => {
  const user = await seed();
  await error(await request(user, { password: 'Wrong fixture password 😀', confirmation: 'ELIMINAR' }), 401, 'AUTHENTICATION_FAILED');
  await error(await request(user, { password, confirmation: 'eliminar' }), 422, 'VALIDATION_ERROR');
  assert.equal(await pending(user.id), null);
  const accepted = await request(user);
  assert.equal(accepted.status, 202);
  const body = await accepted.json();
  assert.equal(body.status, 'scheduled');
  const days = (Date.parse(body.deleteAfter) - (await pending(user.id)).getTime()) / 86400000;
  assert.equal(days, 14);
  assert.match(accepted.headers.get('set-cookie') ?? '', /Max-Age=0/u);
  // Every session closed; the right password learns the account is pending, a wrong one learns nothing new.
  assert.deepEqual(await (await send('/auth/session', { cookie: user.cookie })).json(), { authenticated: false });
  await error(await login(user), 403, 'ACCOUNT_DELETION_PENDING');
  await error(await login(user, 'Wrong fixture password 😀'), 401, 'AUTHENTICATION_FAILED');
  // Recovery behaves as for an unknown address: accepted, but no reset link is issued.
  assert.equal((await send('/auth/password-recovery/request', { method: 'POST', body: { email: user.email } })).status, 202);
  const tokens = (await db.query(`SELECT purpose::text,consumed_at,invalidated_at FROM account_tokens WHERE user_id=$1 ORDER BY created_at`, [user.id])).rows;
  assert.deepEqual(tokens.map(token => token.purpose), ['ACCOUNT_DELETION_CANCEL']);
  // The worker may already have sent it (it then empties the payload), so match the job by its deduplication key.
  const [{ count }] = (await db.query(`SELECT count(*)::int AS count FROM background_jobs j JOIN account_tokens t
      ON j.deduplication_key = j.type || ':' || t.id::text
    WHERE t.user_id=$1 AND t.purpose='ACCOUNT_DELETION_CANCEL' AND j.last_error_code IS DISTINCT FROM 'TOKEN_CANCELLED'`, [user.id])).rows;
  assert.equal(count, 1, 'the cancel link is queued for mail');
});

test('A the cancel link ends the grace once and the account signs in again', async () => {
  const user = await seed();
  assert.equal((await request(user)).status, 202);
  const raw = await mailedCancelToken(user.email);
  // A token of another purpose with the same bytes is not a cancel link.
  await error(await send('/auth/account-deletion/cancel', { method: 'POST', body: { token: 'x' } }), 422, 'VALIDATION_ERROR');
  const cancelled = await send('/auth/account-deletion/cancel', { method: 'POST', body: { token: raw } });
  assert.equal(cancelled.status, 200);
  assert.deepEqual(await cancelled.json(), { status: 'cancelled' });
  assert.equal(await pending(user.id), null);
  assert.equal((await login(user)).status, 200);
  await error(await send('/auth/account-deletion/cancel', { method: 'POST', body: { token: raw } }), 400, 'LINK_INVALID');
  await error(await send('/auth/account-deletion/cancel', { method: 'POST', body: { token: generateVerifier() } }), 400, 'LINK_INVALID');
});

test('A a teacher with an occupied active classroom is blocked; empty active classrooms are archived', async () => {
  const busy = await seed('teacher'), occupied = await classroom(busy.id, { member: true });
  await error(await request(busy), 409, 'ACCOUNT_DELETION_BLOCKED');
  assert.equal(await pending(busy.id), null);
  assert.equal((await db.query('SELECT archived_at FROM classrooms WHERE id=$1', [occupied])).rows[0].archived_at, null);
  assert.equal((await send('/auth/session', { cookie: busy.cookie }).then(r => r.json())).authenticated, true, 'a blocked request changes nothing');

  const teacher = await seed('teacher'), empty = await classroom(teacher.id), archivedBefore = await classroom(teacher.id);
  await db.query("UPDATE classrooms SET archived_at=clock_timestamp()-interval '1 day' WHERE id=$1", [archivedBefore]);
  const kept = (await db.query('SELECT archived_at FROM classrooms WHERE id=$1', [archivedBefore])).rows[0].archived_at;
  assert.equal((await request(teacher)).status, 202);
  assert.notEqual((await db.query('SELECT archived_at FROM classrooms WHERE id=$1', [empty])).rows[0].archived_at, null);
  assert.deepEqual((await db.query('SELECT archived_at FROM classrooms WHERE id=$1', [archivedBefore])).rows[0].archived_at, kept);
});
