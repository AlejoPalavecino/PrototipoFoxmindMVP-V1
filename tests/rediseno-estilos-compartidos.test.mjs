// Hallazgo H12 de la auditoría del frontend: una feature no usa las clases `fmr-*` que define la hoja de otra feature, y una
// misma clase no tiene su regla base en hojas de dos dueños. Lo que dos features comparten vive en apps/shared-ui/rediseno/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const tracked = (...specs) => spawnSync('git', ['ls-files', ...specs], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
const duenio = ruta => /^apps\/web\/src\/features\/([^/]+)\//u.exec(ruta)?.[1] ?? (ruta.startsWith('apps/shared-ui/') ? 'shared' : 'app');
const sinComentarios = texto => texto.replace(/\/\*[\s\S]*?\*\//gu, '');

const hojas = tracked('apps/*.css').filter(ruta => !ruta.endsWith('.module.css') && !ruta.startsWith('apps/api/'));
const definidas = new Map(); // clase -> dueños
const bases = new Map(); // clase -> hojas con su regla base
for (const hoja of hojas) {
  const css = sinComentarios(readFileSync(hoja, 'utf8'));
  for (const [, clase] of css.matchAll(/\.(fmr-[\w-]+)/gu)) definidas.set(clase, (definidas.get(clase) ?? new Set()).add(duenio(hoja)));
  for (const [, clase] of css.matchAll(/^\.fmr\s+\.(fmr-[\w-]+)\s*\{/gmu)) bases.set(clase, (bases.get(clase) ?? new Set()).add(hoja));
}

test('ninguna feature usa clases fmr-* que sólo define otra feature', () => {
  const ajenas = [];
  for (const archivo of tracked('apps/web/src/features/*.tsx', 'apps/web/src/features/**/*.tsx', 'apps/web/src/features/**/*.ts')) {
    const propia = duenio(archivo);
    for (const clase of new Set(readFileSync(archivo, 'utf8').match(/\bfmr-[\w-]+/gu) ?? [])) {
      const duenios = definidas.get(clase);
      if (duenios && !duenios.has(propia) && !duenios.has('shared')) ajenas.push(`${archivo}: ${clase} (de ${[...duenios].join(', ')})`);
    }
  }
  assert.deepEqual(ajenas, [], 'movela a apps/shared-ui/rediseno/ o dale su propia clase');
});

test('una clase no tiene su regla base en hojas de dos dueños distintos', () => {
  const repetidas = [...bases].filter(([, rutas]) => new Set([...rutas].map(duenio)).size > 1).map(([clase, rutas]) => `${clase}: ${[...rutas].join(', ')}`);
  assert.deepEqual(repetidas, []);
});
