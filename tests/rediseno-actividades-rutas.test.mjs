// Corte 7 del rediseño, parte 7.0: cada actividad tiene su dirección dentro de Actividades (AT-1).
// Sin red ni proveedores: sólo funciones puras, la respuesta del servidor simulada y el código fuente.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const rutas = () => loadTsModule('apps/web/src/application/navigation/aula-rutas.ts');
const destinos = () => loadTsModule('apps/web/src/application/navigation/destinations.ts');
const servidor = () => loadTsModule('apps/web/src/application/server/account-page.ts');
const R = '11111111-1111-4111-8111-111111111111';
const A = '22222222-2222-4222-8222-222222222222';
const respuesta = () => { const headers = {}; return { headers, setHeader: (name, value) => { headers[name] = value; } }; };

test('la actividad abierta tiene su dirección dentro de Actividades', () => {
  const { aulaHref, rutaAula } = rutas();
  assert.equal(aulaHref(R, 'activities', '', A), `/aulas/${R}/actividades/${A}`);
  assert.equal(aulaHref(R, 'wall', '', A), `/aulas/${R}/muro`, 'en otra pestaña el detalle se ignora');
  assert.deepEqual(rutaAula(`/aulas/${R}/actividades/${A}`),
    { id: R, tab: 'activities', consulta: '', vieja: `/mis-aulas?aula=${R}&actividad=${A}`, actividad: A });
  assert.equal(rutaAula(`/aulas/${R}/actividades/no-es-un-id`), null);
  assert.equal(rutaAula(`/aulas/${R}/actividades/${A}?otra=1`), null, 'la actividad no lleva consulta');
  assert.equal(rutaAula(`/aulas/${R}/muro/${A}`), null, 'sólo Actividades y Estudiantes tienen detalle');
  assert.equal(rutaAula(`/aulas/${R}/actividades/${A}/extra`), null);
});

test('la dirección de la actividad cruza el inicio de sesión y la vieja se convierte en ella', () => {
  const { safeDestination, aulaDesdeVieja } = destinos();
  assert.equal(safeDestination(`/aulas/${R}/actividades/${A}`), `/aulas/${R}/actividades/${A}`);
  assert.equal(safeDestination(`/aulas/${R}/actividades/x`), null);
  assert.equal(aulaDesdeVieja(`/mis-aulas?aula=${R}&actividad=${A}`), `/aulas/${R}/actividades/${A}`);
  assert.equal(aulaDesdeVieja(`/mis-aulas?aula=${R}&actividad=nope`), null);
});

test('el servidor manda las formas viejas a la dirección de la actividad', async () => {
  const { misAulasProps, aulaPageProps } = servidor();
  const destino = { redirect: { destination: `/aulas/${R}/actividades/${A}`, permanent: false } };
  assert.deepEqual(await misAulasProps({ res: respuesta(), resolvedUrl: `/mis-aulas?aula=${R}&actividad=${A}` }), destino);
  const res = respuesta();
  assert.deepEqual(await aulaPageProps({ res, resolvedUrl: `/aulas/${R}/actividades?actividad=${A}` }), destino);
  assert.equal(res.headers['Cache-Control'], 'no-store');
  assert.deepEqual(await aulaPageProps({ res: respuesta(), resolvedUrl: `/aulas/${R}/actividades/${A}` }), { props: {} });
  assert.deepEqual(await aulaPageProps({ res: respuesta(), resolvedUrl: `/aulas/${R}/actividades/x` }),
    { redirect: { destination: `/aulas/${R}/actividades`, permanent: false } });
});

test('la agenda y el cambio de pestaña usan la dirección nueva', () => {
  const agenda = fs.readFileSync('apps/web/src/screens/agenda-screen.tsx', 'utf8');
  assert.match(agenda, /aulaHref\(target\.classroomId, 'activities', '', target\.activityId \?\? undefined\)/);
  assert.doesNotMatch(agenda, /&actividad=/);
  const aulas = fs.readFileSync('apps/web/src/screens/classrooms-screen.tsx', 'utf8');
  assert.match(aulas, /misma \? ruta\.actividad : undefined/, 'quedarse en Actividades no cierra la actividad de la dirección');
});
