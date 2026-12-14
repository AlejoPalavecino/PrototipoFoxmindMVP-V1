// NC5 of the 2026-12-13 audit: the API never speaks SMTP past loopback. It hands mail to a local relay in clear text,
// and the relay carries it outward with verified TLS (docs/engineering/deployment-encryption.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const senders = [
  'apps/api/src/modules/identity/mail-delivery/infrastructure/mail/account-mail.service.ts',
  'apps/api/src/modules/classrooms/invitations/infrastructure/delivery.ts',
];
const source = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('NC5 both senders connect only to the loopback relay, never to a configured host', () => {
  for (const path of senders) {
    const text = source(path);
    const hosts = [...text.matchAll(/\bhost:\s*([^,}\n]+)/gu)].map(match => match[1].trim().replace(/^["']|["']$/gu, ''));
    assert.ok(hosts.length > 0, `${path} declares its SMTP host`);
    assert.deepEqual([...new Set(hosts)], ['127.0.0.1'], path);
    assert.doesNotMatch(text, /MAIL_SMTP_HOST|SMTP_HOST|env\.[A-Z_]*HOST/u, `${path} reads no SMTP host from the environment`);
  }
});

test('NC5 the deployment guide requires verified TLS on the relay', () => {
  const guide = source('docs/engineering/deployment-encryption.md');
  assert.match(guide, /relay/iu);
  assert.match(guide, /TLS/u);
  assert.match(guide, /verif/iu);
});
