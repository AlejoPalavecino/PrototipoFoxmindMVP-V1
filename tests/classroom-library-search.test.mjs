import { libraryFixtureView } from './helpers/frontend-feature-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

const materials = [
  { id: 'a', title: 'Guía de Literatura', fileName: 'guia.pdf', fileId: 'f1', sizeBytes: 20, ready: true, previewable: true, unitId: null },
  { id: 'b', title: 'Cuentos breves', fileName: 'cuentos.pdf', fileId: 'f2', sizeBytes: 30, ready: true, previewable: true, unitId: null },
];
const nodes = (view, predicate) => descendants(view.tree, predicate);
// Cada fila se dibuja con su componente (FilaMaterial), que no tiene estado.
const filas = view => nodes(view, node => node.type?.name === 'FilaMaterial').map(node => node.type(node.props));
const articles = view => descendants(filas(view), node => node.type === 'article' && node.props['data-material-id']);
const abrir = (view, titulo) => descendants(filas(view), node => node.type === 'button' && node.props['aria-label'] === `Abrir material: ${titulo}`)[0];
async function library(rows = materials, targetMaterialId, units = []) {
  const calls = [];
  const { BibliotecaRediseno } = loadTsModule('apps/web/src/features/materials/catalog/BibliotecaRediseno.tsx');
  const api = { call: async (...args) => { calls.push(args); return structuredClone(rows); }, fileUrl: id => `/fixture/${id}` };
  const props = { api, room: { id: 'room', role: 'student', archived: false, units, revision: '1' }, reload: async () => {}, targetMaterialId };
  const view = libraryFixtureView(BibliotecaRediseno, props);
  await view.flush();
  return { view, calls, props };
}
const search = view => nodes(view, n => n.type === 'input' && (n.props.type === 'search' || /buscar|búsqueda|busqueda/i.test(`${n.props.placeholder ?? ''} ${n.props['aria-label'] ?? ''}`)))[0];

test('abrir un material presenta una página de lectura y volver conserva la búsqueda',async()=>{
 const {view}=await library();try{search(view).props.onChange({target:{value:'Guía'}});await view.flush();abrir(view,'Guía de Literatura').props.onClick();await view.flush();const reader=nodes(view,n=>n.type?.name==='LectorMaterial')[0];assert.ok(reader);assert.equal(reader.props.material.id,'a');assert.equal(reader.props.onRetirar,undefined);reader.props.onClose();await view.flush();assert.equal(nodes(view,n=>n.type?.name==='LectorMaterial').length,0);assert.equal(search(view).props.value,'Guía');}finally{view.close();}
});

test('biblioteca busca por tipo y nombres de unidad o tema sin solicitudes nuevas',async()=>{
 const units = [{ id: 'u1', name: 'Narrativa', topics: [{ id: 't1', name: 'Relatos fantásticos' }] }];
 const rows=[{...materials[0],extension:'pdf',contentKind:'FILE',unitId:'u1',topicId:'t1'},{...materials[1],contentKind:'TEXT'}];
 const {view,calls}=await library(rows, undefined, units);try{
  search(view).props.onChange({target:{value:'PDF'}});await view.flush();assert.deepEqual(articles(view).map(n=>n.props['data-material-id']),['a']);
  search(view).props.onChange({target:{value:'texto'}});await view.flush();assert.deepEqual(articles(view).map(n=>n.props['data-material-id']),['b']);
  for (const value of ['Narrativa', 'relatos fantasticos']) {
    search(view).props.onChange({target:{value}});await view.flush();assert.deepEqual(articles(view).map(n=>n.props['data-material-id']),['a']);
  }
  search(view).props.onChange({target:{value:''}});await view.flush();assert.equal(articles(view).length,2);assert.equal(calls.length,1);
 }finally{view.close();}
});

test('biblioteca filtra títulos localmente y recupera sus acciones al limpiar', async () => {
  const { view, calls } = await library();
  try {
    assert.deepEqual(articles(view).map(n => n.props['data-material-id']), ['a', 'b']);
    assert.ok(search(view), 'la búsqueda debe tener un nombre accesible');
    search(view).props.onChange({ target: { value: '  CUENTOS  ' } }); await view.flush();
    assert.deepEqual(articles(view).map(n => n.props['data-material-id']), ['b']);
    assert.ok(abrir(view, 'Cuentos breves'), 'el lector sigue disponible');
    search(view).props.onChange({ target: { value: 'inexistente' } }); await view.flush();
    assert.equal(articles(view).length, 0);
    assert.equal(nodes(view, n => n.type?.name === 'EstadoVacio')[0].props.titulo, 'Ningún material coincide');
    search(view).props.onChange({ target: { value: '' } }); await view.flush();
    assert.deepEqual(articles(view).map(n => n.props['data-material-id']), ['a', 'b']);
    assert.equal(calls.length, 1, 'filtrar no solicita ni modifica datos');
  } finally { view.close(); }
});

test('un enlace profundo posterior deja visible el material aunque la búsqueda anterior lo excluya', async () => {
  const { view, props, calls } = await library();
  try {
    search(view).props.onChange({ target: { value: 'Guía' } }); await view.flush();
    assert.deepEqual(articles(view).map(n => n.props['data-material-id']), ['a']);
    props.targetMaterialId = 'b';
    search(view).props.onChange({ target: { value: 'Guía ' } }); await view.flush();
    assert.equal(articles(view).find(n => n.props['data-material-id'] === 'b')?.props.tabIndex, -1, 'el destino debe poder recibir foco');
    assert.equal(calls.length, 1);
  } finally { view.close(); }
});

test('Biblioteca combina una búsqueda con el filtro local de unidad o tema', async () => {
  const units = [{ id: 'u1', name: 'Narrativa', topics: [{ id: 't1', name: 'Cuento' }] }];
  const { view, calls } = await library([{ ...materials[0], unitId: 'u1', topicId: 't1' }, materials[1]], undefined, units);
  const ids = () => articles(view).map(n => n.props['data-material-id']);
  try {
    assert.equal(nodes(view, n => n.type === 'input' && n.props.type === 'search').length, 1);
    const filters = nodes(view, n => n.type?.name === 'Desplegable');
    assert.equal(filters.length, 1);
    for (const [value, expected] of [['t1', ['a']], ['u1', ['a']], ['none', ['b']], ['all', ['a', 'b']]]) {
      filters[0].props.onChange(value);
      await view.flush();
      assert.deepEqual(ids(), expected);
    }
    filters[0].props.onChange('t1');
    search(view).props.onChange({ target: { value: 'Cuentos' } });
    await view.flush();
    assert.deepEqual(ids(), []);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][1], 'GET');
  } finally { view.close(); }
});

test('biblioteca vacía conserva su mensaje inicial y enlace profundo queda visible al entrar', async () => {
  const empty = await library([]);
  try { assert.equal(nodes(empty.view, n => n.type?.name === 'EstadoVacio')[0].props.titulo, 'La biblioteca está vacía'); assert.equal(empty.calls.length, 1); }
  finally { empty.view.close(); }
  const target = await library(materials, 'b');
  try { assert.equal(articles(target.view).find(n => n.props['data-material-id'] === 'b')?.props.tabIndex, -1); }
  finally { target.view.close(); }
});
