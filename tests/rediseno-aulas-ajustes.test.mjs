// Corte 5 del rediseño, parte 5g: Ajustes del aula con el diseño nuevo. El código y las invitaciones se mudan de
// Estudiantes a Ajustes; el año sigue siendo de sólo lectura y archivar pide confirmación. Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const R = '11111111-1111-4111-8111-111111111111';
const text = node => typeof node === 'string' ? node : typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('')
  : node?.props ? text(node.props.children) : '';
const botones = (tree, re) => descendants(tree, n => (n.type === 'button' || n.type?.name === 'Boton') && re.test(text(n)));
const room = archived => ({ id: R, name: 'Ciencias', subject: 'Biología', division: '3B', academicYear: 2026, coverKey: 'leaf',
  aiGradingEnabled: false, aiGradingAvailable: true, archived, revision: 'r1' });

function ajustes({ archived = false, acceso } = {}) {
  const confirmaciones = [];
  const r = room(archived);
  const settings = { name: r.name, subject: r.subject, division: r.division, academicYear: r.academicYear, coverKey: r.coverKey };
  const { ClassroomSettings } = loadTsModule('apps/web/src/features/classrooms/settings/ClassroomSettings.tsx');
  const view = hookView(ClassroomSettings, { api: { call: async () => ({}) }, id: R, room: r, settings, setSettings() {},
    settingsRevision: 'r1', setSettingsRevision() {}, settingsConflict: false, setSettingsConflict() {}, reloadSettings: async () => {},
    isCurrentRoom: () => true, busy: false, load: async () => {}, action: async task => task(), setNotice() {},
    setConfirm: c => confirmaciones.push(c), acceso });
  return { view, confirmaciones };
}

test('Ajustes muestra el código de acceso cuando la vista se lo pasa', async () => {
  const { view } = ajustes({ acceso: { type: 'div', props: { children: 'CÓDIGO-123' } } });
  await view.flush();
  const contenido = text(view.tree);
  assert.match(contenido, /Código de acceso/);
  assert.match(contenido, /CÓDIGO-123/);
  const sinAcceso = ajustes();
  await sinAcceso.view.flush();
  assert.doesNotMatch(text(sinAcceso.view.tree), /Código de acceso/);
});

test('el ciclo lectivo es de sólo lectura y archivar o reactivar pide confirmación', async () => {
  const activa = ajustes({ acceso: 'x' });
  await activa.view.flush();
  assert.match(text(activa.view.tree), /Ciclo lectivo2026Se define al crear el aula\./);
  assert.equal(descendants(activa.view.tree, n => n.type === 'input' && /academicYear|anio/i.test(n.props.id ?? '')).length, 0);
  botones(activa.view.tree, /Archivar aula/)[0].props.onClick();
  assert.equal(activa.confirmaciones[0].title, '¿Archivar esta aula?');
  const archivada = ajustes({ archived: true, acceso: 'x' });
  await archivada.view.flush();
  assert.match(text(archivada.view.tree), /Archivada · solo consulta/);
  assert.equal(descendants(archivada.view.tree, n => n.type?.name === 'EstadoVista' && n.props.estado === 'archivada').length, 1, 'el aula archivada usa EstadoVista');
  botones(archivada.view.tree, /Reactivar aula/)[0].props.onClick();
  assert.equal(archivada.confirmaciones[0].title, '¿Reactivar esta aula?');
});

test('el código va con «Invitar por correo» y «Generar un código nuevo», que confirma antes; archivada, no se puede', async () => {
  const { ClassroomMembers } = loadTsModule('apps/web/src/features/classrooms/members/ClassroomMembers.tsx');
  const invitaciones = [], confirmaciones = [], llamadas = [], codigos = [];
  const props = { api: { call: async (...args) => { llamadas.push(args); return { code: 'NUEVO123' }; } }, id: R, room: room(false), busy: false, code: 'ABCD1234',
    setCode: c => codigos.push(c), setNotice() {}, setConfirm: c => confirmaciones.push(c), isCurrentRoom: () => true, invitations: [],
    invitationAction: { busy: false, error: '' }, invitationResource: { status: 'ready', error: '', reload: async () => {} }, action: async t => t(),
    part: 'code', onInvite: () => invitaciones.push(1) };
  const view = hookView(ClassroomMembers, props);
  await view.flush();
  assert.equal(descendants(view.tree, n => n.type?.name === 'CodigoAula')[0].props.codigo, 'ABCD1234');
  botones(view.tree, /Invitar por correo/)[0].props.onClick();
  assert.deepEqual(invitaciones, [1]);
  botones(view.tree, /Generar un código nuevo/)[0].props.onClick();
  assert.equal(confirmaciones[0].title, '¿Generar un código nuevo?');
  assert.equal(llamadas.length, 0, 'sin confirmar no cambia el código');
  await confirmaciones[0].run();
  assert.deepEqual(codigos, ['NUEVO123']);
  const archivada = hookView(ClassroomMembers, { ...props, room: room(true) });
  await archivada.flush();
  assert.ok(botones(archivada.tree, /Invitar por correo|Generar un código/).every(b => b.props.disabled === true));
});

test('la vista pasa código e invitaciones a Ajustes y ya no los dibuja en Estudiantes', () => {
  const vista = fs.readFileSync('apps/web/src/application/workflows/classroom-workspace/Aula.tsx', 'utf8');
  assert.match(vista, /acceso=\{accesoDelAula\}/);
  assert.equal(vista.match(/\{accesoDelAula\}/g)?.length, 1, 'el acceso sólo se monta dentro de Ajustes');
  assert.match(vista, /tab === 'settings'/);
});
