// Corte 7 · parte 7d: corregir con la rúbrica por niveles (AT-13), publicar sin nota (AT-12) y el marco fuera de la isla.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { gradingFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import { gradingView } from './helpers/audit-grade-dto.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join('') : text(node?.props?.children ?? '');
const criterios = [{ name: 'Contenido', description: 'Evidencias', weight: 60 }, { name: 'Claridad', description: 'Explicación', weight: 40 }];
const boton = (view, etiqueta) => descendants(view.tree, node => node.type === 'button' && text(node) === etiqueta)[0];
const porEtiqueta = (view, etiqueta) => descendants(view.tree, node => node.props?.['aria-label'] === etiqueta)[0];

test('cada criterio se califica por nivel y se guarda como 10, 6,5 o 3 en rubricMarks', () => {
  const { BrujulaRubricScoring, rubricLevelName } = loadTsModule('apps/web/src/features/grading/ui/brujula-grading-rubric.tsx');
  const cambios = [];
  const arbol = BrujulaRubricScoring({ criteria: criterios, marks: {}, disabled: false, onChange: (indice, puntaje) => cambios.push([indice, puntaje]) });
  const grupos = descendants(arbol, node => node.props?.role === 'radiogroup');
  assert.deepEqual(grupos.map(grupo => grupo.props['aria-label']), ['Nivel de Contenido', 'Nivel de Claridad']);
  const niveles = descendants(grupos[0], node => node.type === 'button');
  assert.deepEqual(niveles.map(nivel => [nivel.props.children].flat(Infinity)[0]), ['Logrado', 'En proceso', 'Inicial']);
  for (const nivel of niveles) nivel.props.onClick();
  descendants(grupos[1], node => node.type === 'button')[1].props.onClick();
  assert.deepEqual(cambios, [[0, '10'], [0, '6.5'], [0, '3'], [1, '6.5']]);
  assert.equal(rubricLevelName('6.50'), 'En proceso');
  assert.equal(rubricLevelName('7'), null);
  const html = renderToStaticMarkup(BrujulaRubricScoring({ criteria: criterios, marks: { 0: '10', 1: '6.5' }, disabled: false, onChange() {} }));
  assert.match(html, /<output aria-live="polite">8,60 \/ 10<\/output>/); // 10 × 60 % + 6,5 × 40 %
});

test('la rúbrica publicada muestra el nombre del nivel y un puntaje anterior como número', () => {
  const { BrujulaPublishedRubric } = loadTsModule('apps/web/src/features/grading/ui/brujula-grading-rubric.tsx');
  const html = renderToStaticMarkup(BrujulaPublishedRubric({ snapshot: criterios,
    marks: [{ criterionIndex: 0, score: '6.50' }, { criterionIndex: 1, score: '7.25' }] }));
  assert.match(html, /En proceso · 6,50 \/ 10/);
  assert.match(html, /<dd><span class="fmr-act-etq">7,25 \/ 10<\/span><\/dd>/);
});

