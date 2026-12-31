// Corte 5 del rediseño, parte 5b.2a: las reglas que protegían la colección anterior, sobre las piezas nuevas.
// Sin red ni proveedores: el cliente de aulas es sintético y los componentes corren con un ejecutor de hooks mínimo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const app = 'apps/web/src/application/workflows/classroom-collection/ClassroomsApp.tsx';
const invitation = {
  id: 'a1111111-1111-4111-8111-111111111111', name: 'Ciencias', teacher: 'Docente QA', subject: 'Ciencias',
  division: 'A', academicYear: 2026, expiresAt: '2026-12-01T12:00:00Z', coverKey: 'math',
};
const other = { ...invitation, id: 'b2222222-2222-4222-8222-222222222222', name: 'Historia' };
const classroomId = 'c3333333-3333-4333-8333-333333333333';
const acceptedMessage = 'Ya sos parte de Ciencias. La encontrás en tus aulas.';
const sesion = { user: { id: 'qa', firstName: 'QA', lastName: 'Sintética', accountRole: 'student' }, onCerrarSesion() {} };
const text = node => typeof node === 'string' || typeof node === 'number' ? String(node) :
  Array.isArray(node) ? node.map(text).join('') : text(node?.props?.children ?? '');
const element = (view, predicate) => descendants(view.tree, predicate)[0];
const component = (view, name) => element(view, node => node.type?.name === name);
const coleccion = view => component(view, 'ColeccionRediseno')?.props;
const room = (id, extra = {}) => ({ id, role: 'teacher', name: `Aula ${id}`, subject: 'Matemática', division: '3.° A', academicYear: 2026,
  timezone: 'UTC', coverKey: 'math', teacher: 'Ana Ensayo', revision: '1', archived: false, planProgress: { taught: 1, total: 4 }, ...extra });
const nada = () => {};

/** `ClassroomsApp` en una página migrada: la colección es `ColeccionRediseno` y se maneja por sus props. */
async function aulas({ accountRole = 'student', requestedInvitation, linked = false, fail = false, api, ...props } = {}) {
  const { ClassroomsApp } = loadTsModule(app);
  const calls = [], resolved = [], entered = [];
  let pending = [invitation, other], study = [];
  const view = hookView(ClassroomsApp, {
    displayName: 'QA', accountRole, rediseno: sesion, requestedInvitation,
    onResolveInvitation: linked ? async (...args) => { resolved.push(args); return false; } : undefined,
    onEnterClassroom: async (id, tab) => { entered.push(tab ? `${id}#${tab}` : id); return true; },
    api: api ?? { call: async (path, method) => {
      calls.push([path, method]);
      if (method === 'POST') {
        if (fail) throw new Error('Problema de prueba');
        pending = [other];
        study = [{ ...room(classroomId), role: 'student', name: invitation.name }];
        return { id: classroomId };
      }
      if (path === '/invitations') return pending;
      return path === '/drafts' ? [] : { teach: [], study };
    } },
    ...props,
  });
  await view.flush();
  return { view, calls, resolved, entered };
}

test('una invitación del enlace se acepta sin abrir el aula y deja de figurar como pendiente', async () => {
  const { view, calls, resolved, entered } = await aulas({ requestedInvitation: invitation.id.toUpperCase(), linked: true });
  try {
    assert.equal(coleccion(view).invitacion.requested, invitation.id, 'el enlace no distingue mayúsculas');
    await coleccion(view).invitacion.onAccept(invitation); await view.flush();
    assert.deepEqual(resolved, [[acceptedMessage]]);
    assert.deepEqual(entered, []);
    assert.deepEqual(calls.filter(([, method]) => method === 'POST'), [[`/invitations/${invitation.id}/accept`, 'POST']]);
    assert.equal(coleccion(view).invitacion.requested, undefined);
    assert.deepEqual(coleccion(view).data.invitations.map(item => item.id), [other.id]);
  } finally { view.close(); }
});

