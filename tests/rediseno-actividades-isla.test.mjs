// Corte 7 · parte 7e: el aula ya no tiene la isla del tema anterior. ClassroomWorkspace pasó a llamarse Aula, Actividades
// se dibuja en su lugar sin portal y salieron de la cascada las hojas que sólo alcanzaban el interior de la isla. Sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { appStylesheets } from './helpers/global-style-fixture.mjs';

const fuentes = dir => readdirSync(dir).flatMap(nombre => {
  const ruta = join(dir, nombre);
  return statSync(ruta).isDirectory() ? fuentes(ruta) : /\.(tsx?|css)$/.test(nombre) ? [ruta] : [];
});
const sinComentarios = texto => texto.replace(/\/\*[\s\S]*?\*\//g, '');

test('la isla, ClassroomWorkspace y la pantalla anterior de actividades ya no existen', () => {
  for (const retirado of ['apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx',
    'apps/web/src/application/workflows/activity-session/activity-session.module.css',
    'apps/web/src/application/workflows/activity-session/ActivityScreen.tsx'])
    assert.equal(existsSync(retirado), false, retirado);
  assert.ok(existsSync('apps/web/src/application/workflows/classroom-workspace/Aula.tsx'));
  for (const archivo of fuentes('apps/web/src')) {
    const texto = readFileSync(archivo, 'utf8');
    assert.doesNotMatch(texto, /IslaAnterior|fmr-aula-isla|ClassroomWorkspace\b/, archivo);
  }
});

test('Actividades se dibuja en su lugar del aula, sin portal', () => {
  const aula = readFileSync('apps/web/src/application/workflows/classroom-workspace/Aula.tsx', 'utf8');
  assert.match(aula, /<div className="fmr-actividad-lugar" hidden=\{tab !== 'activities'\}[^>]*>\s*<Activities\b/);
  assert.doesNotMatch(aula, /foxmind-product|classroom-main|editorHost|data-fuera/);
  for (const archivo of ['Activities.tsx', 'AttemptHistory.tsx', 'AttemptSession.tsx']) {
    const texto = readFileSync(`apps/web/src/application/workflows/activity-session/${archivo}`, 'utf8');
    assert.doesNotMatch(texto, /createPortal|inHost|enLugar|shared-ui\/feedback/, archivo);
  }
});

test('lo que se abría dentro de la isla usa el diálogo y los botones del rediseño', () => {
  for (const archivo of ['apps/web/src/application/workflows/activity-session/Activities.tsx',
    'apps/web/src/features/materials/publishing/MaterialPublishing.tsx',
    'apps/web/src/features/materials/reader/MaterialReaderWorkspace.tsx',
    'apps/web/src/features/grading/progress/StudentRecord.tsx']) {
    const texto = readFileSync(archivo, 'utf8');
    assert.match(texto, /<Dialogo\b/, archivo);
    assert.doesNotMatch(texto, /<Dialog\b|<Notice\b|shared-ui\/feedback/, archivo);
  }
  // El plan abre el mismo lector que la Biblioteca nueva.
  assert.match(readFileSync('apps/web/src/features/materials/reader/MaterialReaderWorkspace.tsx', 'utf8'), /<LectorMaterial\b/);
});

test('salieron de la cascada las hojas que sólo alcanzaban el interior de la isla', () => {
  const hojas = appStylesheets().map(ruta => ruta.replaceAll('\\', '/'));
  for (const retirada of ['expedition-room.css', 'expedition-library.css', 'expedition-settings.css', 'expedition-activities.css']) {
    assert.equal(hojas.some(ruta => ruta.endsWith(`/${retirada}`)), false, retirada);
    assert.equal(existsSync(`apps/web/src/features/classrooms/styles/${retirada}`), false, retirada);
  }
  for (const hoja of hojas) assert.doesNotMatch(sinComentarios(readFileSync(hoja, 'utf8')), /fmr-aula-isla|data-fuera/, hoja);
});
