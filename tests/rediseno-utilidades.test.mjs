import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const definiciones = pattern => { try { return execFileSync('git', ['grep', '--untracked', '-lE', pattern, '--', 'apps'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean); } catch { return []; } };

test('plural, la fecha de renovación del saldo y el contador de espera se definen una sola vez', () => {
  assert.deepEqual(definiciones('const plural = |function plural\\('), ['apps/shared-ui/rediseno/texto.ts']);
  assert.deepEqual(definiciones("month: 'long', timeZone: 'America/Argentina/Buenos_Aires'"), []);
  assert.ok(execFileSync('git', ['grep', '--untracked', '-c', 'America/Argentina/Buenos_Aires', '--', 'src/core/domain/shared/renewal-day.ts'], { encoding: 'utf8' }));
  assert.deepEqual(definiciones('function (waitElapsed|tiempoEspera)\\('), ['apps/shared-ui/rediseno/texto.ts']);
});

test('los textos compartidos conservan su forma', () => {
  const { plural, palabra, diaRenovacion, tiempoEspera } = loadTsModule('apps/shared-ui/rediseno/texto.ts');
  assert.equal(plural(1, 'aula', 'aulas'), '1 aula');
  assert.equal(plural(3, 'aula', 'aulas'), '3 aulas');
  assert.equal(palabra(0, 'aula', 'aulas'), 'aulas');
  assert.equal(diaRenovacion('2026-12-01T03:00:00.000Z'), '1 de diciembre');
  assert.equal(tiempoEspera(0, 4_999), '');
  assert.equal(tiempoEspera(0, 75_000), 'Van 1 min 15 s');
});