test('una actividad sin nota se corrige sólo con la devolución y se publica con confirmación', async () => {
  const { GradingEditor } = loadTsModule('apps/web/src/features/grading/editing/GradingEditor.tsx');
  const datos = structuredClone(gradingView), llamadas = [];
  datos.activity.gradingMode = 'UNGRADED'; datos.activity.evaluationRubric = criterios;
  const api = { call: async (ruta, metodo, cuerpo) => {
    llamadas.push({ ruta, metodo, cuerpo });
    if (metodo === 'POST' && cuerpo?.overallFeedback !== undefined)
      Object.assign(datos.grade, { id: 'grade', overallFeedback: cuerpo.overallFeedback, pending: !cuerpo.overallFeedback });
    return structuredClone(datos);
  } };
  const view = hookView(GradingEditor, gradingFixtureProps('GradingEditor', { api, roomId: 'room', attemptId: 'attempt', onClose() {}, onChanged: async () => {} }));
  try {
    await view.flush();
    assert.equal(descendants(view.tree, node => node.type?.name === 'BrujulaRubricScoring').length, 0);
    assert.equal(porEtiqueta(view, 'Nota final'), undefined);
    assert.equal(porEtiqueta(view, 'Calificación general'), undefined);
    assert.equal(porEtiqueta(view, 'Secciones de evaluación'), undefined);
    assert.equal(boton(view, 'Publicar devolución').props.disabled, true); // sin devolución no hay nada que publicar
    porEtiqueta(view, 'Devolución general').props.onChange({ target: { value: 'Muy buen planteo.' } });
    await view.flush();
    await boton(view, 'Guardar borrador').props.onClick(); await view.flush();
    const guardado = llamadas.find(llamada => llamada.metodo === 'POST').cuerpo;
    assert.equal(guardado.overallGrade, null);
    assert.equal('rubricMarks' in guardado, false);
    assert.equal('finalGradeOverride' in guardado, false);
    assert.equal(boton(view, 'Publicar devolución').props.disabled, false);
    boton(view, 'Publicar devolución').props.onClick(); await view.flush();
    const confirmar = descendants(view.tree, node => node.type?.name === 'Dialogo' && node.props.titulo === 'Así verá la devolución el estudiante')[0];
    assert.ok(confirmar, 'publicar pide confirmación (AT-15)');
    const nota = descendants(confirmar, node => node.type?.name === 'FeedbackGrade')[0];
    assert.equal(nota.props.grade, null); // se muestra «Sin nota», nunca un cero
    assert.match(text(descendants(confirmar, node => node.type?.name === 'Nota')), /No lleva nota ni cuenta para promedios/);
  } finally { view.close(); }
});

test('la corrección y el intento consultado se abren con el marco del rediseño, sin la pantalla anterior', () => {
  const historial = readFileSync('apps/web/src/application/workflows/activity-session/AttemptHistory.tsx', 'utf8');
  assert.equal(existsSync('apps/web/src/application/workflows/activity-session/ActivityScreen.tsx'), false);
  assert.doesNotMatch(historial, /ActivityScreen|activity-session\.module\.css|shared-ui\/feedback/);
  // 7e: sin isla, la vista y el foco se dibujan en su lugar, sin portal.
  assert.match(historial, /\{vista\}\s*\{foco\}/);
  assert.doesNotMatch(historial, /enLugar/);
  for (const archivo of ['apps/web/src/features/grading/editing/GradingEditor.tsx', 'apps/web/src/features/grading/results/PublishedResult.tsx',
    'apps/web/src/features/grading/ui/brujula-grading-rubric.tsx']) {
    assert.doesNotMatch(readFileSync(archivo, 'utf8'), /grading\.module\.css|shared-ui\/feedback/, archivo);
  }
  assert.match(readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /grading\/styles\/rediseno\/corregir\.css/);
});

// La maqueta: «Guardar sin publicar» y «Publicar nota» están al final de la página, sin barra flotante. El pie
// fijo («siempre a mano») es una decisión de 7c sólo para resolver; la corrección no la hereda.
test('el pie de la corrección queda al final de la página, sin flotar', async () => {
  const sheets = new Map();
  const visit = path => {
    if (sheets.has(path)) return;
    const css = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//gu, '');
    sheets.set(path, css);
    for (const [, target] of css.matchAll(/@import\s+"([^"]+\.css)"/gu)) visit(new URL(target, `file:///${path}`).pathname.slice(1));
  };
  visit('apps/web/src/application/shell/styles/product.css');
  const { GradingEditor } = loadTsModule('apps/web/src/features/grading/editing/GradingEditor.tsx');
  const api = { call: async () => structuredClone(gradingView) };
  const view = hookView(GradingEditor, gradingFixtureProps('GradingEditor', { api, roomId: 'room', attemptId: 'attempt', onClose() {}, onChanged: async () => {} }));
  try {
    await view.flush();
    const pie = descendants(view.tree, node => node.type === 'footer' && descendants(node, hijo => hijo.type === 'button' && text(hijo) === 'Guardar borrador').length)[0];
    assert.ok(pie, 'el pie lleva guardar y publicar');
    const clases = String(pie.props.className).split(/\s+/u).filter(Boolean);
    const flotan = [];
    for (const [path, css] of sheets) {
      for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
        const alPie = selectors.split(',').some(selector => clases.some(clase => new RegExp(`\\.${clase}(?![\\w-])[^\\s>+~]*$`, 'u').test(selector.trim())));
        if (alPie && /(?:^|;)\s*position\s*:\s*(?:sticky|fixed)/u.test(body)) flotan.push(`${path}: ${selectors.trim()}`);
      }
    }
    assert.deepEqual(flotan, [], 'ninguna regla hace flotar el pie de la corrección');
  } finally { view.close(); }
});

