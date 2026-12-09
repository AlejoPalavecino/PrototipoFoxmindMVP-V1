// Corte 5 del rediseño, parte 5d.2: la biblioteca del aula con el diseño nuevo y relacionar un material con otros temas
// (AU-5). Porta las reglas de la biblioteca anterior (MaterialCatalog y MaterialReader). Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const modelo = () => loadTsModule('apps/web/src/features/materials/catalog/biblioteca.ts');
const text = node => typeof node === 'string' ? node : typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('')
  : node?.props ? [node.props.texto, node.props.titulo, text(node.props.children)].filter(Boolean).join('') : '';
const esBoton = n => n.type === 'button' || n.type?.name === 'Boton';
const boton = (tree, re) => descendants(tree, n => esBoton(n) && (re.test(text(n)) || re.test(n.props['aria-label'] ?? '')))[0];
const enlace = (tree, re) => descendants(tree, n => n.type === 'a' && (re.test(text(n)) || re.test(n.props['aria-label'] ?? '')))[0];
const deTipo = (tree, nombre) => descendants(tree, n => n.type?.name === nombre)[0];

const aula = (extra = {}) => ({ id: 'aula', name: 'Ciencias', revision: '4', role: 'teacher', archived: false, units: [
  { id: 'u1', name: 'Seres vivos', topics: [{ id: 'cel', name: 'La célula' }, { id: 'nut', name: 'Nutrición' }] },
  { id: 'u2', name: 'Ecosistemas', topics: [{ id: 'cad', name: 'Cadenas tróficas' }] },
], ...extra });
const material = (extra = {}) => ({ id: 'm', title: 'Guía de células', fileId: 'f', fileName: 'guia.pdf', extension: 'pdf', sizeBytes: '2048',
  unitId: 'u1', topicId: 'cel', ready: true, previewable: true, linked: true, deleted: false, deletionPending: false, contentKind: 'FILE',
  resourceUse: 'STUDY', relatedTopicIds: [], ...extra });

test('filtro y búsqueda: los de la biblioteca anterior más los temas relacionados y su unidad', () => {
  const { filtrarBiblioteca } = modelo();
  const room = aula();
  const lista = [material({ id: 'a' }), material({ id: 'b', title: 'Mapa', unitId: null, topicId: null }),
    material({ id: 'c', title: 'Redes', unitId: 'u1', topicId: 'nut', relatedTopicIds: ['cad'] }),
    material({ id: 'viejo', supersededBy: 'a' })];
  const ids = (busqueda, ubicacion) => filtrarBiblioteca(lista, room, busqueda, ubicacion).map(item => item.id);
  assert.deepEqual(ids('', 'all'), ['a', 'b', 'c'], 'la versión reemplazada no se lista');
  assert.deepEqual(ids('', 'none'), ['b']);
  assert.deepEqual(ids('', 'u1'), ['a', 'c']);
  assert.deepEqual(ids('', 'cel'), ['a']);
  assert.deepEqual(ids('', 'cad'), ['c'], 'aparece en el tema relacionado');
  assert.deepEqual(ids('', 'u2'), ['c'], 'y en la unidad de ese tema');
  assert.deepEqual(ids('celula', 'all'), ['a'], 'sin tildes ni mayúsculas, también por tema');
  assert.deepEqual(ids('  NUTRICIÓN ', 'all'), ['c']);
  assert.deepEqual(ids('estudio', 'all'), ['a', 'b', 'c'], 'por el uso');
  assert.deepEqual(ids('pdf', 'none'), ['b'], 'por el tipo, dentro del filtro');
  assert.deepEqual(ids('nada', 'all'), []);
});

