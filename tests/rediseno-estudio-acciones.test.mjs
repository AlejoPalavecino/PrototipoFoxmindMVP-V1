// Corte 11, parte 11m (TASK-013): acciones en el hilo de la carpeta. «Se apoyó en» con el pasaje de cada fuente (11k),
// «Guardar como apunte» (`SAVE_TURN_AS_NOTE`, 11l) y «Deshacer» al descartar un borrador (anexo E §5.3), sin cambiar el contrato.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const presentation = 'apps/web/src/features/study/conversations/presentation/';
const nombres = { sources: [{ id: 'src', version: '2', title: 'Capítulo 3.pdf' }], attachments: [{ id: 'adj', name: 'Mis notas.docx' }] };

test('cited passages turn into «Se apoyó en»; an answer from before 11k keeps «Fuentes consultadas»', () => {
  const { citasTurno } = loadTsModule(presentation + 'study-turn-actions.tsx');
  assert.deepEqual(citasTurno([{ id: 'src', version: '2', locator: 'pág. 12', quote: 'La célula es la unidad.' }, { id: 'adj', version: '1', quote: 'Nota mía' }], nombres), [
    { id: 'src:2', nombre: 'Capítulo 3.pdf', donde: 'pág. 12', extracto: 'La célula es la unidad.' },
    { id: 'adj:1', nombre: 'Mis notas.docx', extracto: 'Nota mía' },
  ]);
  assert.equal(citasTurno([{ id: 'src', version: '2', quote: 'Algo' }, { id: 'src', version: '1' }], nombres), null, 'si falta un pasaje, no se mezclan los dos estilos');
  assert.equal(citasTurno([{ id: 'src', version: '9', quote: 'Algo' }], nombres)[0].nombre, 'Fuente no disponible', 'la versión exacta, como en el diálogo');
  assert.equal(citasTurno([], nombres), null);
});

test('only a text answer of Foxy offers «Guardar como apunte», and a saved one says so instead', () => {
  const { AccionesTurno, turnoGuardable } = loadTsModule(presentation + 'study-turn-actions.tsx');
  const texto = { id: 't1', role: 'assistant', content: 'La mitosis tiene cuatro fases.' };
  assert.equal(turnoGuardable(texto), true);
  assert.equal(turnoGuardable({ ...texto, content: '', creationId: 'c', generation: { requestId: 'r' } }, true), true, 'una explicación, como en la API');
  for (const turno of [{ ...texto, role: 'user' }, { ...texto, id: undefined }, { ...texto, practiceId: 'p' }, { ...texto, examId: 'e' }, { ...texto, creationId: 'c' },
    { ...texto, content: '  ' }, { ...texto, generation: { requestId: 'r' } }]) assert.equal(turnoGuardable(turno), false, JSON.stringify(turno));
  const guardados = [];
  const arbol = AccionesTurno({ turn: texto, nombres, onSources() {}, onGuardar: id => guardados.push(id), deshabilitado: false });
  const boton = descendants(arbol, node => node.type?.name === 'Boton')[0];
  assert.match(renderToStaticMarkup(boton), /Guardar como apunte/);
  boton.props.onClick();
  assert.deepEqual(guardados, ['t1']);
  assert.match(renderToStaticMarkup(AccionesTurno({ turn: { ...texto, noteId: 'n1' }, nombres, onSources() {}, onGuardar() {}, deshabilitado: false })), /Guardado como apunte/);
  assert.equal(AccionesTurno({ turn: texto, nombres, onSources() {}, deshabilitado: false }), null, 'sin onGuardar (carpeta archivada) y sin fuentes no hay nada');
  const html = renderToStaticMarkup(AccionesTurno({ turn: { ...texto, sourceRefs: [{ id: 'src', version: '2', locator: 'pág. 12', quote: 'La célula.' }] }, nombres, onSources() {}, deshabilitado: false }));
  assert.match(html, /Se apoyó en.*Capítulo 3/s);
  assert.doesNotMatch(html, /Fuentes consultadas/);
});

test('guardarApunte sends the open conversation and the turn, and says how it went', async () => {
  const { guardarApunte } = loadTsModule(presentation + 'study-turn-actions.tsx');
  const enviados = [], avisos = [];
  guardarApunte(async (accion, datos) => { enviados.push([accion, datos]); }, 'chat', texto => avisos.push(texto))('t1');
  guardarApunte(async () => { throw new Error('QUOTA_EXCEEDED'); }, 'chat', texto => avisos.push(texto))('t2');
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.deepEqual(enviados, [['SAVE_TURN_AS_NOTE', { conversationId: 'chat', turnId: 't1' }]]);
  assert.deepEqual(avisos, ['Guardamos la respuesta como apunte.', 'No pudimos guardar el apunte. Probá de nuevo.']);
});

test('the thread wires both actions: the conversation and turn go to SAVE_TURN_AS_NOTE, and an archived folder offers none', () => {
  const workspace = read('apps/web/src/features/study/ui/study-workspace.tsx');
  assert.match(workspace, /onGuardarApunte=\{current && guardarApunte\(run, current\.id, NoticeText\)\}/);
  assert.match(workspace, /nombres=\{\{ sources: detail\.sources, attachments: attachments\.items \}\}/);
  assert.match(read(presentation + 'study-hilo.tsx'), /onGuardarApunte=\{active \? onGuardarApunte : undefined\}/);
});