// TASK-006: corregir como en la maqueta. Los botones se llaman «Guardar borrador» y «Publicar devolución», y la devolución
// se escribe debajo del trabajo entregado, sin pestañas; la rúbrica y la nota quedan en el lateral.
test('la devolución va debajo del trabajo entregado, sin pestañas, y los botones se llaman Guardar borrador y Publicar devolución', async () => {
  const { GradingEditor } = loadTsModule('apps/web/src/features/grading/editing/GradingEditor.tsx');
  const api = { call: async () => structuredClone(gradingView) };
  const view = hookView(GradingEditor, gradingFixtureProps('GradingEditor', { api, roomId: 'room', attemptId: 'attempt', onClose() {}, onChanged: async () => {} }));
  try {
    await view.flush();
    assert.ok(boton(view, 'Guardar borrador'), 'guardar se llama «Guardar borrador»');
    assert.ok(boton(view, 'Publicar devolución'), 'publicar se llama «Publicar devolución» también con nota');
    assert.equal(boton(view, 'Guardar corrección privada'), undefined);
    assert.equal(boton(view, 'Publicar calificación'), undefined);
    assert.equal(porEtiqueta(view, 'Secciones de evaluación'), undefined, 'sin pestañas');
    const trabajo = descendants(view.tree, node => node.props?.['aria-label'] === 'Trabajo entregado')[0];
    const lateral = descendants(view.tree, node => String(node.props?.className).includes('fmr-cor-lado'))[0];
    const devolucion = nodo => descendants(nodo, hijo => hijo.props?.['aria-label'] === 'Devolución general opcional').length;
    assert.equal(devolucion(lateral), 0, 'la devolución ya no está en el lateral');
    const columna = descendants(view.tree, node => node.props?.className === 'fmr-cor-izquierda')[0];
    assert.ok(columna && trabajo && descendants(columna, nodo => nodo.props?.['aria-label'] === 'Trabajo entregado').length, 'el trabajo está en la columna izquierda');
    assert.equal(devolucion(columna), 1, 'la devolución está en la columna del trabajo, debajo de la entrega');
    assert.equal(descendants(view.tree, node => String(node.props?.className).includes('fmr-cor-devolucion') && node.props.hidden).length, 0);
    // El pie sigue siendo lo último de la página.
    const hijos = descendants(view.tree, node => node.type === 'footer').map(pie => pie.props.className);
    assert.deepEqual(hijos, ['fmr-cor-pie']);
  } finally { view.close(); }
});

// AT-23: el aula archivada y la calificación publicada (sólo consulta) se dicen con EstadoVista.
test('AT-23 · la corrección de un aula archivada o ya publicada usa EstadoVista', async () => {
  const { GradingEditor } = loadTsModule('apps/web/src/features/grading/editing/GradingEditor.tsx');
  const estados = async cambios => {
    const datos = structuredClone(gradingView); cambios(datos);
    const view = hookView(GradingEditor, gradingFixtureProps('GradingEditor', { api: { call: async () => structuredClone(datos) }, roomId: 'room', attemptId: 'attempt', onClose() {}, onChanged: async () => {} }));
    try { await view.flush(); return descendants(view.tree, node => node.type?.name === 'EstadoVista').map(node => `${node.props.estado}:${text(node)}`); } finally { view.close(); }
  };
  assert.deepEqual(await estados(datos => { datos.archived = true; datos.canSave = false; }), ['archivada:Aula archivada · la corrección es de solo consulta.']);
  assert.deepEqual(await estados(datos => { Object.assign(datos.grade, { id: 'g', isPublished: true, finalGrade: '8.00', pending: false }); }), ['consulta:Calificación publicada · solo consulta.']);
});
