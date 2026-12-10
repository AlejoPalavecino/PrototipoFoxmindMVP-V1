// Corte 11, parte 11d (REQ-001): Mi estudio con el diseño nuevo. Secciones en vez de pestañas; se conservan buscar y
// archivadas (ES-7); «Aulas que todavía no estudiás acá» abre la vista previa de sólo lectura del plan (ES-11).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const study = 'apps/web/src/features/study/folders/';
const ahora = new Date('2030-03-20T12:00:00');
const folder = (id, extra = {}) => ({ id, name: id, subject: 'Biología', academicYear: 2030, bannerKey: 'biology', status: 'ACTIVE', revision: '1',
  linkedClassroomId: null, planFileId: null, ...extra });

test('relative dates, draft step and plan counts read as in the mockup', () => {
  const { cuandoFue, pasoCarpeta, temasDelPlan, avanceCarpeta } = loadTsModule(study + 'coleccion-estudio.ts');
  assert.deepEqual(['2030-03-20T08:00:00', '2030-03-19T23:00:00', '2030-03-15T10:00:00', '2030-03-13T10:00:00', '2030-02-27T10:00:00', '2030-01-02T10:00:00', '2029-12-02T10:00:00']
    .map(iso => cuandoFue(iso, ahora)), ['Hoy', 'Ayer', 'Hace 5 días', 'Hace una semana', 'Hace 3 semanas', '2 ene', '2 dic 2029']);
  assert.equal(cuandoFue(undefined, ahora), '');
  assert.equal(cuandoFue('no es fecha', ahora), '');
  assert.equal(pasoCarpeta(folder('a', { status: 'DRAFT', wizardStep: 2, updatedAt: '2030-03-19T10:00:00' }), ahora),
    'Borrador · quedaste en el paso 3, «El recorrido» · guardado ayer');
  assert.equal(pasoCarpeta(folder('a', { status: 'DRAFT' }), ahora), 'Borrador · quedaste en el paso 1, «Tu carpeta»');
  assert.equal(pasoCarpeta(folder('a', { status: 'DRAFT', wizardStep: 9 }), ahora), 'Borrador');
  assert.deepEqual([undefined, 0, 1, 12].map(temasDelPlan), ['', 'El plan del aula todavía no tiene temas', '1 tema en el plan del aula', '12 temas en el plan del aula']);
  assert.equal(avanceCarpeta(undefined), null);
  assert.equal(avanceCarpeta({ topics: 0, practicedTopics: 0 }), null);
  assert.deepEqual(avanceCarpeta({ topics: 8, practicedTopics: 3 }), { porcentaje: 38, texto: '3 de 8 temas practicados' });
});

test('sections split by status, search spans them all, and classrooms with an active or draft folder are not offered again', () => {
  const { seccionesColeccion, aulasSinCarpeta } = loadTsModule(study + 'coleccion-estudio.ts');
  const items = [folder('Célula'), folder('Genética', { status: 'DRAFT', linkedClassroomId: 'b' }), folder('Química', { subject: 'Química', status: 'ARCHIVED', linkedClassroomId: 'c' }),
    folder('Ecología', { linkedClassroomId: 'a' })];
  const all = seccionesColeccion(items);
  assert.deepEqual([all.activas, all.borradores, all.archivadas].map(list => list.map(item => item.id)), [['Célula', 'Ecología'], ['Genética'], ['Química']]);
  const found = seccionesColeccion(items, '  QUÍMICA ');
  assert.deepEqual([found.activas.length, found.borradores.length, found.archivadas.map(item => item.id)], [0, 0, ['Química']]);
  const classrooms = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D', archived: true }];
  assert.deepEqual(aulasSinCarpeta({ items, classrooms, covers: [] }).map(room => room.id), ['c'], 'una carpeta archivada no tapa el aula; un aula archivada no se ofrece');
});

