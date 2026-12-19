// Progreso del docente, «Mi progreso» del estudiante y el progreso de la ficha con el rediseño (parte 5k, TASK-028).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const aula = 'apps/web/src/application/workflows/classroom-workspace/Aula.tsx';
const hoja = 'apps/web/src/features/grading/styles/rediseno/progreso.css';

test('el aula dibuja Progreso con el rediseño y lo conserva montado mientras hay un registro abierto', () => {
  const fuente = fs.readFileSync(aula, 'utf8');
  assert.match(fuente, /const progresoDelAula = tab === 'progress' \? <div hidden=\{!!summary\}>\n    <Progress\n/);
  assert.ok(fuente.indexOf('{progresoDelAula}') > 0);
  // 7e: Actividades salió de la isla, y la isla se retiró.
  assert.doesNotMatch(fuente, /IslaAnterior/);
  assert.match(fuente, /<div className="fmr-actividad-lugar" hidden=\{tab !== 'activities'\}[^>]*>\s*<Activities\b/);
});

test('cada vista de Progreso lleva las clases de la capa nueva junto a las anteriores', () => {
  // Corte 8 de la revisión de fidelidad: «Mi progreso» pasó a MiProgreso.tsx y el Progreso docente, a ProgresoDocente.tsx.
  const fuente = ['Progress.tsx', 'MiProgreso.tsx', 'ProgresoDocente.tsx'].map(archivo => fs.readFileSync(`apps/web/src/features/grading/progress/${archivo}`, 'utf8')).join('\n');
  for (const clase of ['fmr-prog', 'fmr-prog-cab', 'fmr-prog-docente', 'fmr-prog-metricas', 'fmr-prog-barra', 'fmr-prog-histograma', 'fmr-prog-siguiente',
    'fmr-prog-recorridos', 'fmr-prog-propio', 'fmr-prog-anillo', 'fmr-prog-devoluciones', 'fmr-prog-unidades', 'fmr-prog-ficha', 'fmr-prog-registro'])
    assert.match(fuente, new RegExp(`[" ]${clase}["\` ]`), clase);
  // El error y el aviso de historial conservado ya no usan el aviso del tema anterior.
  assert.doesNotMatch(fuente, /<Notice/);
  assert.match(fuente, /<Nota tono="error">/);
  const { TemasDelEstudiante } = loadTsModule('apps/web/src/features/grading/progress/TemasDelEstudiante.tsx');
  const temas = renderToStaticMarkup(React.createElement(TemasDelEstudiante, { temas: { reinforce: [{ topicId: 't', name: 'Fracciones' }], best: [] } }));
  assert.match(temas, /class="[^"]*fmr-prog-temas"/);
  assert.match(temas, /<a class="button fmr-btn fmr-btn-ch" href="\/carpetas-de-estudio">Practicarlos en Mi estudio<\/a>/);
});

test('la hoja de Progreso respeta la capa del rediseño', () => {
  const css = fs.readFileSync(hoja, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectores = [...css.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map(m => m[2].trim()).filter(Boolean);
  assert.ok(selectores.length > 60);
  for (const selector of selectores) for (const parte of selector.split(/,(?![^(]*\))/)) assert.match(parte.trim(), /^\.fmr \.fmr-prog/, parte);
  assert.deepEqual([...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]).filter(v => !v.startsWith('--fmr-')))], []);
  assert.doesNotMatch(css, /outline:\s*none/);
  assert.match(fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /@import "\.\.\/\.\.\/\.\.\/features\/grading\/styles\/rediseno\/progreso\.css";/);
});
