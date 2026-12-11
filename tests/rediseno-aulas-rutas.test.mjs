// Corte 5 del rediseño, parte 5a: cada pestaña del aula tiene su dirección y las direcciones viejas redirigen.
// Sin red ni proveedores: sólo funciones puras, la respuesta del servidor simulada y el código fuente.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView } from './agenda-ui-helpers.test.mjs';

const rutas = () => loadTsModule('apps/web/src/application/navigation/aula-rutas.ts');
const destinos = () => loadTsModule('apps/web/src/application/navigation/destinations.ts');
const servidor = () => loadTsModule('apps/web/src/application/server/account-page.ts');
const R = '11111111-1111-4111-8111-111111111111';
const A = '22222222-2222-4222-8222-222222222222';
const respuesta = () => { const headers = {}; return { headers, setHeader: (name, value) => { headers[name] = value; } }; };

test('cada pestaña del aula tiene su nombre en la dirección', () => {
  const { aulaHref } = rutas();
  assert.equal(aulaHref(R), `/aulas/${R}/plan`);
  const esperado = { plan: 'plan', wall: 'muro', library: 'biblioteca', activities: 'actividades', progress: 'progreso',
    members: 'estudiantes', history: 'historial', settings: 'ajustes' };
  for (const [pestana, nombre] of Object.entries(esperado)) assert.equal(aulaHref(R, pestana), `/aulas/${R}/${nombre}`);
  assert.equal(aulaHref(R, 'library', 'destino=material&materialId=m'), `/aulas/${R}/biblioteca?destino=material&materialId=m`);
  assert.equal(aulaHref(R, 'nada'), `/aulas/${R}/plan`, 'una pestaña desconocida cae en el plan');
});

test('la dirección nueva se lee con su pestaña y su forma vieja', () => {
  const { rutaAula } = rutas();
  assert.deepEqual(rutaAula(`/aulas/${R}/muro`), { id: R, tab: 'wall', consulta: '', vieja: `/mis-aulas?aula=${R}` });
  assert.deepEqual(rutaAula(`/aulas/${R}`), { id: R, tab: 'plan', consulta: '', vieja: `/mis-aulas?aula=${R}` });
  assert.deepEqual(rutaAula(`/aulas/${R}/actividades?actividad=${A}`),
    { id: R, tab: 'activities', consulta: `actividad=${A}`, vieja: `/mis-aulas?aula=${R}&actividad=${A}` });
  assert.equal(rutaAula(`/aulas/${R}/otra`), null, 'pestaña desconocida');
  assert.equal(rutaAula(`/aulas/${R}/plan/extra`), null, 'segmentos de más');
  assert.equal(rutaAula('/aulas/no-es-un-id/plan'), null, 'id inválido');
  assert.equal(rutaAula(`/mis-aulas?aula=${R}`), null);
  assert.equal(rutaAula(`/aulas/${R}/plan#x`), null);
});

test('la dirección vieja se convierte en la nueva con la pestaña de su destino', () => {
  const { aulaDesdeVieja } = destinos();
  assert.equal(aulaDesdeVieja(`/mis-aulas?aula=${R}`), `/aulas/${R}/plan`);
  assert.equal(aulaDesdeVieja(`/mis-aulas?aula=${R}&actividad=${A}`), `/aulas/${R}/actividades/${A}`);
  assert.equal(aulaDesdeVieja(`/mis-aulas?aula=${R}&destino=material&materialId=${A}`),
    `/aulas/${R}/biblioteca?destino=material&materialId=${A}`);
  assert.equal(aulaDesdeVieja(`/mis-aulas?aula=${R}&destino=classroom&section=members`),
    `/aulas/${R}/estudiantes?destino=classroom&section=members`);
  assert.equal(aulaDesdeVieja(`/mis-aulas?aula=${R}&destino=wall&postId=${A}`), `/aulas/${R}/muro?destino=wall&postId=${A}`);
  assert.equal(aulaDesdeVieja(`/mis-aulas?aula=${R}&destino=grade&activityId=${A}&attemptId=${A}&gradeId=${A}`),
    `/aulas/${R}/actividades?destino=grade&activityId=${A}&attemptId=${A}&gradeId=${A}`);
  for (const invalida of [`/mis-aulas?aula=nope`, `/mis-aulas?aula=${R}&destino=material`, `/mis-aulas?aula=${R}&section=plan`,
    `/mis-aulas?invitacion=${A}`, '/mis-aulas', `/aulas/${R}/plan`])
    assert.equal(aulaDesdeVieja(invalida), null, invalida);
});

test('la dirección nueva cruza el inicio de sesión sólo si su forma vieja es válida', () => {
  const { safeDestination, authHref } = destinos();
  for (const valida of [`/aulas/${R}/muro`, `/aulas/${R}`, `/aulas/${R}/actividades?actividad=${A}`,
    `/aulas/${R}/biblioteca?destino=material&materialId=${A}`])
    assert.equal(safeDestination(valida), valida, valida);
  for (const invalida of [`/aulas/${R}/nada`, '/aulas/x/plan', `/aulas/${R}/biblioteca?destino=material`,
    `/aulas/${R}/plan?otra=1`, `//aulas/${R}/plan`])
    assert.equal(safeDestination(invalida), null, invalida);
  assert.equal(authHref('sign-in', `/aulas/${R}/muro`), `/sign-in?next=${encodeURIComponent(`/aulas/${R}/muro`)}`);
  assert.equal(safeDestination(`/mis-aulas?aula=${R}`), `/mis-aulas?aula=${R}`, 'las viejas siguen valiendo');
});

