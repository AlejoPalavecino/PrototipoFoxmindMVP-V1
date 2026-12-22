// Corte 5 del rediseño, parte 5f.3: Estudiantes une plantel y progreso en una tabla, la ficha es una página con su
// dirección y la lectura de Foxy se pide a pedido (AU-10). Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const R = '11111111-1111-4111-8111-111111111111';
const E = '33333333-3333-4333-8333-333333333333';
const rutas = () => loadTsModule('apps/web/src/application/navigation/aula-rutas.ts');
const text = node => typeof node === 'string' ? node : typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('')
  : node?.props ? [node.props.titulo, text(node.props.children)].filter(Boolean).join('') : '';
const esBoton = n => n.type === 'button' || n.type?.name === 'Boton';
const botones = (tree, re) => descendants(tree, n => esBoton(n) && (re.test(text(n)) || re.test(n.props['aria-label'] ?? '')));

test('la ficha tiene su dirección dentro de Estudiantes y una dirección inválida no la abre', () => {
  const { aulaHref, rutaAula } = rutas();
  assert.equal(aulaHref(R, 'members', '', E), `/aulas/${R}/estudiantes/${E}`);
  assert.equal(aulaHref(R, 'wall', '', E), `/aulas/${R}/muro`, 'sólo Estudiantes lleva ficha');
  assert.deepEqual(rutaAula(`/aulas/${R}/estudiantes/${E}`), { id: R, tab: 'members', consulta: '', vieja: `/mis-aulas?aula=${R}`, estudiante: E });
  assert.equal(rutaAula(`/aulas/${R}/estudiantes`).estudiante, undefined);
  assert.equal(rutaAula(`/aulas/${R}/muro/${E}`), null);
  assert.equal(rutaAula(`/aulas/${R}/estudiantes/no-es-un-id`), null);
  const { safeDestination } = loadTsModule('apps/web/src/application/navigation/destinations.ts');
  assert.equal(safeDestination(`/aulas/${R}/estudiantes/${E}`), `/aulas/${R}/estudiantes/${E}`);
});

test('la tabla une a cada integrante con su promedio publicado, sus entregas a término y su semáforo', () => {
  const { filasEstudiantes } = loadTsModule('apps/web/src/application/workflows/classroom-workspace/EstudiantesAula.tsx');
  const completion = (expected, onTime) => ({ expected, onTime, delivered: onTime, pending: 0, late: 0, pendingResubmissions: 0, percentage: null, emptyLabel: null });
  const progreso = { scope: 'classroom', students: [
    { studentId: 'a', performance: { graded: 2, average: '8.25' }, completion: completion(4, 3) },
    { studentId: 'b', performance: { graded: 0, average: null }, completion: completion(0, 0) },
  ] };
  const filas = filasEstudiantes([{ studentId: 'a', firstName: 'Ana', lastName: 'Uno' }, { studentId: 'b', firstName: 'Beto', lastName: 'Dos' },
    { firstName: 'Sin', lastName: 'Id' }], progreso, new Map([['a', { priority: 'medium' }]]));
  assert.deepEqual(filas, [
    { studentId: 'a', nombre: 'Ana', apellido: 'Uno', promedio: '8.25', entregas: { aTermino: 3, esperadas: 4 }, prioridad: 'medium' },
    { studentId: 'b', nombre: 'Beto', apellido: 'Dos', promedio: null, entregas: null, prioridad: undefined },
  ]);
  assert.equal(filasEstudiantes([{ studentId: 'a', firstName: 'Ana', lastName: 'Uno' }], null, undefined)[0].promedio, null, 'sin progreso todavía');
});