test('aceptar desde la colección vuelve a Activas, limpia la búsqueda y avisa con éxito', async () => {
  const { view, entered } = await aulas();
  try {
    coleccion(view).coleccion.onSearch('archivo'); await view.flush();
    const antes = coleccion(view).coleccion.key;
    await coleccion(view).invitacion.onAccept(invitation); await view.flush();
    const props = coleccion(view);
    assert.deepEqual(entered, []);
    assert.notEqual(props.coleccion.key, antes);
    assert.equal(props.coleccion.initialState, 'active');
    assert.equal(props.coleccion.search, '');
    assert.deepEqual(props.data.study.map(item => item.id), [classroomId]);
    assert.deepEqual(props.aviso, { texto: acceptedMessage, tipo: 'success' });
  } finally { view.close(); }
});

test('una respuesta fallida conserva el enlace y la invitación para reintentar', async () => {
  const { view, resolved, entered } = await aulas({ requestedInvitation: invitation.id, linked: true, fail: true });
  try {
    await assert.rejects(() => coleccion(view).invitacion.onAccept(invitation), /Problema de prueba/);
    await view.flush();
    assert.deepEqual(resolved, []);
    assert.deepEqual(entered, []);
    assert.equal(coleccion(view).invitacion.requested, invitation.id);
    assert.equal(coleccion(view).data.invitations[0].id, invitation.id);
    assert.equal(coleccion(view).aviso, undefined);
  } finally { view.close(); }
});

test('el código se consulta y después se confirma, sin entrar al aula; un fallo al confirmar deja reintentar', async () => {
  const calls = [], entered = [];
  let confirmar = 0;
  const { view } = await aulas({ onEnterClassroom: async id => entered.push(id), api: { call: async (path, method, body) => {
    calls.push([path, method, body]);
    if (path === '/codes/preview') return { confirmation: 'opaque-confirmation', classroom: { ...invitation } };
    if (path === '/codes/confirm') { if (++confirmar === 1) throw new Error('Conexión interrumpida'); return { id: classroomId }; }
    return path === '' ? { teach: [], study: [] } : [];
  } } });
  try {
    coleccion(view).coleccion.onJoin(); await view.flush();
    assert.equal(coleccion(view).ingreso.abierto, true);
    coleccion(view).ingreso.onCode('W8RT-3ESC'); await view.flush();
    coleccion(view).ingreso.onSubmit(); await view.flush();
    assert.deepEqual(calls.find(([path]) => path === '/codes/preview')[2], { code: 'W8RT3ESC' });
    assert.equal(coleccion(view).ingreso.preview.classroom.name, 'Ciencias');
    assert.equal(calls.some(([path]) => path === '/codes/confirm'), false, 'ver el aula no la confirma');

    coleccion(view).ingreso.onSubmit(); await view.flush();
    assert.equal(coleccion(view).ingreso.abierto, true, 'el fallo no cierra el diálogo');
    assert.match(coleccion(view).ingreso.error, /Conexión interrumpida/);
    assert.equal(coleccion(view).ingreso.code, 'W8RT-3ESC', 'conserva lo escrito');

    coleccion(view).ingreso.onSubmit(); await view.flush();
    coleccion(view).ingreso.onSubmit(); await view.flush();
    assert.deepEqual(calls.filter(([path]) => path === '/codes/confirm').map(([, , body]) => body), [{ confirmation: 'opaque-confirmation' }, { confirmation: 'opaque-confirmation' }]);
    assert.deepEqual(entered, []);
    assert.equal(coleccion(view).ingreso.abierto, false);
    assert.equal(coleccion(view).aviso.texto, acceptedMessage);
  } finally { view.close(); }
});

