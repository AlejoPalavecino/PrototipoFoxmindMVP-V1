import test from 'node:test';
import assert from 'node:assert/strict';
import { readBaseConfiguration } from '../apps/api/src/platform/configuration.ts';

// NC1 of the 2026-12-13 audit: in production the API never talks to a remote PostgreSQL without a verified TLS channel.
const tlsError = { message: 'Invalid configuration: DATABASE_URL must use sslmode=verify-full for a non-loopback host in production.' };
const production = url => readBaseConfiguration({ DATABASE_URL: url, NODE_ENV: 'production' });

test('NC1 production rejects a remote database without sslmode=verify-full', () => {
  for (const url of [
    'postgresql://app:secret@db.example.test:5432/foxmind',
    'postgresql://app:secret@db.example.test:5432/foxmind?sslmode=disable',
    'postgresql://app:secret@db.example.test:5432/foxmind?sslmode=prefer',
    'postgresql://app:secret@db.example.test:5432/foxmind?sslmode=require',
    'postgresql://app:secret@db.example.test:5432/foxmind?sslmode=verify-ca',
    'postgresql://app:secret@db.example.test:5432/foxmind?sslmode=VERIFY-FULL',
    'postgresql://app:secret@10.0.0.5:5432/foxmind',
    // A `host` parameter overrides the authority in pg: it is the host that counts.
    'postgresql://app:secret@127.0.0.1:5432/foxmind?host=db.example.test',
    // A repeated sslmode is ambiguous: refuse instead of guessing which one the driver keeps.
    'postgresql://app:secret@db.example.test:5432/foxmind?sslmode=verify-full&sslmode=disable',
  ]) assert.throws(() => production(url), tlsError, url);
});

test('NC1 production accepts verify-full for a remote database and loopback without TLS', () => {
  for (const url of [
    'postgresql://app:secret@db.example.test:5432/foxmind?sslmode=verify-full',
    'postgres://app:secret@db.example.test/foxmind?sslmode=verify-full&sslrootcert=/etc/ssl/db-ca.pem',
    'postgresql://app:secret@127.0.0.1:5432/foxmind',
    'postgresql://app:secret@localhost:5432/foxmind',
    'postgresql://app:secret@[::1]:5432/foxmind',
    'postgresql://app:secret@localhost/foxmind?host=/var/run/postgresql',
  ]) assert.equal(production(url).databaseUrl, url, url);
});

test('NC1 outside production the database URL keeps its current rules', () => {
  const remote = 'postgresql://app:secret@db.example.test:5432/foxmind';
  assert.deepEqual(readBaseConfiguration({ DATABASE_URL: remote }), { databaseUrl: remote, port: 3001, production: false });
});
