// Corte 5 del rediseño, parte 5e.3: el muro del aula con el diseño nuevo. Conserva título, tipo, editar y borrar (AU-8),
// suma «Docente», «Fijado» (AU-7) y a quién responde (5e.2). Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

globalThis.requestAnimationFrame ??= callback => { callback(0); return 0; };

const modelo = () => loadTsModule('apps/web/src/features/communication/muro/muro.ts');
const text = node => typeof node === 'string' ? node : typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('')
  : node?.props ? [node.props.titulo, text(node.props.children)].filter(Boolean).join('') : '';
const esBoton = n => n.type === 'button' || n.type?.name === 'Boton';
const boton = (tree, re) => descendants(tree, n => esBoton(n) && (re.test(text(n)) || re.test(n.props['aria-label'] ?? '')))[0];
const deTipo = (tree, nombre) => descendants(tree, n => n.type?.name === nombre);

const contenido = (id, extra = {}) => ({ id, authorName: 'Ana Alumna', initials: 'AA', body: `Texto ${id}`, createdAt: '2026-12-09T10:00:00Z',
  editedAt: null, removedAt: null, canEdit: false, canRemove: false, authorRole: 'student', replyToId: null, replyToName: null, ...extra });
const post = (id, extra = {}) => ({ ...contenido(id), title: `Título ${id}`, type: 'QUERY', replies: [], replyCount: 0,
  repliesNextCursor: null, repliesPreviousCursor: null, pinnedAt: null, canPin: false, ...extra });
const aula = (extra = {}) => ({ id: 'aula', name: 'Ciencias', revision: '4', role: 'teacher', archived: false, units: [], ...extra });

test('la fijada encabeza el muro sin repetirse, también al sumar páginas y respuestas', () => {
  const { publicacionesDelMuro, sumarPagina, sumarRespuestas } = modelo();
  const fijada = post('f', { pinnedAt: '2026-12-09T11:00:00Z' });
  const data = { revision: '1', posts: [post('a'), fijada, post('b')], nextCursor: 'c', pinned: fijada };
  assert.deepEqual(publicacionesDelMuro(data).map(p => p.id), ['f', 'a', 'b']);
  assert.deepEqual(publicacionesDelMuro({ ...data, posts: [post('a')] }).map(p => p.id), ['f', 'a'], 'aunque esté en otra página');
  assert.deepEqual(publicacionesDelMuro({ ...data, pinned: null }).map(p => p.id), ['a', 'f', 'b']);
  const mas = sumarPagina({ ...data, posts: [post('a')] }, { revision: '2', posts: [post('a'), fijada, post('c')], nextCursor: null, pinned: null });
  assert.deepEqual(mas.posts.map(p => p.id), ['a', 'c'], 'ni la fijada ni lo ya visto se repiten');
  assert.equal(mas.pinned.id, 'f');
  assert.equal(mas.revision, '2');
  const pagina = { revision: '3', postId: 'f', replies: [contenido('r2')], nextCursor: null, previousCursor: 'p' };
  const con = sumarRespuestas(data, 'f', pagina, 'next');
  assert.deepEqual(con.pinned.replies.map(r => r.id), ['r2'], 'la fijada recibe sus respuestas');
  assert.equal(con.posts[1].repliesNextCursor, null);
  assert.equal(sumarRespuestas(data, 'f', pagina, 'previous').posts[1].repliesPreviousCursor, 'p');
});

test('textos: cuándo, respuestas, primer nombre, color del avatar y lo que dice publicar según el rol', () => {
  const { cuandoMuro, textoRespuestas, primerNombre, colorAvatar, textosComposer } = modelo();
  const ahora = new Date('2026-12-09T15:00:00');
  assert.equal(cuandoMuro(new Date('2026-12-09T14:59:40').toISOString(), ahora), 'Recién');
  assert.equal(cuandoMuro(new Date('2026-12-09T14:20:00').toISOString(), ahora), 'Hace 40 min');
  assert.equal(cuandoMuro(new Date('2026-12-09T11:00:00').toISOString(), ahora), 'Hace 4 h');
  assert.equal(cuandoMuro(new Date('2026-12-08T18:20:00').toISOString(), ahora), 'Ayer, 18:20');
  assert.equal(cuandoMuro(new Date('2026-12-01T09:00:00').toISOString(), ahora), '1 dic');
  assert.equal(textoRespuestas(1), '1 respuesta');
  assert.equal(textoRespuestas(3), '3 respuestas');
  assert.equal(primerNombre('  Lucía Demo '), 'Lucía');
  assert.equal(colorAvatar({ authorName: 'Lucía Demo', authorRole: 'teacher' }), 4);
  assert.ok([1, 2, 3].includes(colorAvatar({ authorName: 'Ana Alumna', authorRole: 'student' })));
  assert.equal(colorAvatar({ authorName: 'Ana Alumna', authorRole: 'student' }), colorAvatar({ authorName: 'Ana Alumna', authorRole: 'student' }));
  assert.equal(textosComposer('teacher').alcance, 'Lo ve toda el aula.');
  assert.equal(textosComposer('student').alcance, 'Lo ven tu docente y tu grupo.');
});