test('Guardar y salir abre Borradores con éxito sin publicar; publicar abre el aula en Ajustes (5h)', async () => {
  const calls = [];
  const draft = { id: 'saved-draft', revision: 1, payload: { name: 'Mi borrador' } };
  const { view, entered } = await aulas({ accountRole: 'teacher', api: { call: async (path, method) => {
    calls.push([path, method]);
    return path === '' ? { teach: [], study: [] } : path === '/drafts' && method === 'POST' ? draft : path === '/drafts' ? [draft] : [];
  } } });
  try {
    coleccion(view).coleccion.onCreate(); await view.flush();
    let wizard = element(view, node => typeof node.props.onPublished === 'function');
    assert.equal(wizard.props.draft, draft);
    assert.equal(coleccion(view), undefined, 'el asistente reemplaza la colección');
    wizard.props.onExit(); await view.flush();
    assert.equal(coleccion(view).coleccion.initialState, 'pending');
    assert.deepEqual(coleccion(view).aviso, { texto: 'Borrador guardado. Podés retomarlo cuando quieras.', tipo: 'success' });
    assert.equal(calls.some(([path]) => path.includes('publish')), false);

    coleccion(view).coleccion.onContinue(draft.id); await view.flush();
    wizard = element(view, node => typeof node.props.onPublished === 'function');
    const cargas = calls.filter(([path]) => path === '').length;
    wizard.props.onPublished(classroomId, 'CODIGO12', { nombre: 'Mi borrador', unidades: 3 }); await view.flush();
    assert.equal(element(view, node => typeof node.props.onPublished === 'function'), undefined, 'el asistente se cierra');
    assert.deepEqual(coleccion(view).creada.aula, { id: classroomId, nombre: 'Mi borrador', unidades: 3, codigo: 'CODIGO12' }, 'el diálogo muestra el código');
    assert.deepEqual(entered, [], 'el código se ve antes de salir de la colección');
    coleccion(view).creada.onDespues(); await view.flush();
    assert.deepEqual(entered, [`${classroomId}#settings`], 'el aula nueva se abre en Ajustes, donde está su código');
  } finally { view.close(); }
});

test('sin una página que abra el aula, publicar vuelve a Activas y lo avisa', async () => {
  const calls = [];
  const draft = { id: 'saved-draft', revision: 1, payload: { name: 'Mi borrador' } };
  const { view } = await aulas({ accountRole: 'teacher', onEnterClassroom: undefined, api: { call: async (path, method) => {
    calls.push([path, method]);
    return path === '' ? { teach: [], study: [] } : path === '/drafts' && method === 'POST' ? draft : path === '/drafts' ? [draft] : [];
  } } });
  try {
    coleccion(view).coleccion.onCreate(); await view.flush();
    const cargas = calls.filter(([path]) => path === '').length;
    element(view, node => typeof node.props.onPublished === 'function').props.onPublished(classroomId, 'CODIGO12', { nombre: 'Mi borrador', unidades: 3 }); await view.flush();
    assert.equal(coleccion(view).coleccion.initialState, 'active');
    assert.equal(coleccion(view).creada.aula.codigo, 'CODIGO12');
    coleccion(view).creada.onDespues(); await view.flush();
    assert.equal(coleccion(view).creada, undefined, 'sin página del aula, cerrar deja la colección');
    assert.ok(calls.filter(([path]) => path === '').length > cargas, 'vuelve a cargar las aulas');
  } finally { view.close(); }
});

test('un aviso de otra pantalla conserva su tipo y su pestaña; uno informativo no se anuncia como éxito', async () => {
  const info = await aulas({ accountRole: 'teacher', navigationNotice: 'Ya no tenés acceso al aula' });
  try { assert.deepEqual(coleccion(info.view).aviso, { texto: 'Ya no tenés acceso al aula', tipo: 'info' }); } finally { info.view.close(); }
  const borradores = await aulas({ accountRole: 'teacher', navigationNotice: 'Borrador guardado', navigationFeedback: { kind: 'success', collectionState: 'pending' } });
  try {
    assert.equal(coleccion(borradores.view).coleccion.initialState, 'pending');
    assert.equal(coleccion(borradores.view).aviso.tipo, 'success');
  } finally { borradores.view.close(); }
});

test('lo que pidió Inicio se abre en la colección nueva: el ingreso con código y el borrador sin crear otro', async () => {
  const ingreso = await aulas({ requestedIntent: { userId: 'qa', destino: '/mis-aulas', kind: 'join' } });
  try { assert.equal(coleccion(ingreso.view).ingreso.abierto, true); } finally { ingreso.view.close(); }
  const draft = { id: 'draft-1', revision: 1, payload: { name: '' } };
  const pedido = await aulas({ accountRole: 'teacher', requestedIntent: { userId: 'qa', destino: '/mis-aulas', kind: 'draft', draft } });
  try {
    assert.equal(element(pedido.view, node => typeof node.props.onPublished === 'function')?.props.draft, draft);
    assert.equal(pedido.calls.some(([path, method]) => path === '/drafts' && method === 'POST'), false);
  } finally { pedido.view.close(); }
});