test('temas relacionados: en el orden del plan, sólo los que siguen en él; para relacionar se omite el de origen', () => {
  const { temasRelacionados, temasParaRelacionar, opcionesUbicacion, textoLugar, tipoMaterial } = modelo();
  const room = aula();
  assert.deepEqual(temasRelacionados(material({ relatedTopicIds: ['cad', 'borrado', 'nut'] }), room).map(tema => tema.id), ['nut', 'cad']);
  assert.equal(temasRelacionados(material({ relatedTopicIds: ['cad'] }), room)[0].unidad, 'Unidad 2 · Ecosistemas');
  assert.deepEqual(temasRelacionados(material({ relatedTopicIds: undefined }), room), []);
  const grupos = temasParaRelacionar(room, 'cel', '');
  assert.deepEqual(grupos.map(grupo => grupo.temas.map(tema => tema.id)), [['nut'], ['cad']]);
  assert.deepEqual(temasParaRelacionar(room, 'cel', 'ecosis').map(grupo => grupo.id), ['u2'], 'la búsqueda mira también la unidad');
  assert.deepEqual(temasParaRelacionar(room, null, 'zzz'), []);
  assert.deepEqual(opcionesUbicacion(room).map(op => op.value), ['all', 'none', 'u1', 'cel', 'nut', 'u2', 'cad']);
  assert.equal(textoLugar(material(), room), 'Seres vivos · La célula');
  assert.equal(textoLugar(material({ unitId: 'otra' }), room), 'Sin unidad ni tema');
  assert.equal(tipoMaterial(material({ contentKind: 'TEXT' })), 'TXT');
  assert.equal(tipoMaterial(material({ extension: undefined })), 'DOC');
});

test('el plan muestra en un tema los materiales relacionados con él', () => {
  const { recursosDelTema } = loadTsModule('apps/web/src/features/curriculum/plan/recorrido.ts');
  const room = aula();
  const data = { materials: [material({ id: 'origen' }), material({ id: 'rel', topicId: 'nut', relatedTopicIds: ['cad'] }),
    material({ id: 'rel-borrado', topicId: 'nut', relatedTopicIds: ['cad'], deleted: true })], activities: [] };
  assert.deepEqual(recursosDelTema(data, room.units[1], room.units[1].topics[0]).materials.map(item => item.id), ['rel']);
  assert.deepEqual(recursosDelTema(data, room.units[0], room.units[0].topics[0]).materials.map(item => item.id), ['origen']);
});

function biblioteca(props) {
  const { BibliotecaRediseno } = loadTsModule('apps/web/src/features/materials/catalog/BibliotecaRediseno.tsx');
  return hookView(BibliotecaRediseno, { reload: async () => {}, ...props });
}
const api = (materials, extra = {}) => ({ list: async () => materials, listActivities: async () => [], fileUrl: id => `/archivos/${id}`, change: async () => {}, ...extra });

test('docente de un aula activa: sube y relaciona; estudiante y aula archivada no', async () => {
  for (const [room, escribe] of [[aula(), true], [aula({ role: 'student' }), false], [aula({ archived: true }), false]]) {
    const subidas = [];
    const view = biblioteca({ api: api([material()]), room, onUpload: () => subidas.push(1) });
    try {
      await view.flush();
      const subir = boton(view.tree, /^Subir material$/);
      assert.equal(Boolean(subir), escribe, `subir ${room.role} archivada=${room.archived}`);
      subir?.props.onClick();
      assert.equal(subidas.length, escribe ? 1 : 0);
      boton(view.tree, /^Abrir material: Guía de células$/).props.onClick(); await view.flush();
      const lector = deTipo(view.tree, 'LectorMaterial');
      assert.ok(lector);
      assert.equal(Boolean(lector.props.onRelate), escribe);
    } finally { view.close(); }
  }
});

test('un material borrado o que no aprobó la revisión no se abre; la lista dice por qué', async () => {
  const view = biblioteca({ api: api([material({ id: 'b', title: 'Borrado', deleted: true, deletionPending: true }),
    material({ id: 'r', title: 'Retenido', ready: false })]), room: aula() });
  try {
    await view.flush();
    assert.equal(boton(view.tree, /^Abrir material:/), undefined);
    assert.match(text(view.tree), /El borrado del archivo está pendiente/);
    assert.match(text(view.tree), /la revisión de seguridad no permite descargarlo/);
    assert.match(text(view.tree), /2 materiales/);
  } finally { view.close(); }
});

