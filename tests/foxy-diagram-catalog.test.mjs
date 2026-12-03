import test from 'node:test';
import assert from 'node:assert/strict';
import { diagramSamples } from './helpers/diagram-samples.mjs';
import { parseFoxyDiagram } from '../src/core/domain/foxy/visual-validation.ts';
import { diagramGuidance, diagramMatchesRequest, diagramRequestLine, diagramRequestOf, diagramBriefOf, diagramSchemaV3,
  requestableDiagramTypes } from '../src/core/domain/foxy/diagram-catalog.ts';
import { diagramLayout, wrapText } from '../src/core/domain/foxy/diagram-layout.ts';
import { parseStudyOutline } from '../src/core/domain/study/engine.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const copy = value => structuredClone(value);
const rejects = (value, why) => assert.throws(() => parseFoxyDiagram(value), undefined, why);

test('F4: cada tipo del catálogo se lee y los esquemas v1 y v2 siguen igual', () => {
  for (const [type, diagram] of Object.entries(diagramSamples)) {
    const parsed = parseFoxyDiagram(copy(diagram));
    assert.equal(parsed.type, type);
    assert.deepEqual(parsed, diagram);
  }
  const v2 = { schemaVersion: 'foxy-diagram-v2', title: 'Luz', description: 'Luz y sombra.', direction: 'TOP_DOWN',
    nodes: [{ id: 'a', label: 'Luz', explanation: 'x' }, { id: 'b', label: 'Sombra', explanation: 'y' }],
    edges: [{ from: 'a', to: 'b', label: 'produce', explanation: 'z' }] };
  assert.deepEqual(parseFoxyDiagram(copy(v2)), v2);
  assert.equal(diagramSamples.CONCEPT_MAP.nodes[0].example, 'La luz del Sol.');
});

test('F4: cada tipo tiene su forma y se rechaza la que no la cumple', () => {
  const tree = copy(diagramSamples.TREE); tree.edges.push({ from: 'pl', to: 've', label: 'x', explanation: 'y' });
  rejects(tree, 'un nodo del árbol con dos padres');
  const deep = copy(diagramSamples.TREE); deep.nodes.push({ id: 'z', label: 'Z', explanation: 'z' }, { id: 'w', label: 'W', explanation: 'w' });
  deep.edges.push({ from: 'fl', to: 'z', label: 'x', explanation: 'y' }, { from: 'z', to: 'w', label: 'x', explanation: 'y' });
  rejects(deep, 'más de cuatro niveles');
  const skip = copy(diagramSamples.PROCESS); skip.edges[1] = { from: 'esof', to: 'int', label: 'salta', explanation: 'y' };
  rejects(skip, 'un proceso con un salto');
  const open = copy(diagramSamples.CYCLE); open.edges.pop();
  rejects(open, 'un ciclo que no vuelve al inicio');
  const short = copy(diagramSamples.CYCLE); short.nodes = short.nodes.slice(0, 2);
  short.edges = [{ from: 'ev', to: 'co', label: 'a', explanation: 'b' }, { from: 'co', to: 'ev', label: 'a', explanation: 'b' }];
  rejects(short, 'un ciclo de dos pasos');
  const undated = copy(diagramSamples.TIMELINE); delete undated.nodes[1].when;
  rejects(undated, 'un hito sin fecha');
  const dated = copy(diagramSamples.CONCEPT_MAP); dated.nodes[0].when = '1810';
  rejects(dated, 'una fecha fuera de la línea de tiempo');
  const cells = copy(diagramSamples.COMPARISON); cells.criteria[0].values.pop();
  rejects(cells, 'una fila con menos valores que columnas');
  const linked = copy(diagramSamples.COMPARISON); linked.edges = [{ from: 'an', to: 've', label: 'a', explanation: 'b' }];
  rejects(linked, 'un cuadro con flechas');
  const stray = copy(diagramSamples.CONCEPT_MAP); stray.criteria = diagramSamples.COMPARISON.criteria;
  rejects(stray, 'filas fuera del cuadro comparativo');
  const loop = copy(diagramSamples.CAUSE_EFFECT); loop.edges.push({ from: 'in', to: 'll', label: 'causa', explanation: 'y' });
  rejects(loop, 'una cadena causal circular');
  const alone = copy(diagramSamples.CONCEPT_MAP); alone.nodes.push({ id: 'z', label: 'Suelta', explanation: 'z' });
  rejects(alone, 'un concepto sin relación');
  const extra = copy(diagramSamples.CONCEPT_MAP); extra.nodes[0].color = 'red';
  rejects(extra, 'campos desconocidos');
  rejects({ ...copy(diagramSamples.TREE), type: 'VENN' }, 'un tipo fuera del catálogo');
});