function publicacion(props) {
  const { PublicacionMuro } = loadTsModule('apps/web/src/features/communication/muro/PublicacionMuro.tsx');
  const llamadas = [];
  const view = hookView(PublicacionMuro, { fijada: false, archivada: false, ocupado: false, seleccion: null, respondiendo: null,
    onResponder: r => llamadas.push(['responder', r]), onCancelarRespuesta: () => llamadas.push(['cancelar']), onEnviarRespuesta: async () => {},
    onAccion: a => llamadas.push([a.tipo, a.contenido.id, a.respuesta]), onMas: s => llamadas.push(['mas', s]), ...props });
  return { view, llamadas };
}

test('una publicación: tipo, «Docente», «Fijado», a quién responde y sólo las acciones que el contrato permite', async () => {
  const respuesta = contenido('r1', { authorName: 'Lucía Demo', authorRole: 'teacher', replyToId: 'r0', replyToName: 'Ana Alumna', canEdit: true, canRemove: true });
  const { view, llamadas } = publicacion({ fijada: true, post: post('p', { type: 'NOTICE', authorName: 'Lucía Demo', authorRole: 'teacher',
    canEdit: true, canRemove: true, canPin: true, pinnedAt: '2026-12-09T11:00:00Z', replies: [respuesta], replyCount: 1 }) });
  try {
    await view.flush();
    const todo = text(view.tree);
    assert.match(todo, /Aviso/);
    assert.match(todo, /Docente/);
    assert.match(todo, /Fijado/);
    assert.match(todo, /Título p/, 'se conserva el título (AU-8)');
    assert.match(todo, /1 respuesta/);
    assert.match(todo, /Ana/, 'la respuesta nombra a quién contesta');
    boton(view.tree, /^Desfijar publicación$/).props.onClick();
    boton(view.tree, /^Editar publicación$/).props.onClick();
    boton(view.tree, /^Eliminar publicación$/).props.onClick();
    boton(view.tree, /^Editar respuesta$/).props.onClick();
    boton(view.tree, /^Responder a Lucía Demo$/).props.onClick();
    boton(view.tree, /^Responder publicación$/).props.onClick();
    assert.deepEqual(llamadas, [['desfijar', 'p', false], ['editar', 'p', false], ['borrar', 'p', false], ['editar', 'r1', true],
      ['responder', { postId: 'p', a: { id: 'r1', nombre: 'Lucía Demo' } }], ['responder', { postId: 'p', a: null }]]);
  } finally { view.close(); }
});

test('sin permisos, en un aula archivada o borrada no hay acciones; la borrada dice «Contenido eliminado»', async () => {
  for (const [props, responde] of [[{ post: post('p') }, true], [{ post: post('p', { canEdit: true, canPin: true }), archivada: true }, false],
    [{ post: post('p', { removedAt: '2026-12-09T12:00:00Z', body: null, title: null }) }, false]]) {
    const { view } = publicacion(props);
    try {
      await view.flush();
      for (const re of [/^Editar/, /^Eliminar/, /^Fijar/, /^Desfijar/]) assert.equal(boton(view.tree, re), undefined, `${re} ${JSON.stringify(props.archivada)}`);
      assert.equal(Boolean(boton(view.tree, /^Responder publicación$/)), responde);
    } finally { view.close(); }
  }
  const { view } = publicacion({ post: post('p', { removedAt: '2026-12-09T12:00:00Z', body: null, title: null }) });
  try { await view.flush(); assert.match(text(view.tree), /Contenido eliminado/); } finally { view.close(); }
});

// Traídas del muro anterior (Wall.tsx) al retirarlo: escape del contenido y largo del título en caracteres reales.
test('el contenido se muestra como texto y lo borrado no deja título ni mensaje', () => {
  const { PublicacionMuro } = loadTsModule('apps/web/src/features/communication/muro/PublicacionMuro.tsx');
  const props = { fijada: false, archivada: false, ocupado: false, seleccion: null, respondiendo: null,
    onResponder() {}, onCancelarRespuesta() {}, onEnviarRespuesta: async () => {}, onAccion() {}, onMas() {} };
  const peligroso = post('p', { authorName: '<img src=x onerror=alert(1)>', initials: '<>', title: '<script>literal title</script>',
    body: '<script>alert(1)</script>\nPlain & safe', replies: [contenido('r', { body: '<b>respuesta</b>' })], replyCount: 1 });
  const html = renderToStaticMarkup(React.createElement(PublicacionMuro, { ...props, post: peligroso }));
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;\nPlain &amp; safe/);
  assert.match(html, /&lt;script&gt;literal title&lt;\/script&gt;/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /&lt;b&gt;respuesta&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<script|<img|<b>/);
  const borrada = renderToStaticMarkup(React.createElement(PublicacionMuro, { ...props, post: { ...peligroso, removedAt: '2026-12-09T13:00:00Z' } }));
  assert.match(borrada, /Contenido eliminado/);
  assert.doesNotMatch(borrada, /Plain &amp; safe|literal title/);
});