test('el material pedido desde afuera se abre si está listo; uno que no existe se avisa', async () => {
  let view = biblioteca({ api: api([material(), material({ id: 'otro', title: 'Otro' })]), room: aula(), targetMaterialId: 'otro' });
  try {
    await view.flush(); await view.flush();
    assert.equal(deTipo(view.tree, 'LectorMaterial')?.props.material.id, 'otro');
  } finally { view.close(); }
  view = biblioteca({ api: api([material()]), room: aula(), targetMaterialId: 'ajeno' });
  try {
    await view.flush();
    assert.equal(deTipo(view.tree, 'LectorMaterial'), undefined);
    assert.match(text(view.tree), /El material ya no está disponible para tu cuenta\./);
  } finally { view.close(); }
});

test('sin materiales o sin coincidencias, el estado vacío lo dice; un error se puede reintentar', async () => {
  let llamadas = 0;
  const view = biblioteca({ api: api([], { list: async () => { if (++llamadas === 1) throw new Error('No pudimos cargar la Biblioteca.'); return []; } }), room: aula({ role: 'student' }) });
  try {
    await view.flush();
    assert.match(text(view.tree), /No pudimos cargar la Biblioteca\./);
    await boton(view.tree, /^Actualizar Biblioteca$/).props.onClick(); await view.flush();
    assert.equal(llamadas, 2);
    assert.equal(deTipo(view.tree, 'EstadoVacio').props.titulo, 'La biblioteca está vacía');
    assert.match(text(view.tree), /Cuando tu docente suba materiales/);
  } finally { view.close(); }
});

test('al volver a leer tras publicar, el docente ve «Material publicado.»; el estudiante no', async () => {
  for (const [role, avisa] of [['teacher', true], ['student', false]]) {
    let lista = [material()];
    const props = { api: api([], { list: async () => lista }), room: aula({ role }), reload: async () => {} };
    const { BibliotecaRediseno } = loadTsModule('apps/web/src/features/materials/catalog/BibliotecaRediseno.tsx');
    const view = hookView(BibliotecaRediseno, props);
    const buscar = () => descendants(view.tree, n => n.type === 'input' && n.props.type === 'search')[0];
    try {
      await view.flush();
      assert.doesNotMatch(text(view.tree), /Material publicado\./, 'la primera lectura no avisa');
      lista = [material(), material({ id: 'm2', title: 'Mapa de nutrición' })];
      props.room = aula({ role, revision: '5' });
      buscar().props.onChange({ target: { value: ' ' } }); await view.flush();
      buscar().props.onChange({ target: { value: '' } }); await view.flush();
      assert.equal(/Material publicado\./.test(text(view.tree)), avisa);
    } finally { view.close(); }
  }
});

function lector(props) {
  const { LectorMaterial } = loadTsModule('apps/web/src/features/materials/reader/LectorMaterial.tsx');
  return hookView(LectorMaterial, { room: aula(), onClose() {}, ...props });
}

test('el lector: abre si se puede previsualizar, descarga si está listo y muestra dónde más está y en qué se usa', async () => {
  const view = lector({ api: api([], { listActivities: async () => [{ id: 'act', title: 'Informe' }, { id: 'otra', title: 'Otra' }] }),
    material: material({ relatedTopicIds: ['cad'], activityIds: ['act'] }), onRelate() {} });
  try {
    await view.flush();
    assert.equal(enlace(view.tree, /^Abrir archivo$/).props.href, '/archivos/f');
    assert.equal(enlace(view.tree, /^Descargar material$/).props.href, '/archivos/f');
    assert.match(text(view.tree), /También en.*Cadenas tróficas/);
    assert.match(text(view.tree), /Se usa en.*Informe/);
    assert.doesNotMatch(text(view.tree), /Otra/);
    assert.ok(boton(view.tree, /^Relacionar con otros temas$/));
  } finally { view.close(); }
  const texto = lector({ api: api([]), material: material({ contentKind: 'TEXT', body: 'Cuerpo de la lectura', ready: false }) });
  try {
    await texto.flush();
    assert.equal(enlace(texto.tree, /Abrir archivo/), undefined);
    assert.equal(enlace(texto.tree, /Descargar/), undefined, 'sin revisión aprobada no se descarga');
    assert.equal(boton(texto.tree, /Relacionar/), undefined, 'sin onRelate (estudiante) no se relaciona');
    assert.match(text(texto.tree), /Vista previa.*Cuerpo de la lectura/);
  } finally { texto.close(); }
});