test('F4: el pedido lleva el tipo en la primera línea y el resultado tiene que respetarlo', () => {
  const line = diagramRequestLine('TIMELINE', 'Hechos de 1810 a 1816');
  assert.equal(line, 'Tipo de esquema: línea de tiempo.\nHechos de 1810 a 1816');
  assert.equal(diagramRequestOf(line), 'TIMELINE');
  assert.equal(diagramBriefOf(line), 'Hechos de 1810 a 1816');
  assert.equal(diagramRequestLine('AUTO', 'Libre'), 'Libre');
  assert.equal(diagramRequestOf('Libre'), 'AUTO');
  for (const type of requestableDiagramTypes) assert.equal(diagramRequestOf(diagramRequestLine(type, 'x')), type);
  assert.ok(diagramMatchesRequest(diagramSamples.CYCLE, 'PROCESS'), 'proceso o ciclo acepta un ciclo');
  assert.ok(!diagramMatchesRequest(diagramSamples.TREE, 'PROCESS'));
  assert.ok(diagramMatchesRequest(diagramSamples.TREE, 'AUTO'));
  assert.match(diagramGuidance('COMPARISON'), /Usá type COMPARISON\./);
  assert.match(diagramGuidance('AUTO'), /Elegí en type/);
  assert.match(diagramGuidance('AUTO'), /no inventes fuentes/);
  assert.deepEqual(diagramSchemaV3.properties.type.enum, ['CONCEPT_MAP', 'TREE', 'PROCESS', 'CYCLE', 'TIMELINE', 'COMPARISON', 'CAUSE_EFFECT']);
});