// Invitaciones del estudiante.
const invitaciones = () => loadTsModule('apps/web/src/features/classrooms/enrollment/InvitacionesEnLinea.tsx').InvitacionesEnLinea;
const dialogo = view => component(view, 'Dialogo');
const enDialogo = view => renderToStaticMarkup(dialogo(view).props.children);
const pie = (view, label) => descendants(dialogo(view).props.pie, node => node.type?.name === 'Boton' && text(node) === label)[0];

test('el enlace abre la invitación pedida sin escribir, aunque llegue en mayúsculas o cambie', async () => {
  const InvitacionesEnLinea = invitaciones();
  let pedir;
  const writes = [];
  const view = hookView(() => {
    const [requested, setRequested] = useState(invitation.id.toUpperCase());
    pedir = setRequested;
    return InvitacionesEnLinea({ requested, items: [invitation, other], onAccept: async item => { writes.push(item); } });
  }, {});
  try {
    await view.flush();
    assert.match(enDialogo(view), /Ciencias/);
    dialogo(view).props.onClose(); await view.flush();
    assert.equal(dialogo(view), undefined);
    pedir(other.id.toUpperCase()); await view.flush();
    assert.match(enDialogo(view), /Historia/);
    assert.deepEqual(writes, []);
    pie(view, 'Sumarme a esta aula').props.onClick();
    pie(view, 'Sumarme a esta aula').props.onClick();
    await view.flush();
    assert.deepEqual(writes, [other], 'un doble clic responde una sola vez');
  } finally { view.close(); }
});

test('un fallo al sumarse mantiene abierto el diálogo y deja reintentar la misma respuesta', async () => {
  const InvitacionesEnLinea = invitaciones();
  let calls = 0;
  const view = hookView(InvitacionesEnLinea, { requested: invitation.id, items: [invitation],
    onAccept: async item => { assert.equal(item.id, invitation.id); if (++calls === 1) throw new Error('Conexión interrumpida'); } });
  try {
    await view.flush();
    pie(view, 'Sumarme a esta aula').props.onClick(); await view.flush();
    assert.match(enDialogo(view), /No pudimos sumarte/);
    assert.notEqual(pie(view, 'Sumarme a esta aula').props.disabled, true);
    pie(view, 'Sumarme a esta aula').props.onClick(); await view.flush();
    assert.equal(dialogo(view), undefined);
    assert.equal(calls, 2);
  } finally { view.close(); }
});

test('el diálogo muestra portada, docente y ciclo, y «Ahora no» no responde ni rechaza', async () => {
  const InvitacionesEnLinea = invitaciones();
  const writes = [];
  const view = hookView(InvitacionesEnLinea, { requested: invitation.id, items: [invitation], onAccept: async item => { writes.push(item); } });
  try {
    await view.flush();
    assert.equal(dialogo(view).props.titulo, 'Hay un lugar para vos');
    const marcado = enDialogo(view);
    assert.match(marcado, /Docente: Docente QA/);
    assert.match(marcado, /Ciclo 2026/);
    assert.match(marcado, /src="\/foxmind-3d\/covers\/math-640\.webp"/);
    assert.equal(pie(view, 'Rechazar invitación'), undefined);
    pie(view, 'Ahora no').props.onClick(); await view.flush();
    assert.deepEqual(writes, []);
    assert.equal(dialogo(view), undefined);
  } finally { view.close(); }
});

// Colección.
const ColeccionAulas = () => loadTsModule('apps/web/src/features/classrooms/collection/ColeccionAulas.tsx').ColeccionAulas;
const base = { search: '', onSearch: nada, onCreate: nada, onJoin: nada, onContinue: nada, onDelete: nada, onEnter: nada };
const tarjetas = view => descendants(view.tree, node => node.type?.name === 'TarjetaAula');

