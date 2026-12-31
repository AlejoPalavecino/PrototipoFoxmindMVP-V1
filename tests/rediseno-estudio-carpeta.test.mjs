import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

// Corte 11, parte 11g (odd/tasks/rediseno-estudio.md, TASK-007): la carpeta de Mi estudio con el chat común.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const ports = { '../../../shared/use-chat-attachments': { useChatAttachments: () => ({ items: [] }) }, '../../../../../shared-ui/use-chat-follow': { useChatFollow: () => ({}) } };
const units = [{ id: 'u1', title: 'La luz', topics: [{ id: 't1', title: 'Exposición' }, { id: 't2', title: 'Contraste' }] }];
const scored = { id: 'p0', kind: 'QUIZ', status: 'FINALIZED', title: 'Luz', questions: [], finalizedAt: '2030-01-05T10:00:00Z', result: { questions: [{ id: 'q', topicId: 't1', score: 1 }] } };
const base = {
  folder: { id: 'folder', name: 'Fotografía y luz', status: 'ACTIVE', bannerKey: 'x', units, linkedClassroomId: null },
  sources: [{ id: 's1', version: 'v1', title: 'luz.pdf', available: true, readable: true }], exams: [{ id: 'e1', title: 'Mi repaso', timeZone: 'UTC', sessions: [] }],
  memory: {}, practices: [scored], creations: [{ id: 'c1', title: 'Apunte de luz', kind: 'NOTE', markdown: 'x', createdAt: '2030-01-06T10:00:00Z' }],
  imageGenerationAvailable: false, conversations: [{ id: 'old', title: 'Primera', turns: [] }, { id: 'chat', title: 'Repaso', turns: [] }],
};

function carpeta(detail = base, props = {}) {
  const { StudyWorkspace } = componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx', ports);
  const view = hookView(StudyWorkspace, { detail, selectedConversationId: 'chat', catalog: { classrooms: [] }, onReload: async () => {}, run: async () => ({}), ...props });
  const by = predicate => { const [node] = descendants(view.tree, predicate); assert.ok(node); return node; };
  return { view, by, named: name => by(node => node.type?.name === name) };
}

test('la cabecera lleva volver, el nombre, «Sólo vos», los temas como contexto, Herramientas, Historial, Nueva y ⋯', async () => {
  const { view, by, named } = carpeta();
  try {
    await view.flush();
    const cascara = named('ChatCascara');
    assert.equal(cascara.props.titulo, 'Fotografía y luz');
    assert.equal(cascara.props.volver.props.href, '/carpetas-de-estudio');
    assert.equal(cascara.props.volver.props['aria-label'], 'Volver a Mi estudio');
    assert.match(renderToStaticMarkup(cascara.props.junto), /Sólo vos/);
    assert.equal(cascara.props.junto.props.onAbrir, undefined, 'sin aula vinculada no hay docente con quien compartir');
    const { grupos } = named('FoxyMenu').props;
    assert.deepEqual(grupos.map(grupo => grupo.label), ['Entender el tema', 'Practicar y prepararte']);
    assert.deepEqual(grupos[0].items.map(item => item.label), ['Entender un tema', 'Preparar un apunte', 'Conectar ideas'], 'la imagen, sólo si el servidor la ofrece');
    assert.deepEqual(grupos[1].items.map(item => item.label), ['Practicar', 'Crear ejercicios', 'Preparar una evaluación', 'Organizar mi repaso']);
    assert.deepEqual(by(node => node.type?.name === 'Menu' && node.props.label === 'Opciones de la carpeta').props.items.map(item => item.id), ['archivar', 'eliminar']);
    assert.equal(descendants(view.tree, node => node.type?.name === 'FoxyChatLayout').length, 0, 'ya no usa el armazón anterior del chat');
  } finally { view.close(); }
});

