// Corte 5 del rediseño, parte 5f.4: «Mi progreso» del estudiante suma «Para reforzar» y «Lo que mejor te sale» (AU-14) y
// «Salir del aula» pasa a un menú del estudiante en la cabecera (AU-6). Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' ? node : typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('')
  : node?.props ? text(node.props.children) : '';
const completion = { expected: 0, delivered: 0, pending: 0, onTime: 0, late: 0, pendingResubmissions: 0, percentage: null, emptyLabel: null };
const propio = topics => ({ scope: 'self', revision: '1', archived: false, plan: { total: 0, taught: 0, percentage: null, units: [] },
  studentId: 's', firstName: 'Ana', lastName: 'Uno', currentMember: true, completion, performance: { graded: 0, average: null }, activities: [], topics });
const tema = (topicId, name) => ({ topicId, name, average: '9.00', graded: 1 });

async function temasDe(data) {
  const { Progress } = loadTsModule('apps/web/src/features/grading/progress/Progress.tsx');
  const view = hookView(Progress, { operations: { load: async () => data }, classroomId: 'aula', expectedScope: 'self' });
  await view.flush();
  return descendants(view.tree, n => n.type?.name === 'TemasDelEstudiante')[0];
}

test('Mi progreso muestra los temas para reforzar y los que mejor le salen, con «Practicarlos en Mi estudio»', async () => {
  const nodo = await temasDe(propio({ best: [tema('a', 'Exposición')], reinforce: [tema('b', 'Diafragma'), tema('c', 'Encuadre')] }));
  assert.ok(nodo, 'la proyección propia trae los temas');
  const contenido = nodo.type(nodo.props);
  const leido = text(contenido);
  assert.match(leido, /Para reforzar.*Diafragma.*Encuadre/);
  assert.match(leido, /Lo que mejor te sale.*Exposición/);
  const [practicar] = descendants(contenido, n => n.type === 'a');
  assert.equal(practicar.props.href, '/carpetas-de-estudio');
  assert.equal(text(practicar), 'Practicarlos en Mi estudio');
  const vacio = await temasDe(propio({ best: [], reinforce: [] }));
  const sinTemas = vacio.type(vacio.props);
  assert.match(text(sinTemas), /Nada urgente por ahora.*Todavía no se destaca un tema/);
  assert.equal(descendants(sinTemas, n => n.type === 'a').length, 0, 'sin temas para reforzar no invita a practicar');
  assert.equal(await temasDe({ ...propio(undefined) }), undefined, 'sin el campo, no hay bloque');
});

test('«Salir del aula» está en el menú del estudiante; el docente no lo tiene', () => {
  const { CabeceraAula } = loadTsModule('apps/web/src/features/classrooms/workspace/CabeceraAula.tsx');
  const room = role => ({ id: '11111111-1111-4111-8111-111111111111', name: 'Ciencias', role, archived: false, coverKey: 'explore', units: [] });
  const salidas = [];
  const props = role => ({ room: room(role), onExit() {}, onInvite() {}, onNavigate() {}, onLeave: () => salidas.push(role) });
  const menus = tree => descendants(tree, n => n.type?.name === 'Menu');
  const estudiante = menus(CabeceraAula(props('student')));
  assert.equal(estudiante.length, 1);
  assert.equal(estudiante[0].props.label, 'Más acciones del aula');
  assert.deepEqual(estudiante[0].props.items.map(item => [item.label, !!item.peligro]), [['Salir del aula', true]]);
  estudiante[0].props.items[0].onSelect();
  assert.deepEqual(salidas, ['student']);
  assert.equal(menus(CabeceraAula(props('teacher'))).length, 0);
  assert.equal(menus(CabeceraAula({ ...props('student'), onLeave: undefined })).length, 0);
});