function relacionar(props) {
  const { RelacionarTemas } = loadTsModule('apps/web/src/features/materials/catalog/RelacionarTemas.tsx');
  return hookView(RelacionarTemas, { room: aula(), onClose() {}, onSaved() {}, ...props });
}
const marcas = tree => descendants(tree, n => n.type?.name === 'Marca');

test('relacionar: no ofrece el de origen, guarda exactamente lo elegido con la revisión y descarta temas que ya no están', async () => {
  const cambios = [], guardados = [];
  const view = relacionar({ api: api([], { change: async (...args) => { cambios.push(args); } }),
    material: material({ relatedTopicIds: ['nut', 'quitado'] }), onSaved: cantidad => { guardados.push(cantidad); } });
  try {
    await view.flush();
    assert.deepEqual(marcas(view.tree).map(text), ['Nutrición', 'Cadenas tróficas'], 'el tema de origen (La célula) no se ofrece');
    assert.deepEqual(marcas(view.tree).map(n => n.props.checked), [true, false]);
    marcas(view.tree)[1].props.onChange(); marcas(view.tree)[0].props.onChange(); await view.flush();
    await boton(deTipo(view.tree, "Dialogo").props.pie, /^Guardar temas$/).props.onClick(); await view.flush(); await view.flush();
    assert.deepEqual(cambios, [['aula', '4', { action: 'relate', id: 'm', topicIds: ['cad'] }]]);
    assert.deepEqual(guardados, [1]);
  } finally { view.close(); }
});

test('relacionar: un conflicto de revisión se explica y no se da por guardado', async () => {
  const guardados = [];
  const conflicto = Object.assign(new Error('CONFLICT'), { code: 'CONFLICT' });
  const view = relacionar({ api: api([], { change: async () => { throw conflicto; } }), material: material(), onSaved: () => guardados.push(1) });
  try {
    await view.flush();
    await boton(deTipo(view.tree, "Dialogo").props.pie, /^Guardar temas$/).props.onClick(); await view.flush();
    assert.match(text(view.tree), /El aula cambió mientras elegías/);
    assert.deepEqual(guardados, []);
    assert.equal(boton(deTipo(view.tree, "Dialogo").props.pie, /^Guardar temas$/).props.ocupado, false, 'se puede volver a intentar');
  } finally { view.close(); }
});

test('la biblioteca nueva va fuera de la isla, subir sigue con el diálogo anterior y su hoja cumple las reglas de la capa', () => {
  const aulaFuente = fs.readFileSync('apps/web/src/application/workflows/classroom-workspace/ClassroomWorkspace.tsx', 'utf8');
  const fuera = aulaFuente.indexOf('{bibliotecaDelAula}'), isla = aulaFuente.indexOf('<IslaAnterior clase=');
  assert.ok(fuera > 0 && fuera < isla);
  assert.match(aulaFuente, /<BibliotecaRediseno\b/);
  assert.match(aulaFuente, /upload\?\.tab === tab && teacher && !room\.archived \? \(\s*<Library[\s\S]*?presentation="upload"/);
  assert.match(aulaFuente, /onUpload=\{teacher && !room\.archived \? \(\) => setUpload\(\{ tab: 'library', context: null \}\)/);
  assert.doesNotMatch(aulaFuente, /openUpload=/, 'Inicio pide subir con el estado de la pantalla, no con el catálogo anterior');
  const hoja = fs.readFileSync('apps/web/src/features/materials/styles/rediseno/biblioteca.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectores = [...hoja.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map(m => m[2].trim()).filter(Boolean);
  assert.ok(selectores.length > 20);
  for (const selector of selectores) for (const parte of selector.split(/,(?![^(]*\))/)) assert.match(parte.trim(), /^\.fmr /, parte);
  assert.deepEqual([...new Set([...hoja.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]).filter(v => !v.startsWith('--fmr-')))], []);
  assert.match(fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /@import "\.\.\/\.\.\/\.\.\/features\/materials\/styles\/rediseno\/biblioteca\.css";/);
});