test('cada fila abre la ficha; sin estudiantes se ve el vacío y se puede invitar', async () => {
  const { EstudiantesRediseno } = loadTsModule('apps/web/src/features/classrooms/members/EstudiantesRediseno.tsx');
  const abiertas = [];
  const filas = [{ studentId: 'a', nombre: 'Ana', apellido: 'Uno', promedio: '8.5', entregas: { aTermino: 3, esperadas: 4 } },
    { studentId: 'b', nombre: 'Beto', apellido: 'Dos', promedio: null, entregas: null }];
  const view = hookView(EstudiantesRediseno, { aula: 'Ciencias', filas, cargando: false, onReintentar() {}, onFicha: id => abiertas.push(id), onInvitar() {}, codigo: 'ABCD1234' });
  await view.flush();
  const contenido = text(view.tree);
  assert.match(contenido, /2 estudiantes en Ciencias/);
  assert.match(contenido, /8,5/);
  const tira = descendants(view.tree, n => n.type?.name === 'TiraEntregas')[0];
  assert.deepEqual([tira.props.hechas, tira.props.total], [3, 4], 'la tira sale de lo que hay: a término de total');
  assert.match(tira.props.etiqueta, /3 de 4/);
  assert.match(contenido, /Sin plazos cerrados/);
  botones(view.tree, /Ver ficha de Beto Dos/)[0].props.onClick();
  assert.deepEqual(abiertas, ['b']);
  assert.equal(descendants(view.tree, n => n.type?.name === 'CodigoAula')[0].props.codigo, 'ABCD1234', 'el código se copia desde la cabecera');
  const nueva = hookView(EstudiantesRediseno, { aula: 'Ciencias', filas: [], cargando: false, onReintentar() {}, onFicha() {}, onInvitar() {} });
  await nueva.flush();
  const accionDelVacio = view => descendants(view.tree, n => n.type?.name === 'EstadoVacio')[0].props.accion;
  assert.equal(text(accionDelVacio(nueva)), 'Invitar a tu grupo', 'el vacío invita');
  const vacia = hookView(EstudiantesRediseno, { aula: 'Ciencias', filas: [], cargando: false, onReintentar() {}, onFicha() {} });
  await vacia.flush();
  assert.equal(descendants(vacia.tree, n => n.type?.name === 'EstadoVacio')[0].props.titulo, 'Todavía no entró nadie');
  assert.equal(accionDelVacio(vacia), undefined, 'un aula archivada no invita');
});

test('«Pedir lectura» sólo aparece cuando hay algo para pedir y usa la operación de pedido', async () => {
  const { StudentAiSummary } = loadTsModule('apps/web/src/features/grading/progress/StudentAiSummary.tsx');
  const pedidos = [];
  const operaciones = estado => ({ load: async () => estado, request: async () => { pedidos.push(1); return { state: 'PENDING' }; } });
  for (const [estado, visible] of [[{ state: 'AVAILABLE' }, true], [{ state: 'STALE' }, true], [{ state: 'FAILED', error: 'X' }, true],
    [{ state: 'FAILED', error: 'AI_MONTHLY_BUDGET_EXCEEDED' }, false], [{ state: 'PENDING' }, false], [{ state: 'READY' }, false],
    [{ state: 'INSUFFICIENT_EVIDENCE' }, false]]) {
    const view = hookView(StudentAiSummary, { operations: operaciones(estado), classroomId: R, studentId: E });
    await view.flush();
    assert.equal(botones(view.tree, /^Pedir lectura$/).length, visible ? 1 : 0, estado.state);
  }
  const view = hookView(StudentAiSummary, { operations: operaciones({ state: 'AVAILABLE' }), classroomId: R, studentId: E });
  await view.flush();
  botones(view.tree, /^Pedir lectura$/)[0].props.onClick();
  await view.flush();
  assert.equal(pedidos.length, 1);
  assert.equal(descendants(view.tree, n => n.type?.name === 'Analysis')[0].props.data.state, 'PENDING');
  assert.equal(botones(view.tree, /^Pedir lectura$/).length, 0);
});

test('la ficha dentro del aula es una página; en Inicio sigue siendo un diálogo', () => {
  const ficha = fs.readFileSync('apps/web/src/features/teacher-support/TeacherSupportDialog.tsx', 'utf8');
  assert.match(ficha, /presentation === 'page'/);
  assert.match(ficha, /presentation === 'dialog' \? <button[^>]*>Cerrar ficha/);
  const aula = fs.readFileSync('apps/web/src/application/workflows/classroom-workspace/EstudiantesAula.tsx', 'utf8');
  assert.match(aula, /presentation="page"/);
  assert.match(aula, />Volver a Estudiantes</);
  const inicio = fs.readFileSync('apps/web/src/screens/home-screen.tsx', 'utf8');
  assert.doesNotMatch(inicio, /presentation="page"/);
  const vista = fs.readFileSync('apps/web/src/application/workflows/classroom-workspace/Aula.tsx', 'utf8');
  assert.match(vista, /\{estudiantesDelAula\}/);
  assert.doesNotMatch(vista, /TeacherSupportDialog/, 'la ficha ya no se abre como diálogo dentro del aula');
});