test('«Otra versión» repeats the original question or tool request, and nothing else', () => {
  const { otraVersion } = loadTsModule(presentation + 'study-turn-actions.tsx');
  const pedido = { requestId: 'r1', conversationId: 'chat', status: 'READY', kind: 'EXPLANATION', message: 'Con ejemplos', topicIds: ['t'], sourceIds: ['s'], questionCount: 5, difficulty: 'MEDIUM', explanationStyle: 'EXAMPLES' };
  const messages = [{ id: 'q1', role: 'user', content: '¿Qué es la mitosis?' }, { id: 'a1', role: 'assistant', content: 'Es…' },
    { id: 'q2', role: 'user', content: 'Con ejemplos', generation: pedido }, { id: 'a2', role: 'assistant', creationId: 'c', generationRequestId: 'r1' },
    { id: 'a3', role: 'assistant', practiceId: 'p' }, { id: 'a4', role: 'assistant', content: 'suelta' }];
  const enviados = [], pedir = { preguntar: texto => enviados.push(texto), generar: data => enviados.push(data) };
  const de = indice => otraVersion(messages[indice], messages, [pedido], pedir);
  de(1)(); de(3)();
  assert.deepEqual(enviados, ['¿Qué es la mitosis?', { kind: 'EXPLANATION', message: 'Con ejemplos', topicIds: ['t'], sourceIds: ['s'], questionCount: 5, difficulty: 'MEDIUM', explanationStyle: 'EXAMPLES' }]);
  for (const indice of [0, 2, 4, 5]) assert.equal(de(indice), undefined, messages[indice].id);
  assert.equal(otraVersion(messages[3], messages, [], pedir), undefined, 'sin el pedido original no hay qué repetir');
});

test('a text answer offers copy and a balance warning; without balance «Otra versión» opens the detail instead of sending', () => {
  const { AccionesTurno, repetirConSaldo } = loadTsModule(presentation + 'study-turn-actions.tsx');
  const turn = { id: 't1', role: 'assistant', content: 'La mitosis.' }, base = { turn, texto: 'La mitosis.', nombres, onSources() {}, deshabilitado: false };
  const html = renderToStaticMarkup(AccionesTurno({ ...base, onOtra() {}, onGuardar() {} }));
  assert.match(html, /Copiar<.*Otra versión<.*Usa saldo de IA<.*Guardar como apunte</s);
  assert.doesNotMatch(renderToStaticMarkup(AccionesTurno(base)), /Otra versión|Usa saldo/, 'una carpeta archivada sólo copia');
  const pasos = [], saldo = queda => ({ estado: { snapshot: { limitMicrousd: 3, consumedMicrousd: 3 - queda, reservedMicrousd: 0, remainingMicrousd: queda }, connected: true }, ver: () => pasos.push('ver') });
  repetirConSaldo(saldo(0), texto => pasos.push(texto), () => {}).preguntar('a');
  repetirConSaldo(saldo(2), texto => pasos.push(texto), () => {}).preguntar('b');
  repetirConSaldo(null, () => {}, data => pasos.push(data)).generar('c');
  assert.deepEqual(pasos, ['ver', 'b', 'c']);
});

/** Mi estudio con un proveedor de avisos de prueba y un `remove` que registra los DELETE. */
function coleccion(avisos, removidos, falla = false) {
  const ui = componentWithPorts('apps/shared-ui/rediseno/index.ts', {});
  return componentWithPorts('apps/web/src/features/study/folders/study-folder-collection.tsx', {
    '../../../../../shared-ui/rediseno/index.ts': { ...ui, useAvisosSiHay: () => aviso => avisos.push(aviso) },
    './study-folder-persistence.ts': { studyDraftOperations: { remove: async (id, revision) => { removidos.push([id, revision]); if (falla) throw new Error('no'); } } },
  }).StudyCollectionView;
}
const borrador = { id: 'b1', name: 'Genética', subject: 'Biología', status: 'DRAFT', revision: '4', bannerKey: 'biology', linkedClassroomId: null };
const catalogo = { items: [borrador], classrooms: [], covers: [] };
const tacho = tree => descendants(tree, node => node.props?.['aria-label'] === 'Eliminar borrador Genética')[0];

