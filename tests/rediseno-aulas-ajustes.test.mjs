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
const botones = (tree, re) => descendants(tree, n => n.type === 'button' && re.test(text(n)));
const room = archived => ({ id: R, name: 'Ciencias', subject: 'Biología', division: '3B', academicYear: 2026, coverKey: 'leaf',
  aiGradingEnabled: false, aiGradingAvailable: true, archived, revision: 'r1' });

function ajustes({ archived = false, acceso, onInvite } = {}) {
  const confirmaciones = [];
  const r = room(archived);
  const settings = { name: r.name, subject: r.subject, division: r.division, academicYear: r.academicYear, coverKey: r.coverKey };
  const { ClassroomSettings } = loadTsModule('apps/web/src/features/classrooms/settings/ClassroomSettings.tsx');
  const view = hookView(ClassroomSettings, { api: { call: async () => ({}) }, id: R, room: r, settings, setSettings() {},
    settingsRevision: 'r1', setSettingsRevision() {}, settingsConflict: false, setSettingsConflict() {}, reloadSettings: async () => {},
    isCurrentRoom: () => true, busy: false, load: async () => {}, action: async task => task(), setNotice() {},
    setConfirm: c => confirmaciones.push(c), acceso, onInvite });
  return { view, confirmaciones };
}

test('Ajustes muestra el código de acceso con «Invitar por correo» cuando la vista se lo pasa', async () => {
  const invitaciones = [];
  const { view } = ajustes({ acceso: { type: 'div', props: { children: 'CÓDIGO-123' } }, onInvite: () => invitaciones.push(1) });
  await view.flush();
  const contenido = text(view.tree);
  assert.match(contenido, /Código de acceso/);
  assert.match(contenido, /CÓDIGO-123/);
  botones(view.tree, /Invitar por correo/)[0].props.onClick();
  assert.deepEqual(invitaciones, [1]);
  const sinAcceso = ajustes();
  await sinAcceso.view.flush();
  assert.doesNotMatch(text(sinAcceso.view.tree), /Código de acceso/);
});

test('el ciclo lectivo es de sólo lectura y archivar o reactivar pide confirmación', async () => {
  const activa = ajustes({ acceso: 'x', onInvite() {} });
  await activa.view.flush();
  assert.match(text(activa.view.tree), /Ciclo lectivo2026Se define al crear el aula\./);
  assert.equal(descendants(activa.view.tree, n => n.type === 'input' && /academicYear|anio/i.test(n.props.id ?? '')).length, 0);
  botones(activa.view.tree, /Archivar aula/)[0].props.onClick();
  assert.equal(activa.confirmaciones[0].title, 'Archivar aula');
  const archivada = ajustes({ archived: true, acceso: 'x', onInvite() {} });
  await archivada.view.flush();
  assert.match(text(archivada.view.tree), /Archivada · solo consulta/);
  assert.equal(descendants(archivada.view.tree, n => n.type?.name === 'EstadoVista' && n.props.estado === 'archivada').length, 1, 'el aula archivada usa EstadoVista');
  assert.equal(botones(archivada.view.tree, /Invitar por correo/)[0].props.disabled, true, 'un aula archivada no invita');
  botones(archivada.view.tree, /Reactivar aula/)[0].props.onClick();
  assert.equal(archivada.confirmaciones[0].title, 'Reactivar aula');
});

test('la vista pasa código e invitaciones a Ajustes y ya no los dibuja en Estudiantes', () => {
  const vista = fs.readFileSync('apps/web/src/application/workflows/classroom-workspace/Aula.tsx', 'utf8');
  assert.match(vista, /acceso=\{accesoDelAula\}/);
  assert.equal(vista.match(/\{accesoDelAula\}/g)?.length, 1, 'el acceso sólo se monta dentro de Ajustes');
  assert.match(vista, /tab === 'settings'/);
});
