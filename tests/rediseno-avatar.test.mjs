// Hallazgo H8 de la auditoría del frontend: las iniciales de una persona se calculan en un solo lugar (shared-ui/rediseno/avatar.tsx).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { loadTsModule } from './helpers/load-ts-module.mjs';

test('ninguna pantalla arma las iniciales a mano', () => {
  const r = spawnSync('git', ['grep', '-nE', '(first|last)Name\\??(\\.charAt\\(0\\)|\\[0\\])|\\[\\.\\.\\.value\\.trim\\(\\)\\]\\[0\\]|export function initials\\(|const iniciales = ', '--', 'apps/*.tsx', 'apps/*.ts', ':!apps/shared-ui/rediseno/avatar.tsx', ':!apps/api'], { encoding: 'utf8' });
  assert.ok(r.status === 0 || r.status === 1, r.stderr);
  assert.equal(r.stdout.trim(), '', 'usá iniciales() o <Avatar> de shared-ui/rediseno');
});

test('iniciales toma una letra por parte, en mayúscula y sin partir caracteres', async () => {
  const { iniciales } = await loadTsModule('apps/shared-ui/rediseno/avatar.tsx');
  assert.equal(iniciales('ana', 'pérez'), 'AP');
  assert.equal(iniciales('Ana María Pérez Gómez'), 'AM');
  assert.equal(iniciales('  ana  '), 'A');
  assert.equal(iniciales('Ana', null), 'A');
  assert.equal(iniciales(''), '');
  assert.equal(iniciales('ñandú', 'Ósca'), 'ÑÓ');
});
