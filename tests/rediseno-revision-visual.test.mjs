// Correcciones de la revisión visual del corte 10: el enlace «Crear una carpeta de estudio» abre el asistente, el registro sin
// rol marca las tarjetas y la zona horaria se lee igual con sus dos nombres. Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const aulas = [{ id: 'aula', name: 'Fotografía' }];
async function abrir(query) {
  const reemplazos = [], catalogo = { items: [], classrooms: aulas, covers: [] };
  const router = { isReady: true, query, asPath: '/carpetas-de-estudio', pathname: '/carpetas-de-estudio', push() {}, replace(destino) { reemplazos.push(destino); router.query = {}; } };
  const { useStudyFolders } = componentWithPorts('apps/web/src/features/study/folders/use-study-folders.ts',
    { '../api.ts': { createStudyClient: () => ({ list: async () => catalogo }) } });
  function StudyCollectionView() {} function StudyWizard() {} function StudyWorkspace() {}
  const { StudyScreen } = componentWithPorts('apps/web/src/screens/study-screen.tsx', {
    'next/router': { useRouter: () => router },
    '../features/identity/index.ts': { createAccountClient: () => ({ session: async () => ({ authenticated: true,
      user: { emailVerified: true, accountRole: 'student', firstName: 'Cuenta', lastName: 'Prueba' } }) }) },
    '../features/study/index.ts': { useStudyFolders, StudyCollectionView, StudyWizard, StudyWorkspace, studySurface: { root: '' }, alTerminarAnalisis: () => () => {} },
    '../features/study/api.ts': { StudyError: class extends Error {}, createStudyClient: () => ({ list: async () => catalogo }), createStudyRevisionController: () => ({ replace() {} }) },
  });
  const vista = hookView(StudyScreen, {});
  await vista.flush(); await vista.flush();
  const asistentes = descendants(vista.tree, node => node.type === StudyWizard);
  vista.close();
  return { asistentes, reemplazos };
}

test('Mi estudio: «crear=1» abre el asistente en blanco, con el aula pedida o no lo abre si esa aula ya no está', async () => {
  const blanco = await abrir({ crear: '1' });
  assert.equal(blanco.asistentes.length, 1, 'el enlace de la bienvenida y de Inicio abre el asistente');
  assert.equal(blanco.asistentes[0].key, 'new-folder');
  assert.deepEqual(blanco.reemplazos, ['/carpetas-de-estudio'], 'el pedido se usa una sola vez');
  assert.equal((await abrir({ crear: '1', aula: 'aula' })).asistentes.length, 1);
  assert.equal((await abrir({ crear: '1', aula: 'otra' })).asistentes.length, 0);
  assert.equal((await abrir({})).asistentes.length, 0);
});

test('registro sin rol: el grupo queda marcado y unido a su error; sin error no cambia', () => {
  const { TarjetasOpcion } = loadTsModule('apps/shared-ui/rediseno/formulario.tsx');
  const pintar = error => renderToStaticMarkup(React.createElement(TarjetasOpcion, { id: 'rol', name: 'rol', label: 'Rol', value: '', onChange() {}, ayuda: 'Ayuda.', error,
    options: [{ value: 'teacher', titulo: 'Docente' }] }));
  assert.match(pintar('Elegí uno.'), /<fieldset class="fmr-tarjetas" role="radiogroup" aria-invalid="true" aria-describedby="rol-ayuda rol-error">/);
  assert.match(pintar('Elegí uno.'), /<p class="fmr-falla" id="rol-error" role="alert">Elegí uno\.<\/p>/);
  assert.match(pintar(), /<fieldset class="fmr-tarjetas" aria-describedby="rol-ayuda">/);
});

test('agenda: la zona de Buenos Aires se nombra igual con sus dos identificadores', () => {
  const { nombreZona } = loadTsModule('apps/web/src/features/agenda/model/evento.ts');
  for (const zona of ['America/Argentina/Buenos_Aires', 'America/Buenos_Aires']) assert.equal(nombreZona(zona), 'Horario de Buenos Aires (UTC−3)');
  assert.equal(nombreZona('America/Bogota'), 'America/Bogota');
});