test('el título se cuenta en caracteres reales y la respuesta no lleva título', async () => {
  const { FormularioPublicacion } = loadTsModule('apps/web/src/features/communication/muro/ComponerMuro.tsx');
  const llamadas = [];
  const view = hookView(FormularioPublicacion, { id: 'muro', accion: 'Publicar', ocupado: false, onGuardar: async (...a) => { llamadas.push(a); return true; } });
  try {
    await view.flush();
    const enviar = () => descendants(view.tree, n => n.type === 'form')[0].props.onSubmit({ preventDefault() {} });
    const campo = nombre => descendants(view.tree, n => (n.type === 'input' && n.props.name === 'title' && nombre === 'title') || (n.type === 'textarea' && nombre === 'body'))[0];
    campo('body').props.onChange({ target: { value: 'Mensaje' } });
    await view.flush(); enviar(); assert.equal(llamadas.length, 0, 'sin título no se publica');
    campo('title').props.onChange({ target: { value: '😀'.repeat(121) } });
    await view.flush(); enviar(); assert.equal(llamadas.length, 0, '121 emojis superan los 120 caracteres');
    assert.match(text(view.tree), /El título admite hasta 120 caracteres/);
    campo('title').props.onChange({ target: { value: '😀'.repeat(120) } });
    await view.flush(); enviar(); await view.flush();
    assert.deepEqual(llamadas, [['Mensaje', '😀'.repeat(120)]], '120 emojis son 120 caracteres aunque ocupen 240 unidades');
  } finally { view.close(); }
  const respuesta = hookView(FormularioPublicacion, { id: 'r', accion: 'Responder', ocupado: false, conTitulo: false, onGuardar: async () => true });
  try { await respuesta.flush(); assert.equal(descendants(respuesta.tree, n => n.type === 'input' && n.props.name === 'title').length, 0); }
  finally { respuesta.close(); }
});

test('una respuesta guardada cierra el formulario aunque falle la relectura del aula', async () => {
  const data = { revision: '7', posts: [post('a')], nextCursor: null, pinned: null };
  const llamadas = [];
  const view = muro({ api: cliente(data, llamadas), room: aula({ role: 'student' }), reload: async () => { throw new Error('sin red'); } });
  try {
    await view.flush();
    deTipo(view.tree, 'PublicacionMuro')[0].props.onResponder({ postId: 'a', a: null });
    await view.flush();
    await deTipo(view.tree, 'PublicacionMuro')[0].props.onEnviarRespuesta('Respuesta sintética');
    await view.flush();
    assert.equal(llamadas.filter(([m]) => m === 'POST').length, 1);
    assert.deepEqual(llamadas.find(([m]) => m === 'POST')[2], { revision: '7', operation: { action: 'reply', postId: 'a', body: 'Respuesta sintética' } });
    assert.equal(deTipo(view.tree, 'PublicacionMuro')[0].props.respondiendo, null);
    assert.match(text(view.tree), /La publicación se guardó, pero todavía no se pudo actualizar el Muro\./);
  } finally { view.close(); }
});

function muro(props) {
  const { MuroRediseno } = loadTsModule('apps/web/src/features/communication/muro/MuroRediseno.tsx');
  return hookView(MuroRediseno, { reload: async () => {}, ...props });
}
const cliente = (data, llamadas = [], falla = null) => ({ call: async (path, method = 'GET', body) => {
  llamadas.push([method, path, body]);
  if (method === 'POST' && falla) throw new Error(falla);
  return path.includes('/replies') ? { revision: data.revision, postId: 'p', replies: [], nextCursor: null, previousCursor: null } : data;
} });

