// Corte 8 de la revisión de fidelidad (TASK-008): Mi progreso, Progreso docente y la ficha del estudiante como la maqueta,
// con los mismos datos y las mismas reglas (AU-6, AU-10, AU-14). Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join('') : text(node?.props?.children ?? '');
const clases = node => (node?.props?.className ?? '').split(' ');
const conClase = (tree, clase) => descendants(tree, node => clases(node).includes(clase));
const completion = { expected: 3, delivered: 2, pending: 1, onTime: 2, late: 0, pendingResubmissions: 0, percentage: '66.67', emptyLabel: null };
const plan = { total: 2, taught: 1, percentage: '50', units: [{ id: 'u', name: 'Unidad', total: 2, taught: 1 }] };
const actividad = (id, grade, extra = {}) => ({ id, title: id, type: 'ASSIGNMENT', expected: true, pendingResubmission: false, grade,
  firstSubmission: { id: 'e-' + id, number: 1, submittedAt: '2026-11-15T12:00:00Z', appliedDeadlineAt: null, late: false },
  publishedAttemptId: grade === null ? null : 'p-' + id, ...extra });

test('Mi progreso: notas con gráfico y tabla con «Ver devolución», y los temas al costado', () => {
  const { StudentOverview } = loadTsModule('apps/web/src/features/grading/progress/MiProgreso.tsx');
  const abiertas = [];
  const data = { scope: 'self', revision: '1', archived: false, plan, studentId: 's', firstName: 'Ana', lastName: 'Uno', currentMember: true, completion,
    performance: { graded: 2, average: '7' }, activities: [actividad('Diagnóstico', '6'), actividad('Lectura', null, { gradingMode: 'UNGRADED', publishedAttemptId: 'p-l' }),
      actividad('TP 1', '8'), actividad('Sin publicar', null)] };
  const lado = createElement('aside', { id: 'temas' });
  const tree = StudentOverview({ data, onOpenResult: (...args) => abiertas.push(args), children: lado });
  const [dos] = conClase(tree, 'fmr-prog-dos');
  assert.ok(dos, 'notas y temas van en dos columnas');
  assert.equal(conClase(dos, 'fmr-prog-lado')[0].props.children, lado, 'los temas quedan al costado');
  const [notas] = conClase(dos, 'fmr-h-feedback');
  assert.match(text(notas), /Tus notas y devoluciones.*Sólo ves lo que tu docente ya publicó/);
  const [grafico] = descendants(notas, node => node.type?.name === 'GraficoNotas');
  assert.deepEqual(grafico.props.puntos, [{ rotulo: 'Diagnóstico', nota: 6 }, { rotulo: 'TP 1', nota: 8 }], 'el gráfico sólo dibuja notas publicadas');
  const filas = descendants(notas, node => node.type === 'tr').slice(1);
  assert.deepEqual(filas.map(fila => text(descendants(fila, node => node.type === 'th')[0])), ['Diagnóstico', 'Lectura', 'TP 1']);
  assert.match(text(filas[1]), /Sin nota/, 'una devolución sin nota no se vuelve un cero');
  const ver = descendants(notas, node => node.type === 'button' && text(node) === 'Ver devolución');
  assert.equal(ver.length, 3);
  ver[2].props.onClick();
  assert.deepEqual(abiertas, [['TP 1', 'p-TP 1']]);
  const sinLado = StudentOverview({ data: { ...data, activities: [] } });
  assert.equal(conClase(sinLado, 'fmr-prog-lado').length, 0);
  assert.match(text(conClase(sinLado, 'fmr-h-feedback')[0]), /Tus devoluciones aparecerán acá/);
  assert.equal(descendants(sinLado, node => node.type?.name === 'GraficoNotas').length, 0);
});

test('Mi progreso entrega los temas (AU-14) a la columna del costado', async () => {
  const { Progress } = loadTsModule('apps/web/src/features/grading/progress/Progress.tsx');
  const data = { scope: 'self', revision: '1', archived: false, plan, studentId: 's', firstName: 'Ana', lastName: 'Uno', currentMember: true, completion,
    performance: { graded: 0, average: null }, activities: [], topics: { best: [], reinforce: [{ topicId: 't', name: 'Fracciones' }] } };
  const view = hookView(Progress, { operations: { load: async () => data }, classroomId: 'r', expectedScope: 'self' });
  try {
    await view.flush();
    const [resumen] = descendants(view.tree, node => node.type?.name === 'StudentOverview');
    assert.equal(resumen.props.children.type.name, 'TemasDelEstudiante');
    assert.equal(descendants(view.tree, node => node.type?.name === 'UnitProgress').length, 1);
  } finally { view.close(); }
  const { TemasDelEstudiante } = loadTsModule('apps/web/src/features/grading/progress/TemasDelEstudiante.tsx');
  const html = renderToStaticMarkup(createElement(TemasDelEstudiante, { temas: { reinforce: [{ topicId: 't', name: 'Fracciones' }], best: [{ topicId: 'b', name: 'Decimales' }] } }));
  assert.match(html, /<ul class="fmr-prog-puntos" data-reforzar=""><li>Fracciones<\/li>/);
  assert.match(html, /<ul class="fmr-prog-puntos"><li>Decimales<\/li>/);
});