test('Archivadas es una vista explícita, y la tarjeta archivada del estudiante lo dice y nombra al docente', async () => {
  const Coleccion = ColeccionAulas();
  const study = [room('s1', { role: 'student' }), room('s2', { role: 'student', archived: true, name: 'Historia vieja' })];
  const view = hookView(Coleccion, { ...base, accountRole: 'student', teach: [], study });
  try {
    await view.flush();
    assert.deepEqual(tarjetas(view).map(node => node.props.aula.id), ['s1'], 'Activas por defecto');
    component(view, 'Pestanas').props.onChange('archived'); await view.flush();
    assert.deepEqual(tarjetas(view).map(node => node.props.aula.id), ['s2']);
    const marcado = renderToStaticMarkup(tarjetas(view)[0]);
    assert.match(marcado, /Matemática · 3\.° A · Archivada/);
    assert.match(marcado, /aria-label="Entrar al aula Historia vieja · Docente: Ana Ensayo"/);
  } finally { view.close(); }
});

test('la tarjeta cuenta estudiantes en singular y plural, y dice cuándo no hay temas o plan', () => {
  const Coleccion = ColeccionAulas();
  const marcado = renderToStaticMarkup(createElement(Coleccion, { ...base, accountRole: 'teacher', study: [], teach: [
    room('a', { studentCount: 1 }), room('b', { studentCount: 2, planProgress: { taught: 0, total: 0 } }), room('c', { planProgress: undefined }),
  ] }));
  assert.match(marcado, /1 estudiante</);
  assert.match(marcado, /2 estudiantes</);
  assert.match(marcado, /Sin temas/);
  assert.match(marcado, /Plan no disponible/);
  assert.match(marcado, /aria-label="Avance del plan de Aula a" aria-valuenow="25"/);
  assert.equal((marcado.match(/role="progressbar"/g) ?? []).length, 1, 'sin temas ni plan no hay barra');
});

test('sólo pestañas y búsqueda: sin selector, filtros ni cambio de vista', () => {
  const Coleccion = ColeccionAulas();
  const marcado = renderToStaticMarkup(createElement(Coleccion, { ...base, accountRole: 'teacher', study: [], teach: [room('a')] }));
  assert.doesNotMatch(marcado, /<select/);
  assert.doesNotMatch(marcado, />Filtros</);
  assert.doesNotMatch(marcado, /Vista de (lista|tarjetas)/i);
  assert.equal((marcado.match(/role="tab"/g) ?? []).length, 3);
  assert.equal((marcado.match(/type="search"/g) ?? []).length, 1);
});

test('una búsqueda sin resultados no dice que no hay aulas, y en Borradores filtra por nombre', async () => {
  const Coleccion = ColeccionAulas();
  const vacia = renderToStaticMarkup(createElement(Coleccion, { ...base, accountRole: 'teacher', study: [], teach: [room('a')], search: 'zzz' }));
  assert.match(vacia, /No encontramos esa aula/);
  assert.doesNotMatch(vacia, /Tu primera aula|Todavía no estás/);
  const drafts = [{ id: 'd1', revision: '1', publishedClassroomId: null, payload: { name: 'Química orgánica' } },
    { id: 'd2', revision: '1', publishedClassroomId: null, payload: { name: 'Física' } }];
  // Se llega a Borradores al salir del asistente: el foco, que quedó en la página, pasa a esa pestaña.
  const enfocados = [], cuerpo = {}, previo = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { body: cuerpo, activeElement: cuerpo, getElementById: id => ({ focus: () => enfocados.push(id) }) } });
  const view = hookView(Coleccion, { ...base, accountRole: 'teacher', study: [], teach: [], drafts, search: 'quím', initialState: 'pending' });
  try {
    await view.flush();
    assert.equal(enfocados.length, 1);
    assert.match(enfocados[0], /-tab-pending$/);
    assert.deepEqual(descendants(view.tree, node => node.type?.name === 'FilaBorrador').map(node => node.props.borrador.id), ['d1']);
  } finally { view.close(); if (previo) Object.defineProperty(globalThis, 'document', previo); else delete globalThis.document; }
});