test('Mis aulas redirige del lado del servidor las direcciones viejas de un aula', async () => {
  const { misAulasProps } = servidor();
  const res = respuesta();
  assert.deepEqual(await misAulasProps({ res, resolvedUrl: `/mis-aulas?aula=${R}&destino=wall&postId=${A}` }),
    { redirect: { destination: `/aulas/${R}/muro?destino=wall&postId=${A}`, permanent: false } });
  assert.equal(res.headers['Cache-Control'], 'no-store');
  assert.deepEqual(await misAulasProps({ res: respuesta(), resolvedUrl: '/mis-aulas' }), { props: {} });
  assert.deepEqual(await misAulasProps({ res: respuesta(), resolvedUrl: `/mis-aulas?invitacion=${A}` }), { props: {} });
  assert.deepEqual(await misAulasProps({ res: respuesta(), resolvedUrl: '/mis-aulas?aula=nope' }), { props: {} },
    'una dirección vieja inválida queda en la colección');
});

test('la página del aula corrige pestañas desconocidas y rechaza ids inválidos', async () => {
  const { aulaPageProps } = servidor();
  const res = respuesta();
  assert.deepEqual(await aulaPageProps({ res, resolvedUrl: `/aulas/${R}/muro` }), { props: {} });
  assert.equal(res.headers['Cache-Control'], 'no-store');
  assert.deepEqual(await aulaPageProps({ res: respuesta(), resolvedUrl: `/aulas/${R}/otra` }),
    { redirect: { destination: `/aulas/${R}/plan`, permanent: false } });
  assert.deepEqual(await aulaPageProps({ res: respuesta(), resolvedUrl: `/aulas/${R}/plan/extra` }),
    { redirect: { destination: `/aulas/${R}/plan`, permanent: false } });
  assert.deepEqual(await aulaPageProps({ res: respuesta(), resolvedUrl: '/aulas/x/plan' }),
    { redirect: { destination: '/mis-aulas', permanent: false } });
  assert.deepEqual(await aulaPageProps({ res: respuesta(), resolvedUrl: `/aulas/${R}/biblioteca?destino=material` }),
    { redirect: { destination: `/aulas/${R}/biblioteca`, permanent: false } }, 'una consulta inválida se descarta');
});

test('la página del aula existe y los enlaces a un aula usan la dirección nueva', () => {
  const pagina = fs.readFileSync('apps/web/pages/aulas/[id]/[[...seccion]].tsx', 'utf8');
  assert.match(pagina, /ClassroomsScreen/);
  assert.match(pagina, /aulaPageProps/);
  assert.match(fs.readFileSync('apps/web/pages/mis-aulas.tsx', 'utf8'), /misAulasProps/);
  for (const archivo of ['apps/web/src/features/classrooms/collection/ColeccionAulas.tsx', 'apps/web/src/features/home/inicio/TusAulas.tsx',
    'apps/web/src/application/navigation/account-navbar.tsx', 'apps/web/src/application/navigation/menu-rediseno-datos.ts',
    'apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx', 'apps/web/src/screens/classrooms-screen.tsx',
    'apps/web/src/screens/home-screen.tsx'])
    assert.doesNotMatch(fs.readFileSync(archivo, 'utf8'), /mis-aulas\?aula=\$\{/, `${archivo} arma la dirección vieja`);
});

test('la página de archivos se retiró y el acceso a archivos se conserva (AU-15)', () => {
  for (const retirado of ['apps/web/pages/files.tsx', 'apps/web/src/screens/files-screen.tsx', 'apps/web/src/application/workflows/private-files/PrivateFilePanel.tsx'])
    assert.equal(fs.existsSync(retirado), false, retirado);
  for (const conservado of ['apps/web/src/features/files/api/client.ts', 'apps/web/src/application/server/file-proxy.ts'])
    assert.ok(fs.existsSync(conservado), conservado);
  const { parseFileContext } = loadTsModule('apps/web/src/features/files/api/client.ts');
  assert.equal(typeof parseFileContext, 'function');
});

test('después de Atrás la pestaña sigue la dirección aunque su valor no haya cambiado', async () => {
  // Next cancela las dos navegaciones si el historial se mueve mientras otra está pendiente: el aula recibe otra vez la
  // sección de antes (Muro) con la pestaña ya en Biblioteca. Sólo el `popstate` avisa la vuelta.
  const { usePestanaEnDireccion } = loadTsModule('apps/web/src/application/workflows/classroom-workspace/use-classroom-navigation.ts');
  const entrada = { seccion: 'wall', historial: { visit: 0 } };
  const avisos = [];
  let elegir, redibujar;
  const Aula = () => {
    const [, setVez] = React.useState(0);
    redibujar = () => setVez(vez => vez + 1);
    const [tab, setTab] = React.useState('wall');
    elegir = setTab;
    usePestanaEnDireccion(tab, setTab, false, entrada.seccion, tab => avisos.push(tab), entrada.historial);
    return tab;
  };
  const view = hookView(Aula, {});
  await view.flush();
  elegir('library');
  await view.flush();
  assert.equal(view.tree, 'library');
  assert.deepEqual(avisos, ['wall', 'library'], 'cada pestaña nueva se escribe en la dirección');
  redibujar();
  await view.flush();
  assert.equal(view.tree, 'library', 'la misma sección no alcanza para saber que hubo una vuelta');
  entrada.historial = { tab: 'wall', visit: 1 };
  redibujar();
  await view.flush();
  assert.equal(view.tree, 'wall', 'el popstate devuelve la pestaña de la dirección');
  entrada.seccion = 'library';
  await view.flush();
  redibujar();
  await view.flush();
  assert.equal(view.tree, 'library', 'un cambio de sección se sigue como antes');
  view.close();
});
