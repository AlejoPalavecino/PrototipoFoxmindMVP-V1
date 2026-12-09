// Compañeros del estudiante e Historial del docente con el rediseño (parte 5j, TASK-027).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const aula = 'apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx';
const persona = (nombre, extra = {}) => ({ enrollmentId: nombre, studentId: nombre, firstName: nombre, lastName: 'Prueba', ...extra });

test('Compañeros e Historial muestran el grupo, su estado y los períodos sin datos ajenos', () => {
  const { GrupoRediseno } = loadTsModule('apps/web/src/features/classrooms/members/GrupoRediseno.tsx');
  const dibujar = props => renderToStaticMarkup(React.createElement(GrupoRediseno, { aula: 'Biología', estado: 'ready', onReintentar() {}, ...props }));
  const companeros = dibujar({ modo: 'companeros', personas: [persona('Ana', { isSelf: true }), persona('Beto', { email: 'beto@example.test' })] });
  assert.match(companeros, /aria-label="Integrantes del aula"/);
  assert.match(companeros, /2 estudiantes en Biología\./);
  assert.match(companeros, /<ul class="fmr-grupo-lista" aria-label="Compañeros del aula">/);
  assert.equal((companeros.match(/>Vos</g) || []).length, 1);
  assert.doesNotMatch(companeros, /example\.test|Ver registros|Ingreso:/);
  assert.match(dibujar({ modo: 'companeros', personas: [persona('Ana')] }), /1 estudiante en Biología\./);
  assert.match(dibujar({ modo: 'companeros', personas: [] }), /Todavía no hay estudiantes en el aula/);

  const periodos = [{ joinedAt: '2026-03-01T12:00:00Z', endedAt: '2026-05-01T12:00:00Z', endReason: 'LEFT' },
    { joinedAt: '2026-06-01T12:00:00Z', endedAt: '2026-07-01T12:00:00Z', endReason: 'REMOVED' }, { joinedAt: '2026-08-01T12:00:00Z', endedAt: null }];
  const historial = dibujar({ modo: 'historial', personas: [persona('Ana', { periods: periodos })], onRegistros() {}, ocupado: true });
  assert.match(historial, /aria-label="Historial de inscripciones"/);
  assert.match(historial, /Salida voluntaria/); assert.match(historial, /Removido por docente/); assert.match(historial, /Actualmente inscripto/);
  assert.match(historial, /<button[^>]*disabled=""[^>]*aria-label="Ver registros de Ana Prueba"|<button[^>]*aria-label="Ver registros de Ana Prueba"[^>]*disabled=""/);
  assert.match(dibujar({ modo: 'historial', personas: [] }), /Cada recorrido deja una historia/);
  assert.doesNotMatch(dibujar({ modo: 'historial', personas: [persona('Ana')] }), /Ver registros/, 'sin acción no hay botón');

  assert.match(dibujar({ modo: 'historial', personas: [], estado: 'loading' }), /Estamos buscando los movimientos del aula/);
  const error = dibujar({ modo: 'companeros', personas: [], estado: 'error', error: 'Sin conexión' });
  assert.match(error, /role="alert"/); assert.match(error, /No pudimos cargar tu grupo/); assert.match(error, /Sin conexión/); assert.match(error, /Reintentar/);
});

test('el aula dibuja Compañeros e Historial fuera de la isla y retira la lista anterior', () => {
  const fuente = fs.readFileSync(aula, 'utf8');
  assert.match(fuente, /const enGrupo = \(tab === 'members' && !teacher\) \|\| tab === 'history';/);
  assert.match(fuente, /const grupoDelAula = enGrupo && !summary \? <GrupoRediseno /);
  const isla = fuente.slice(fuente.indexOf('<IslaAnterior'));
  assert.ok(fuente.indexOf('{grupoDelAula}') > 0 && fuente.indexOf('{grupoDelAula}') < fuente.indexOf('<IslaAnterior'), 'el grupo va antes de la isla');
  assert.doesNotMatch(isla, /ClassroomRoster|ResourceNotice/);
  // Los registros de quien dejó el aula se siguen abriendo con la misma lectura, como página en la isla.
  assert.match(fuente, /api\.call<Summary>\(`\/\$\{id\}\/members\/\$\{persona\.studentId\}`\)/);
  for (const retirado of ['apps/web/src/features/classrooms/members/ClassroomRoster.tsx', 'apps/web/src/features/classrooms/styles/classroom-secondary.module.css'])
    assert.equal(fs.existsSync(retirado), false, retirado);
});

test('la hoja de Compañeros e Historial respeta la capa del rediseño', () => {
  const hoja = fs.readFileSync('apps/web/src/features/classrooms/styles/rediseno/aula.css', 'utf8');
  const bloque = hoja.slice(hoja.indexOf('/* Compañeros del estudiante e Historial'), hoja.indexOf('/* Ajustes (parte 5g)'));
  const selectores = [...bloque.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(^|\})\s*([^{}@]+)\{/g)].map(m => m[2].trim());
  assert.ok(selectores.length >= 8);
  for (const selector of selectores) for (const parte of selector.split(',')) assert.match(parte.trim(), /^\.fmr \.fmr-grupo/, parte);
  assert.deepEqual([...new Set([...bloque.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]).filter(v => !v.startsWith('--fmr-')))], []);
});
