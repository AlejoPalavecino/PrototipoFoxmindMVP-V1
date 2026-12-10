import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Parte 11e.2 (odd/tasks/rediseno-estudio.md, TASK-005, ES-10): el análisis del programa sigue en segundo plano.
const previousWindow = globalThis.window;
test.before(() => { globalThis.window = { addEventListener() {}, removeEventListener() {} }; });
test.after(() => { globalThis.window = previousWindow; });
const tick = () => new Promise(resolve => setImmediate(resolve));

test('el almacén sigue cada análisis: analizando, y después listo o fallo; olvidar lo quita', async () => {
  const { seguirAnalisis, olvidarAnalisis, useAnalisisEnCurso } = loadTsModule('apps/web/src/features/study/folders/analisis-en-curso.ts');
  const leer = () => { let foto; const Ver = () => { foto = useAnalisisEnCurso(); return null; }; renderToStaticMarkup(createElement(Ver)); return foto; };
  let terminar, romper;
  const bien = seguirAnalisis('a', new Promise(resolve => { terminar = resolve; }));
  seguirAnalisis('b', new Promise((_, reject) => { romper = reject; })).catch(() => {});
  assert.deepEqual([...leer()], [['a', 'analizando'], ['b', 'analizando']]);
  terminar({ folder: { id: 'a' } }); romper(new Error('falló'));
  assert.deepEqual(await bien, { folder: { id: 'a' } }, 'devuelve el resultado del análisis');
  await tick();
  assert.deepEqual([...leer()], [['a', 'listo'], ['b', 'fallo']]);
  olvidarAnalisis('a'); olvidarAnalisis('b');
  assert.equal(leer().size, 0);
});

const folder = { id: 'f', name: 'Óptica', subject: 'Física', academicYear: 2026, bannerKey: 'math', status: 'DRAFT', revision: 'r1', wizardStep: 1,
  linkedClassroomId: null, planFileId: 'plan', units: [] };
const units = [{ id: 'u', title: 'Luz', topics: [{ id: 't', title: 'Refracción' }] }];

test('el asistente deja seguir en Mi estudio mientras Foxy analiza, y al terminar deja el borrador en El recorrido', async () => {
  const calls = [], closed = [];
  let soltar;
  const client = {
    get: async () => ({ folder }),
    command: (id, revision, type) => { calls.push([type, revision]); return new Promise(resolve => { soltar = () => resolve({ folder: { ...folder, revision: 'r2', units } }); }); },
    update: async (id, data) => { calls.push(['PATCH', data]); return { folder: { ...folder, revision: 'r3', units, ...data } }; },
  };
  const ports = {
    '../api.ts': { createStudyClient: () => client },
    '../api/study-upload-client': { studyUploadRequest: async () => ({ id: 'plan', name: 'programa.pdf', ready: true }) },
  };
  const { StudyWizard } = componentWithPorts('apps/web/src/features/study/folders/study-folder-wizard.tsx', ports);
  const { useAnalisisEnCurso } = loadTsModule('apps/web/src/features/study/folders/analisis-en-curso.ts');
  const view = hookView(StudyWizard, { catalog: { classrooms: [] }, folder, onClose() { closed.push('close'); }, onSaved() { closed.push('saved'); }, onCreated() {} });
  try {
    await view.flush();
    descendants(view.tree, node => node.type === 'input' && node.props.value === 'program')[0].props.onChange();
    await view.flush();
    descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} });
    await view.flush();
    assert.deepEqual(calls.map(call => call[0]), ['GENERATE']);
    assert.match(renderToStaticMarkup(view.tree), /Seguir en Mi estudio/);
    const seguir = descendants(view.tree, node => node.type === 'button' && /Seguir en Mi estudio/.test(renderToStaticMarkup(node)))[0];
    seguir.props.onClick();
    assert.deepEqual(closed, ['saved'], 'vuelve a Mi estudio sin preguntar por cambios sin guardar');
    soltar();
    await tick(); await tick();
    assert.deepEqual(calls[1], ['PATCH', { revision: 'r2', wizardStep: 2 }]);
  } finally { view.close(); }
});

test('la colección muestra el estado del análisis en el borrador, y la pantalla recarga al terminar', async () => {
  const read = path => readFileSync(path, 'utf8');
  const coleccion = read('apps/web/src/features/study/folders/study-folder-collection.tsx');
  assert.match(coleccion, /Foxy está organizando tu programa…/u);
  assert.match(coleccion, /disabled=\{analisis\.get\(carpeta\.id\) === 'analizando'\}/u);
  assert.match(coleccion, /olvidarAnalisis\(carpeta\.id\); onEnter\(carpeta\.id\);/u);
  const pantalla = read('apps/web/src/screens/study-screen.tsx');
  assert.match(pantalla, /useEffect\(\(\) => alTerminarAnalisis\(\(\) => setRetry\(value => value \+ 1\)\), \[\]\);/u);
  const { seguirAnalisis, alTerminarAnalisis } = loadTsModule('apps/web/src/features/study/folders/analisis-en-curso.ts');
  let avisos = 0;
  const dejar = alTerminarAnalisis(() => { avisos += 1; });
  await seguirAnalisis('aviso-ok', Promise.resolve());
  await seguirAnalisis('aviso-falla', Promise.reject(new Error('x'))).catch(() => {});
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(avisos, 2, 'avisa al terminar, bien o mal');
  dejar();
  await seguirAnalisis('aviso-sin-oyente', Promise.resolve());
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(avisos, 2, 'deja de avisar al soltar');
  const css = read('apps/web/src/features/study/styles/rediseno/asistente-estudio.css');
  for (const rule of css.match(/^[^@/\s*}][^{]*\{/gmu) ?? []) assert.match(rule, /^\s*\.fmr /u, `la regla «${rule}» empieza por .fmr`);
});