test('el gráfico de notas no dibuja una línea de aprobación y, con leyenda, deja a la lista como versión accesible', () => {
  const { GraficoNotas, TiraEntregas } = loadTsModule('apps/shared-ui/rediseno/grafico-notas.tsx');
  const puntos = [{ rotulo: 'Diagnóstico', nota: 6.5 }, { rotulo: 'TP inicial con un nombre largo', nota: 0 }];
  const simple = renderToStaticMarkup(createElement(GraficoNotas, { puntos, titulo: 'Tus notas' }));
  assert.match(simple, /role="img" aria-label="Tus notas: Diagnóstico, 6,5; TP inicial con un nombre largo, 0"/);
  assert.equal((simple.match(/<line /g) ?? []).length, 2, 'sólo el eje y la guía del 10: la especificación no fija un umbral');
  assert.match(simple, />TP inicial…</);
  const leyenda = renderToStaticMarkup(createElement(GraficoNotas, { puntos, leyenda: true }));
  assert.match(leyenda, /<svg class="fmr-graf-notas"[^>]*aria-hidden="true"/);
  assert.equal((leyenda.match(/<meter /g) ?? []).length, 2);
  assert.match(leyenda, /aria-label="TP inicial con un nombre largo"/);
  assert.equal(renderToStaticMarkup(createElement(GraficoNotas, { puntos: [] })), '');
  const tira = renderToStaticMarkup(createElement(TiraEntregas, { hechas: 3, total: 4, rotulos: true, etiqueta: '3 de 4' }));
  assert.match(tira, /role="img" aria-label="3 de 4"/);
  assert.equal((tira.match(/data-hecha=""/g) ?? []).length, 3);
  assert.match(tira, />Falta</);
  assert.match(renderToStaticMarkup(createElement(TiraEntregas, { hechas: 2, total: 20 })), /fmr-tira-barra/);
  assert.equal(renderToStaticMarkup(createElement(TiraEntregas, { hechas: 0, total: 0 })), '');
});

test('Progreso docente conserva su contenido y lista a cada estudiante en una tabla', () => {
  const { TeacherOverview } = loadTsModule('apps/web/src/features/grading/progress/ProgresoDocente.tsx');
  const abiertos = [];
  const estudiante = { studentId: 's1', firstName: 'Ana', lastName: 'Uno', currentMember: true, completion: { ...completion, expected: 2, delivered: 1 },
    performance: { graded: 1, average: '7.5' }, activities: [actividad('A', '7.5'), { ...actividad('B', null), firstSubmission: null }] };
  const tree = TeacherOverview({ data: { scope: 'classroom', plan, students: [estudiante], completion, performance: { average: '7.5', gradedStudents: 1 } },
    onOpenStudent: id => abiertos.push(id) });
  assert.deepEqual(conClase(tree, 'fmr-prog-metricas')[0].props.children.map(seccion => text(seccion).split(/\d/)[0]), ['Por acompañar', 'Entregas recibidas', 'Plan trabajado']);
  const [tabla] = conClase(tree, 'fmr-prog-personas');
  assert.equal(tabla.type, 'table');
  assert.deepEqual(descendants(tabla, node => node.type === 'th' && node.props.scope === 'col').map(text), ['Estudiante', 'Entregas', 'Promedio publicado', 'Recorrido']);
  assert.match(text(descendants(tabla, node => node.type === 'tr')[1]), /Ana Uno.*1 \/ 2.*7,5/);
  descendants(tabla, node => node.type === 'button' && text(node) === 'Ver recorrido')[0].props.onClick();
  assert.deepEqual(abiertos, ['s1']);
  const vacio = TeacherOverview({ data: { scope: 'classroom', plan, students: [], completion, performance: { average: null, gradedStudents: 0 } } });
  assert.equal(conClase(vacio, 'fmr-prog-personas').length, 0);
  assert.match(text(vacio), /Invitá a tu grupo para empezar a acompañar sus recorridos/);
});