test('«Estudiar esta aula» opens the read-only preview, and confirming hands the classroom to the wizard', async () => {
  const { StudyCollectionView } = componentWithPorts(study + 'study-folder-collection.tsx', {});
  const chosen = [];
  const view = hookView(StudyCollectionView, {
    catalog: { items: [folder('Célula')], classrooms: [{ id: 'room', name: 'Biología 3°A', academicYear: 2030, subject: 'Biología', bannerKey: 'biology', topicCount: 12 }], covers: [] },
    onCreate() {}, onEnter() {}, onStudyClassroom: id => chosen.push(id), ahora,
  });
  try {
    await view.flush();
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /Aulas que todavía no estudiás acá.*Biología 3°A.*Biología · 12 temas en el plan del aula.*Estudiar esta aula/s);
    const study = descendants(view.tree, node => typeof node.props?.onClick === 'function' && /Estudiar esta aula/.test(renderToStaticMarkup(node)))[0];
    study.props.onClick();
    await view.flush();
    const preview = descendants(view.tree, node => node.type?.name === 'VistaPlanAula')[0];
    assert.equal(preview.props.aula.id, 'room');
    assert.deepEqual(chosen, [], 'mirar el plan no crea nada');
    preview.props.onConfirm('room');
    await view.flush();
    assert.deepEqual(chosen, ['room']);
    assert.equal(descendants(view.tree, node => node.type?.name === 'VistaPlanAula').length, 0);
  } finally { view.close(); }
});

test('the preview shows the units and topics read, and explains a classroom that is no longer available', async () => {
  const { VistaPlanAula } = componentWithPorts(study + 'vista-plan-aula.tsx', {});
  const aula = { id: 'room', name: 'Biología 3°A', academicYear: 2030 };
  const plan = { classroom: { id: 'room', name: 'Biología 3°A', subject: 'Biología', bannerKey: 'biology' },
    units: [{ id: 'u1', title: 'La célula', topics: [{ id: 't1', title: 'Membrana' }, { id: 't2', title: 'Núcleo' }] }, { id: 'u2', title: 'Tejidos', topics: [] }] };
  const asked = [], confirmed = [];
  const view = hookView(VistaPlanAula, { aula, onClose() {}, onConfirm: id => confirmed.push(id), leer: async id => { asked.push(id); return plan; } });
  try {
    await view.flush(); await view.flush();
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /Tu carpeta se crea recién cuando confirmás/);
    assert.match(html, /2 unidades · 2 temas.*La célula.*Membrana.*Núcleo.*Tejidos.*Sin temas/s);
    assert.deepEqual(asked, ['room']);
    const confirm = descendants(view.tree, node => typeof node.props?.onClick === 'function' && /Crear mi carpeta/.test(renderToStaticMarkup(node)))[0];
    assert.equal(confirm.props.disabled, false);
    confirm.props.onClick();
    assert.deepEqual(confirmed, ['room']);
  } finally { view.close(); }
  const denied = hookView(VistaPlanAula, { aula, onClose() {}, onConfirm() {}, leer: async () => { throw Object.assign(new Error('x'), { code: 'FORBIDDEN' }); } });
  try {
    await denied.flush(); await denied.flush();
    assert.match(renderToStaticMarkup(denied.tree), /Ya no estás en esta aula/);
    const confirm = descendants(denied.tree, node => typeof node.props?.onClick === 'function' && /Crear mi carpeta/.test(renderToStaticMarkup(node)))[0];
    assert.equal(confirm.props.disabled, true);
  } finally { denied.close(); }
});

test('the screen mounts the collection in the redesign menu and keeps the folder in the previous theme', () => {
  const screen = read('apps/web/src/screens/study-screen.tsx');
  assert.match(screen, /<ArmazonRediseno user=\{session\.user\} actual="\/carpetas-de-estudio" principalId="study-main"/u);
  assert.match(screen, /onStudyClassroom=\{\(classroomId\) => \{\s*setEntryClassroomId\(classroomId\);\s*setEntryPreview\(true\);\s*setWizard\(true\);/u);
  assert.match(screen, /usaRediseno\(router\.pathname\)\s*\? <div id="foxmind-product" className="fm3d-theme">/u);
  assert.doesNotMatch(screen, /collectionStatus/u);
  const { usaRediseno } = loadTsModule('apps/web/src/application/shell/rediseno-routes.ts');
  assert.equal(usaRediseno('/carpetas-de-estudio'), true);
  assert.equal(usaRediseno('/carpetas-de-estudio/[id]'), false, 'la carpeta por dentro entra en 11g');
  assert.match(read('apps/web/src/application/shell/styles/product.css'), /@import "..\/..\/..\/features\/study\/styles\/rediseno\/coleccion-estudio\.css";/u);
  const css = read('apps/web/src/features/study/styles/rediseno/coleccion-estudio.css');
  for (const rule of css.match(/^[^@/\s*}][^{]*\{/gmu) ?? []) assert.match(rule, /^\.fmr /u, `la regla «${rule}» empieza por .fmr`);
  assert.doesNotMatch(css, /var\(--(?!fmr-)/u, 'sólo variables --fmr-*');
});