test('el contexto dice con qué temas trabaja Foxy y abre los temas; la bienvenida cuenta lo practicado', async () => {
  const { textoTemas } = loadTsModule('apps/web/src/features/study/workspace/study-carpeta.tsx');
  assert.equal(textoTemas([]), 'Toda la carpeta');
  assert.equal(textoTemas([{ title: 'Exposición' }]), 'Exposición');
  assert.equal(textoTemas([{ title: 'A' }, { title: 'B' }]), 'A y 1 más');
  const { view, by, named } = carpeta();
  try {
    await view.flush();
    assert.equal(named('FoxyBienvenida').props.titulo, '¿Qué hacemos hoy?', 'sin nombre no inventa uno');
    assert.equal(named('FoxyBienvenida').props.sub, 'Practicaste 1 de 2 temas. Elegí una herramienta o preguntame algo.');
    named('ContextoChat').props.onClick();
    await view.flush();
    assert.match(by(node => node.type?.name === 'Panel' && node.props.titulo === 'Temas de la carpeta').props.sub, /^1 de 2 practicados\./);
    assert.ok(descendants(view.tree, node => node.type?.name === 'StudyRail').length, 'los temas de la carpeta, con su dominio, se abren desde el contexto');
  } finally { view.close(); }
});

test('una carpeta unida a un aula que comparte el avance dice «Compartida» y abre qué ve el docente', async () => {
  const detail = { ...base, folder: { ...base.folder, linkedClassroomId: 'aula' } };
  const { view, named } = carpeta(detail, { compartida: true, catalog: { classrooms: [{ id: 'aula', name: 'Arte', academicYear: 2030 }] } });
  try {
    await view.flush();
    const estado = named('ChatCascara').props.junto;
    assert.match(renderToStaticMarkup(estado), /Compartida/);
    estado.props.onAbrir();
    await view.flush();
    assert.ok(descendants(view.tree, node => node.type?.name === 'StudyProgressSharingDialog').length);
  } finally { view.close(); }
});

test('el Historial junta conversaciones y creaciones, lo más nuevo arriba, y abre cada cosa en su lugar', async () => {
  const { creacionesCarpeta } = loadTsModule('apps/web/src/features/study/workspace/study-historial.tsx');
  const filas = creacionesCarpeta(base);
  assert.deepEqual(filas.map(fila => [fila.titulo, fila.tipo, fila.estado]), [['Apunte de luz', 'Apunte', ''], ['Luz', 'Práctica', 'Finalizada'], ['Mi repaso', 'Plan de repaso', '0 sesiones']]);
  assert.match(filas[0].fecha, /6/);
  const { view, named } = carpeta();
  try {
    await view.flush();
    named('BarraChat').props.onHistorial();
    await view.flush();
    const historial = named('StudyHistorial');
    const panel = historial.type(historial.props);
    assert.deepEqual(panel.props.conversaciones.map(item => [item.titulo, !!item.actual]), [['Repaso', true], ['Primera', false]]);
    assert.equal(panel.props.contextos, undefined, 'en una carpeta no hay contextos para filtrar');
    panel.props.onAbrirCreacion('e1');
    await view.flush();
    assert.ok(descendants(view.tree, node => node.type?.name === 'StudyExamPlanner' && node.props.examId === 'e1').length, 'el plan abre su recorrido');
  } finally { view.close(); }
});

test('el redactor es el del chat común, con el saldo, las fuentes y adjuntar', async () => {
  let visto = 0;
  const saldo = { estado: { snapshot: null }, ver: () => { visto++; } };
  const { view, named } = carpeta(base, { saldo });
  try {
    await view.flush();
    const redactor = named('RedactorChat');
    assert.equal(redactor.props.saldo, saldo.estado);
    redactor.props.onVerSaldo();
    assert.equal(visto, 1);
    assert.equal(redactor.props.fuentes.cantidad, 1);
    assert.equal(redactor.props.izquierda.type.name, 'ChatAttachmentButton');
  } finally { view.close(); }
});