test('discarding a draft hides it with «Deshacer»; undoing sends nothing, and the DELETE goes out only when the notice closes', async () => {
  const avisos = [], removidos = [];
  const view = hookView(coleccion(avisos, removidos), { catalog: catalogo, onCreate() {}, onEnter() {} });
  try {
    await view.flush();
    tacho(view.tree).props.onClick();
    await view.flush();
    assert.doesNotMatch(renderToStaticMarkup(view.tree), /Genética/, 'sale de la lista enseguida');
    assert.equal(descendants(view.tree, node => node.type?.name === 'Dialogo').length, 0, 'sin ventana: el aviso ofrece deshacer');
    assert.equal(avisos[0].titulo, 'Descartamos «Genética»');
    assert.equal(avisos[0].accion.label, 'Deshacer');
    avisos[0].accion.fn();
    await view.flush();
    assert.match(renderToStaticMarkup(view.tree), /Genética/);
    avisos[0].alCerrar();
    assert.deepEqual(removidos, [], 'deshacer no envía nada');
    tacho(view.tree).props.onClick();
    await view.flush();
    avisos[1].alCerrar();
    await view.flush();
    assert.deepEqual(removidos, [['b1', '4']]);
  } finally { view.close(); }
  assert.deepEqual(removidos, [['b1', '4']], 'salir después de confirmar no repite el DELETE');
});

test('a failed DELETE brings the draft back with an error, and leaving Mi estudio confirms a pending discard', async () => {
  const avisos = [], removidos = [];
  const view = hookView(coleccion(avisos, removidos, true), { catalog: catalogo, onCreate() {}, onEnter() {} });
  try {
    await view.flush();
    tacho(view.tree).props.onClick();
    await view.flush();
    avisos[0].alCerrar();
    await view.flush();
    assert.match(renderToStaticMarkup(view.tree), /Genética/);
    assert.equal(avisos[1].tipo, 'error');
    tacho(view.tree).props.onClick();
    await view.flush();
  } finally { view.close(); }
  assert.deepEqual(removidos, [['b1', '4'], ['b1', '4']], 'el segundo descarte, todavía en el aviso, se confirma al salir');
});

test('a notice closed without its action runs alCerrar once; using the action never runs it', () => {
  const avisos = read('apps/shared-ui/rediseno/Avisos.tsx');
  // Lo resuelve el proveedor y no cada aviso: al abrirse un diálogo los avisos se vuelven a montar dentro de él.
  assert.match(avisos, /if \(resueltos\.current\.has\(aviso\.id\)\) return;\s+resueltos\.current\.add\(aviso\.id\);/);
  assert.match(avisos, /if \(accion\) accion\(\); else aviso\.alCerrar\?\.\(\);/);
  assert.match(avisos, /onClick=\{\(\) => onCerrar\(aviso, aviso\.accion!\.fn\)\}/);
});

test('«Agregar material» usa la zona común, avisa al elegir y carga sólo cuando se pide', async () => {
  const pedidos = [], listos = [];
  let respuesta = { id: 'm', name: 'Guía.pdf', ready: true };
  const { StudyUpload } = componentWithPorts('apps/web/src/features/study/ui/study-upload.tsx', {
    '../api/study-upload-client': { studyUploadRequest: async (path, method) => { pedidos.push([method, path]); return method === 'POST' ? { id: 'm' } : respuesta; } },
  });
  const view = hookView(StudyUpload, { purpose: 'material', ensureFolder: async () => ({ id: 'f' }), onReady: (...args) => listos.push(args) });
  const zona = () => descendants(view.tree, n => n.type?.name === 'ZonaSubida')[0];
  const cargar = () => descendants(view.tree, n => n.type?.name === 'Boton' && n.props.variante === 'primario')[0];
  try {
    await view.flush();
    assert.equal(cargar().props.disabled, true, 'sin archivo no hay nada que cargar');
    zona().props.onArchivos([{ name: 'Guía.pdf', size: 1_500_000 }]); await view.flush();
    assert.match(renderToStaticMarkup(view.tree), /Guía\.pdf<\/strong>1,5 MB · todavía no cargado/);
    assert.equal(pedidos.length, 0, 'elegir no carga');
    zona().props.onRechazo([{ motivo: 'tipo', archivo: { name: 'video.mp4', size: 10 } }]); await view.flush();
    assert.match(renderToStaticMarkup(view.tree), /Ese formato de material no está permitido/);
    assert.equal(cargar().props.disabled, true, 'el rechazado no queda para cargar');
    zona().props.onArchivos([{ name: 'Largo.pdf', size: 20_000_001 }]); await view.flush();
    assert.match(renderToStaticMarkup(view.tree), /supera 20 MB/, 'un documento conserva su tope, menor que el de la zona');
    respuesta = { id: 'm', name: 'Guía.pdf', ready: false, rejectionCode: null };
    zona().props.onArchivos([{ name: 'Guía.pdf', size: 900 }]); await view.flush();
    cargar().props.onClick(); await new Promise(resolve => setTimeout(resolve, 20)); await view.flush();
    assert.deepEqual(pedidos, [['POST', '/f/uploads'], ['PUT', '/f/uploads/m']]);
    assert.match(renderToStaticMarkup(view.tree), /Archivo en validación.*Consultar validación/s);
    assert.equal(cargar(), undefined, 'mientras se valida no se carga dos veces');
    respuesta = { id: 'm', name: 'Guía.pdf', ready: true };
    descendants(view.tree, n => n.type?.name === 'Boton')[0].props.onClick(); await new Promise(resolve => setTimeout(resolve, 20)); await view.flush();
    assert.deepEqual(listos, [['m', 'Guía.pdf']]);
  } finally { view.close(); }
});