test('publicar va en línea, con título y mensaje, para quien escribe; el aula archivada sólo se lee', async () => {
  const data = { revision: '7', posts: [post('a')], nextCursor: null, pinned: null };
  for (const [room, escribe] of [[aula(), true], [aula({ role: 'student' }), true], [aula({ archived: true }), false]]) {
    const llamadas = [];
    const view = muro({ api: cliente(data, llamadas), room });
    try {
      await view.flush();
      const formulario = deTipo(view.tree, 'FormularioPublicacion')[0];
      assert.equal(Boolean(formulario), escribe);
      assert.equal(text(view.tree).includes('el muro queda para leer'), !escribe);
      if (!formulario) continue;
      assert.equal(formulario.props.pie, room.role === 'teacher' ? 'Lo ve toda el aula.' : 'Lo ven tu docente y tu grupo.');
      assert.equal(await formulario.props.onGuardar('Hola grupo', 'Aviso'), true);
      await view.flush();
      assert.deepEqual(llamadas.find(([method]) => method === 'POST'), ['POST', '/aula/wall', { revision: '7', operation: { action: 'publish', title: 'Aviso', body: 'Hola grupo' } }]);
      assert.match(text(view.tree), room.role === 'teacher' ? /Aviso publicado en el aula\./ : /Consulta publicada en el aula\./);
      assert.ok(llamadas.filter(([method]) => method === 'GET').length >= 2, 'relee el muro después de guardar');
    } finally { view.close(); }
  }
});

test('fijar, responder a una respuesta y un error del servidor que pide actualizar', async () => {
  const fijada = post('f', { pinnedAt: '2026-12-09T11:00:00Z', canPin: true });
  const data = { revision: '7', posts: [post('a', { canPin: true }), fijada], nextCursor: null, pinned: fijada };
  const llamadas = [];
  const view = muro({ api: cliente(data, llamadas), room: aula() });
  try {
    await view.flush();
    const posts = deTipo(view.tree, 'PublicacionMuro');
    assert.deepEqual(posts.map(p => [p.props.post.id, p.props.fijada]), [['f', true], ['a', false]]);
    posts[1].props.onAccion({ tipo: 'fijar', contenido: posts[1].props.post, respuesta: false });
    await view.flush();
    assert.deepEqual(llamadas.find(([m]) => m === 'POST')[2], { revision: '7', operation: { action: 'pin', id: 'a' } });
    assert.match(text(view.tree), /la anterior dejó de estar fijada/);
    deTipo(view.tree, 'PublicacionMuro')[1].props.onResponder({ postId: 'a', a: { id: 'r1', nombre: 'Ana Alumna' } });
    await view.flush();
    await deTipo(view.tree, 'PublicacionMuro')[1].props.onEnviarRespuesta('Sí');
    await view.flush();
    assert.deepEqual(llamadas.filter(([m]) => m === 'POST').at(-1)[2].operation, { action: 'reply', postId: 'a', body: 'Sí', replyToId: 'r1' });
    assert.equal(deTipo(view.tree, 'PublicacionMuro')[1].props.respondiendo, null, 'la respuesta enviada cierra el formulario');
  } finally { view.close(); }
  const conflicto = muro({ api: cliente(data, [], 'Alguien cambió el aula.'), room: aula() });
  try {
    await conflicto.flush();
    assert.equal(await deTipo(conflicto.tree, 'FormularioPublicacion')[0].props.onGuardar('Hola', 'T'), false, 'lo escrito se conserva');
    await conflicto.flush();
    assert.match(text(conflicto.tree), /Alguien cambió el aula\. Actualizá el Muro/);
    assert.ok(boton(conflicto.tree, /^Actualizar Muro$/));
  } finally { conflicto.close(); }
});

test('el aula monta el muro nuevo fuera de la isla y la hoja respeta la capa del rediseño', () => {
  const aulaFuente = fs.readFileSync('apps/web/src/application/workflows/classroom-workspace/Aula.tsx', 'utf8');
  assert.match(aulaFuente, /<MuroRediseno api=\{api\} room=\{room\} reload=\{load\} active=\{tab === 'wall'\}/);
  assert.doesNotMatch(aulaFuente, /<Wall\b/, 'el muro anterior ya no se monta en el aula');
  assert.ok(aulaFuente.indexOf('{muroDelAula}') > 0 && !aulaFuente.includes('IslaAnterior'), 'el aula ya no tiene isla (7e)');
  const hoja = fs.readFileSync('apps/web/src/features/communication/styles/rediseno/muro.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectores = [...hoja.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map(m => m[2].trim()).filter(Boolean);
  assert.ok(selectores.length > 20);
  for (const selector of selectores) for (const parte of selector.split(/,(?![^(]*\))/)) assert.match(parte.trim(), /^\.fmr /, parte);
  assert.deepEqual([...new Set([...hoja.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]).filter(v => !v.startsWith('--fmr-')))], []);
  assert.doesNotMatch(hoja, /outline:\s*none/);
  assert.match(fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /@import "\.\.\/\.\.\/\.\.\/features\/communication\/styles\/rediseno\/muro\.css";/);
});