test('F4: la geometría ubica cada tipo sin cajas superpuestas y corta el texto largo', () => {
  for (const [type, diagram] of Object.entries(diagramSamples)) {
    const layout = diagramLayout(diagram);
    assert.ok(layout.width > 0 && layout.height > 0, type);
    const boxes = layout.boxes;
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1))
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${type}: ${a.id} y ${b.id} se tocan`);
    for (const box of boxes) assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= layout.width && box.y + box.h <= layout.height, type);
    assert.equal(layout.links.length, diagram.edges.length, type);
  }
  assert.equal(diagramLayout(diagramSamples.COMPARISON).cells.length, 3 * 3);
  assert.ok(diagramLayout(diagramSamples.TIMELINE).axis);
  assert.deepEqual(wrapText('uno dos tres cuatro', 8, 2), ['uno dos', 'tres…']);
  assert.deepEqual(wrapText('palabralarguísima', 8, 3), ['palabral', 'arguísim', 'a']);
});

test('F4: el proveedor docente con el perfil v4 devuelve v3 del tipo pedido', async () => {
  const { parseDiagramResponse } = await import('../apps/api/src/modules/foxy/visuals/infrastructure/providers/foxy-diagram-adapter-response.ts');
  const { visualProfileVersions } = await import('../apps/api/src/modules/foxy/domain/visual-profile.ts');
  assert.equal(visualProfileVersions.DIAGRAM.current, 'foxy-diagram-provider-v4');
  assert.ok(visualProfileVersions.DIAGRAM.historical.includes('foxy-diagram-provider-v3'));
  const answer = diagram => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(diagram) }] } }] });
  assert.equal(parseDiagramResponse(answer(diagramSamples.TIMELINE), true, false, 'TIMELINE').diagram.type, 'TIMELINE');
  assert.equal(parseDiagramResponse(answer(diagramSamples.CYCLE), true, false, 'PROCESS').diagram.type, 'CYCLE');
  assert.throws(() => parseDiagramResponse(answer(diagramSamples.TREE), true, false, 'TIMELINE'), /INVALID_AI_OUTPUT/);
  assert.throws(() => parseDiagramResponse(answer(diagramSamples.TREE), true, true), /INVALID_AI_OUTPUT/, 'el perfil v3 sigue pidiendo v2');
});

test('F4: el PNG del servidor dibuja cada tipo de forma determinista', async () => {
  const { createFoxyDiagramRenderer } = await import('../apps/api/src/modules/foxy/visuals/infrastructure/diagram-renderer.ts');
  const renderer = createFoxyDiagramRenderer({ timeoutMs: 15000 });
  for (const diagram of Object.values(diagramSamples)) {
    const request = { diagram, aspectRatio: '4:3', signal: new AbortController().signal };
    const first = await renderer.render(request), second = await renderer.render(request);
    assert.equal(first.width, 1600); assert.equal(first.rendererVersion, 'foxy-diagram-png-v1');
    assert.equal(first.digest, second.digest);
  }
  const { createTypedDiagramSvg } = await import('../apps/api/src/modules/foxy/visuals/infrastructure/diagram-renderer-typed.ts');
  const svg = createTypedDiagramSvg({ ...diagramSamples.COMPARISON, title: '<script>x</script>' }, 1600, 1200);
  assert.match(svg, /&lt;script&gt;/); assert.doesNotMatch(svg, /<script>/);
  assert.match(createTypedDiagramSvg(diagramSamples.TIMELINE, 1600, 1200), />1810</);
});

test('F4: Conectar ideas pide el tipo y acepta sólo un esquema que lo cumple', () => {
  assert.equal(parseStudyOutline(copy(diagramSamples.TREE), 'TREE').type, 'TREE');
  assert.equal(parseStudyOutline(copy(diagramSamples.TREE)).type, 'TREE');
  assert.throws(() => parseStudyOutline(copy(diagramSamples.TREE), 'TIMELINE'), /INVALID_STUDY_OUTPUT/);
  const v2 = { schemaVersion: 'foxy-diagram-v2', title: 'Luz', description: 'Luz.', direction: 'TOP_DOWN',
    nodes: [{ id: 'a', label: 'A', explanation: 'x' }, { id: 'b', label: 'B', explanation: 'y' }], edges: [{ from: 'a', to: 'b', label: 'c', explanation: 'z' }] };
  assert.equal(parseStudyOutline(copy(v2)).schemaVersion, 'foxy-diagram-v2', 'sin tipo pedido, un v2 sigue valiendo');
  assert.throws(() => parseStudyOutline(copy(v2), 'CONCEPT_MAP'), /INVALID_STUDY_OUTPUT/);
  const { studyGenerationData } = loadTsModule('apps/web/src/features/study/model/study-transitions.ts');
  assert.equal(studyGenerationData('OUTLINE', 'x', ['t'], 5, 'MEDIUM', { diagramType: 'TIMELINE' }).diagramType, 'TIMELINE');
  assert.ok(!('diagramType' in studyGenerationData('OUTLINE', 'x', ['t'], 5, 'MEDIUM', { diagramType: 'AUTO' })));
  assert.ok(!('diagramType' in studyGenerationData('NOTE', 'x', ['t'], 5, 'MEDIUM', { diagramType: 'TIMELINE' })));
  const { studyGenerationRetryData } = loadTsModule('apps/web/src/features/study/model/study-generation.ts');
  assert.equal(studyGenerationRetryData({ kind: 'OUTLINE', message: 'm', topicIds: [], questionCount: 5, difficulty: 'MEDIUM', diagramType: 'TREE' }).diagramType, 'TREE');
});

test('F4: el docente elige el tipo de esquema y el estudiante lo elige en Conectar ideas', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { componentWithPorts } = await import('./foxmind-3d-flows-loader.test.mjs');
  const { descendants, hookView } = await import('./agenda-ui-helpers.test.mjs');
  const { FoxyVisualWorkspace } = componentWithPorts('apps/web/src/features/foxy/visuals/foxy-visual-workspace.tsx', {});
  const prompts = [];
  const props = (prompt, kind = 'DIAGRAM') => ({ capabilities: { DIAGRAM: true, IMAGE: true }, kind, prompt, aspectRatio: '4:3', jobs: [], selectedId: null,
    busy: false, error: null, assetFileUrl: () => '', actions: { setKind() {}, setPrompt: value => prompts.push(value), setAspectRatio() {}, start() {} } });
  const view = hookView(FoxyVisualWorkspace, props('Tipo de esquema: línea de tiempo.\nHechos de Mayo'));
  try {
    await view.flush();
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /Tipo de esquema/);
    assert.match(html, /Hechos y períodos\./);
    assert.equal(descendants(view.tree, n => n.type === 'textarea')[0].props.value, 'Hechos de Mayo');
    descendants(view.tree, n => n.type === 'input' && n.props.value === 'COMPARISON')[0].props.onChange();
    descendants(view.tree, n => n.type === 'textarea')[0].props.onChange({ target: { value: 'Otra idea' } });
    assert.deepEqual(prompts, ['Tipo de esquema: cuadro comparativo.\nHechos de Mayo', 'Tipo de esquema: línea de tiempo.\nOtra idea']);
    descendants(view.tree, n => n.type === 'input' && n.props.value === 'IMAGE')[0].props.onChange();
    assert.equal(prompts.at(-1), 'Hechos de Mayo', 'una imagen no lleva la línea del tipo');
  } finally { view.close(); }
  assert.doesNotMatch(renderToStaticMarkup(createElement(FoxyVisualWorkspace, props('Un dibujo', 'IMAGE'))), /Tipo de esquema/);
  const { StudyToolDock } = componentWithPorts('apps/web/src/features/study/tools/study-tool-dock.tsx', {});
  const chosen = [];
  const dock = kind => createElement(StudyToolDock, { kind, selected: [], topics: [], count: 5, difficulty: 'MEDIUM', error: '', onBrief() {}, onCount() {},
    onDifficulty() {}, onClose() {}, diagramType: 'TREE', onDiagramType: value => chosen.push(value) });
  const outline = renderToStaticMarkup(dock('OUTLINE'));
  assert.match(outline, /Tipo de esquema/);
  assert.match(outline, /aria-pressed="true"[^>]*>Árbol desplegable/);
  assert.match(outline, /Tema, subtemas y detalle\./);
  assert.doesNotMatch(renderToStaticMarkup(dock('NOTE')), /Tipo de esquema/);
});