test('la ruta entra al menú del rediseño, el saldo llega del menú y los estilos son de la capa', () => {
  const screen = read('apps/web/src/screens/study-screen.tsx');
  assert.match(screen, /function CarpetaConSaldo[\s\S]*useSaldoCompartido\(\)/u);
  assert.match(screen, /compartida=\{collection\.items\.find\(item => item\.id === id\)\?\.progressShared === true\}/u);
  assert.doesNotMatch(screen, /AccountNavbar/u, 'el menú anterior ya no se dibuja en Mi estudio');
  assert.match(read('apps/web/src/application/shell/styles/product.css'), /@import "..\/..\/..\/features\/study\/styles\/rediseno\/carpeta\.css";/u);
  const css = read('apps/web/src/features/study/styles/rediseno/carpeta.css');
  for (const rule of css.match(/^[^@/\s*}][^{]*\{/gmu) ?? []) assert.match(rule, /^\.fmr /u, `la regla «${rule}» empieza por .fmr`);
  assert.doesNotMatch(css, /var\(--(?!fmr-)/u, 'sólo variables --fmr-*');
});

// Desde el corte 4 de fidelidad los temas viven en el panel «Temas de la carpeta» (antes, el diálogo de contexto, TASK-015). Ninguna hoja que carga el
// producto puede ocultar esa sección en algún ancho: en escritorio el estudiante se quedaba sin poder elegir temas.
test('ninguna hoja del producto oculta los temas del diálogo de contexto en ningún ancho', () => {
  const sheets = new Map();
  const visit = path => {
    if (sheets.has(path)) return;
    const css = read(path).replace(/\/\*[\s\S]*?\*\//gu, '');
    sheets.set(path, css);
    for (const [, target] of css.matchAll(/@import\s+"([^"]+\.css)"/gu)) visit(new URL(target, `file:///${path}`).pathname.slice(1));
  };
  visit('apps/web/src/application/shell/styles/product.css');
  const hiding = [];
  for (const [path, css] of sheets) {
    for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
      const targetsSheet = selectors.split(',').some(selector => /\.(?:study|fmr-estudio-s)-rail-sheet(?![\w-])[^\s>+~]*$/u.test(selector.trim()));
      if (targetsSheet && /(?:^|;)\s*display\s*:\s*none/u.test(body)) hiding.push(`${path}: ${selectors.trim()}`);
    }
  }
  assert.ok(sheets.size > 10, 'se recorrieron las hojas que importa product.css');
  assert.deepEqual(hiding, [], 'la sección de temas queda visible');
  const panel = read('apps/web/src/features/study/workspace/study-temas-panel.tsx');
  assert.match(panel, /<section className="fmr-estudio-s-rail-sheet" aria-label="Temas y materiales">\{rail\}<\/section>/u);
  assert.match(read('apps/web/src/features/study/ui/study-workspace.tsx'), /rail=\{rail\(\)\}/u, 'la carpeta pasa los temas al panel');
});

// Terminación (odd/tasks/rediseno-terminacion.md, TASK-002): la carpeta deja de vivir en una isla del tema anterior.
test('la carpeta no renderiza el tema anterior ni su envoltorio', () => {
  const screen = read('apps/web/src/screens/study-screen.tsx');
  assert.doesNotMatch(screen, /fm3d-theme|foxmind-product/u, 'ni el tema ni el id del producto anterior');
  assert.match(screen, /<div className="fmr-estudio-isla">/u);
  assert.match(screen, /: <PaginaSesion principalId="study-main"/u, 'sin sesión usa la página común');
  assert.match(read('apps/web/src/application/shell/ApplicationShell.tsx'), /<div className="fmr"><ProveedorLectura [^>]+>\{children\}<PanelDeAccesibilidad \/>/u, 'que igual lleva las variables del rediseño');
  assert.match(screen, /id="study-main"/u);
});

const archivos = (dir, ext, salida = []) => {
  for (const nombre of readdirSync(new URL(`../${dir}`, import.meta.url))) {
    const ruta = `${dir}/${nombre}`;
    if (nombre === 'node_modules' || nombre === '.next') continue;
    if (statSync(new URL(`../${ruta}`, import.meta.url)).isDirectory()) archivos(ruta, ext, salida);
    else if (ext.test(nombre)) salida.push(ruta);
  }
  return salida;
};

test('ninguna hoja engancha la isla de Mi estudio con clases ni variables del tema anterior', () => {
  const hojas = [...archivos('apps/web/src', /\.css$/u), ...archivos('apps/shared-ui', /\.css$/u)];
  assert.ok(hojas.length > 30, 'el recorrido encuentra las hojas');
  for (const hoja of hojas) {
    const css = read(hoja).replace(/\/\*[\s\S]*?\*\//gu, '');
    for (const [, selectores, cuerpo] of css.matchAll(/([^{}@;]+)\{([^{}]*)\}/gu)) {
      if (!/fmr-estudio-isla/u.test(selectores)) continue;
      assert.doesNotMatch(selectores, /p5-|parity-|study-exact-|fm3d-theme|foxmind-product/u, `${hoja}: «${selectores.trim()}» mezcla la isla con el tema anterior`);
      assert.doesNotMatch(cuerpo, /var\(--fm-|var\(--xp-/u, `${hoja}: «${selectores.trim()}» usa variables del tema anterior`);
    }
  }
});

test('el marcado de Mi estudio no usa clases del tema anterior ni su diálogo', () => {
  const fuentes = [...archivos('apps/web/src/features/study', /\.tsx$/u), 'apps/web/src/screens/study-screen.tsx'].filter(ruta => !/\.test\./u.test(ruta));
  assert.ok(fuentes.length > 40);
  for (const ruta of fuentes) {
    const src = read(ruta);
    assert.doesNotMatch(src, /\bp5-[a-z]|\bparity-(ai|foxy)-|\bstudy-exact-/u, `${ruta} conserva clases del tema anterior`);
    assert.doesNotMatch(src, /<Dialog[\s>]|\bDialog\b[^o]*from '[^']*shared-ui\/feedback'/u, `${ruta} usa el Dialog anterior`);
  }
});

test('Organizar mi repaso: el plan abre en una ventana del rediseño con pasos, campos y botones del rediseño', async () => {
  const { view, named } = carpeta();
  try {
    await view.flush();
    named('FoxyMenu').props.onHerramienta('PLAN'); await view.flush();
    const ventana = named('Dialogo');
    assert.equal(ventana.props.titulo, 'Un plan para llegar con calma');
    assert.equal(ventana.props.ancho, true);
    assert.equal(descendants(view.tree, node => node.type?.name === 'Dialog').length, 0, 'el plan ya no usa el diálogo anterior');
  } finally { view.close(); }
  const { StudyExamPlanner } = componentWithPorts('apps/web/src/features/study/practice/study-practice.tsx', {});
  const plan = hookView(StudyExamPlanner, { detail: { folder: { name: 'Mi repaso', units: [{ topics: [{ id: 't', title: 'Luz' }] }] }, exams: [] }, busy: false, onDirtyChange() {}, onGenerate() {} });
  try {
    await plan.flush();
    const marcado = renderToStaticMarkup(plan.tree);
    assert.match(marcado, /class="[^"]*fmr-hz-etapas/u, 'los pasos son los de las herramientas del chat');
    assert.match(marcado, /<input[^>]*class="fmr-entrada"/u);
    assert.match(marcado, /class="fmr-btn fmr-btn-primario"[^>]*>Siguiente/u);
    assert.doesNotMatch(marcado, /study-exact-dialog-footer|class="primary"/u);
  } finally { plan.close(); }
});

test('terminación visual: sin .sr-only suelto y el planificador usa la rejilla de formulario del rediseño', () => {
  const biblioteca = readFileSync('apps/web/src/features/study/ui/study-library.tsx', 'utf8');
  assert.ok(!/\bsr-only\b/.test(biblioteca), 'dentro de .fmr no existe .sr-only: usar fmr-solo-lector');
  const plan = readFileSync('apps/web/src/features/study/practice/exam-planning/study-exam-setup.tsx', 'utf8');
  assert.ok(!plan.includes('study-plan-setup') && plan.includes('fmr-estudio-form'));
});