test('la ficha muestra indicadores, notas, entregas y «Lectura de Foxy» en la página, sin «Análisis con IA»', async () => {
  const { TeacherSupportDialog } = loadTsModule('apps/web/src/features/teacher-support/TeacherSupportDialog.tsx');
  const record = { classroomId: 'r', classroomName: 'Matemática', studentId: 's', firstName: 'Ana', lastName: 'Uno', priority: 'medium', pending: [],
    completion: { expected: 4, delivered: 3 }, performance: { average: '6.5', graded: 2 }, grades: [{ activityId: 'a', title: 'Diagnóstico', grade: '7' }, { activityId: 'b', title: 'TP', grade: '6' }],
    observations: [], evaluatedAt: '2026-12-18T18:00:00Z', timeZone: 'America/Argentina/Buenos_Aires' };
  const lectura = createElement('p', { id: 'lectura' }, 'Lectura');
  const view = hookView(TeacherSupportDialog, { client: { record: async () => record, evidence: async () => ({}) }, student: { classroomId: 'r', studentId: 's', firstName: 'Ana', lastName: 'Uno' },
    onClose() {}, onRevoked() {}, presentation: 'page', progress: createElement('p', null, 'Progreso'), analysis: lectura });
  try {
    await view.flush();
    assert.equal(descendants(view.tree, node => node.type === 'button' && /Análisis con IA/.test(text(node))).length, 0);
    const [caja] = conClase(view.tree, 'fmr-fic-lectura');
    assert.equal(caja.props.children, lectura, 'la lectura va en la ficha, a la vista');
    const [contenido] = descendants(view.tree, node => node.type?.name === 'SupportRecordContent');
    const ficha = contenido.type(contenido.props);
    assert.match(text(conClase(ficha, 'fmr-fic-kpis')[0]), /Promedio publicado6,5.*Entregas al cierre3 de 4/);
    const [notas] = descendants(ficha, node => node.props?.['aria-label'] === 'Notas por actividad');
    const [grafico] = descendants(notas, node => node.type?.name === 'GraficoNotas');
    assert.equal(grafico.props.leyenda, true);
    assert.deepEqual(grafico.props.puntos, [{ rotulo: 'Diagnóstico', nota: 7 }, { rotulo: 'TP', nota: 6 }]);
    const [tira] = descendants(ficha, node => node.type?.name === 'TiraEntregas');
    assert.deepEqual([tira.props.hechas, tira.props.total, tira.props.etiqueta], [3, 4, '3 de 4 entregas obligatorias con plazo cumplido']);
    descendants(view.tree, node => node.type === 'button' && text(node) === 'Ver progreso individual')[0].props.onClick();
    await view.flush();
    assert.equal(conClase(view.tree, 'fmr-fic-lectura').length, 0, 'fuera de la ficha, la lectura no se dibuja');
  } finally { view.close(); }
});

test('«Lectura de Foxy» es una sección propia con «Pedir lectura» como botón del rediseño (AU-10)', async () => {
  const { StudentAiSummary } = loadTsModule('apps/web/src/features/grading/progress/StudentAiSummary.tsx');
  let pedidos = 0;
  const view = hookView(StudentAiSummary, { operations: { load: async () => ({ state: 'AVAILABLE' }), request: async () => { pedidos++; return { state: 'PENDING' }; } }, classroomId: 'r', studentId: 's' });
  try {
    await view.flush();
    assert.equal(view.tree.props['aria-label'], 'Lectura de Foxy');
    assert.match(text(view.tree), /Lectura de Foxy.*Usa parte de tu saldo mensual de IA/);
    const [pedir] = descendants(view.tree, node => node.type === 'button' && text(node) === 'Pedir lectura');
    assert.match(pedir.props.className, /fmr-btn fmr-btn-primario/);
    assert.equal(pedidos, 0, 'abrir la ficha no pide una lectura');
    pedir.props.onClick();
    await view.flush();
    assert.equal(pedidos, 1);
  } finally { view.close(); }
});

test('las hojas: heredado-progreso.css se retiró y la ficha tiene su propia hoja del rediseño', () => {
  const producto = fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8');
  assert.doesNotMatch(producto, /heredado-progreso/);
  assert.equal(fs.existsSync('apps/shared-ui/rediseno/heredado-progreso.css'), false);
  assert.match(producto, /progreso\.css";\n@import "\.\.\/\.\.\/\.\.\/features\/teacher-support\/styles\/rediseno\/ficha\.css";/);
  const ficha = fs.readFileSync('apps/web/src/features/teacher-support/styles/rediseno/ficha.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectores = [...ficha.matchAll(/(^|\})\s*([^{}@]+)\{/g)].flatMap(m => m[2].split(/,(?![^(]*\))/).map(parte => parte.trim())).filter(Boolean);
  assert.ok(selectores.length > 20);
  for (const selector of selectores) assert.match(selector, /^\.fmr \.fmr-fic/, selector);
  assert.deepEqual([...new Set([...ficha.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]).filter(v => !v.startsWith('--fmr-')))], []);
  for (const hoja of [ficha, fs.readFileSync('apps/web/src/features/grading/styles/rediseno/progreso.css', 'utf8')]) {
    assert.doesNotMatch(hoja, /outline:\s*(none|0)\b/);
    assert.doesNotMatch(hoja, /animation|transition/, 'sin movimiento: nada que respetar con prefers-reduced-motion');
  }
});
