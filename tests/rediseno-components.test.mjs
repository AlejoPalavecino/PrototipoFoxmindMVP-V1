import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Componentes compartidos del rediseño, parte 1b (TASK-002 de odd/tasks/rediseno-cimientos.md).
// Sin biblioteca de DOM, el teclado y la cola de avisos se prueban como funciones puras; el HTML, por sus roles.
const ui = () => loadTsModule('apps/shared-ui/rediseno/index.ts');
const html = element => renderToStaticMarkup(element);

test('rediseño: las flechas, Inicio y Fin mueven el índice y dan la vuelta', () => {
  const { moverIndice } = ui();
  assert.equal(moverIndice(0, 3, 'ArrowRight'), 1);
  assert.equal(moverIndice(2, 3, 'ArrowRight'), 0, 'del último vuelve al primero');
  assert.equal(moverIndice(0, 3, 'ArrowLeft'), 2, 'del primero va al último');
  assert.equal(moverIndice(1, 3, 'ArrowDown'), 2);
  assert.equal(moverIndice(1, 3, 'ArrowUp'), 0);
  assert.equal(moverIndice(1, 3, 'Home'), 0);
  assert.equal(moverIndice(1, 3, 'End'), 2);
  assert.equal(moverIndice(1, 3, 'Enter'), null, 'otra tecla no mueve');
  assert.equal(moverIndice(0, 0, 'ArrowRight'), null, 'sin elementos no hay adónde ir');
  assert.equal(moverIndice(2, 3, 'ArrowDown', { ciclico: false }), 2, 'una lista se queda en el borde');
});

test('rediseño: la primera letra busca desde el elemento siguiente, sin distinguir mayúsculas ni tildes', () => {
  const { buscarPorLetra } = ui();
  const etiquetas = ['Álgebra', 'Biología', 'arte', 'Química'];
  assert.equal(buscarPorLetra(etiquetas, 'a', 0), 2);
  assert.equal(buscarPorLetra(etiquetas, 'A', 2), 0, 'da la vuelta');
  assert.equal(buscarPorLetra(etiquetas, 'q', 0), 3);
  assert.equal(buscarPorLetra(etiquetas, 'z', 0), null);
});

test('rediseño: la cola muestra tres avisos como máximo, con el más nuevo arriba', () => {
  const { conAviso, sinAviso, MAX_AVISOS } = ui();
  let cola = [];
  for (const id of ['a', 'b', 'c', 'd']) cola = conAviso(cola, { id, titulo: id });
  assert.equal(MAX_AVISOS, 3);
  assert.deepEqual(cola.map(aviso => aviso.id), ['d', 'c', 'b']);
  assert.deepEqual(sinAviso(cola, 'c').map(aviso => aviso.id), ['d', 'b']);
  assert.equal(sinAviso(cola, 'x'), cola, 'quitar uno que no está no cambia la cola');
  const igual = conAviso(cola, { id: 'e', titulo: 'c' });
  assert.deepEqual(igual.map(aviso => aviso.id), ['e', 'd', 'b'], 'un aviso igual reemplaza al anterior en vez de apilarse');
  const conDeshacer = conAviso([{ id: 'f', titulo: 'Archivada', accion: { label: 'Deshacer', fn() {} } }], { id: 'g', titulo: 'Archivada' });
  assert.deepEqual(conDeshacer.map(aviso => aviso.id), ['g', 'f'], 'uno con acción no se descarta sin cerrarse');
  assert.deepEqual(conAviso([{ id: 'h', titulo: 'Listo', tipo: 'error' }], { id: 'i', titulo: 'Listo' }).map(aviso => aviso.id), ['i', 'h']);
});

test('rediseño: un aviso es un estado; un error, una alerta; y «Deshacer» es un botón', () => {
  const { Aviso } = ui();
  const ok = html(h(Aviso, { aviso: { id: 'a', titulo: 'Actividad archivada', accion: { label: 'Deshacer', fn() {} } }, onCerrar() {} }));
  assert.match(ok, /role="status"/);
  assert.match(ok, /<button[^>]*type="button"[^>]*>Deshacer<\/button>/);
  assert.match(ok, /aria-label="Cerrar aviso"/);
  const error = html(h(Aviso, { aviso: { id: 'b', tipo: 'error', titulo: 'No se pudo guardar', texto: 'Probá de nuevo.' }, onCerrar() {} }));
  assert.match(error, /role="alert"/);
  assert.match(error, /Probá de nuevo\./);
  assert.doesNotMatch(error, /Deshacer/);
});

test('rediseño: la casilla y la opción son controles nativos con su etiqueta', () => {
  const { Marca } = ui();
  const casilla = html(h(Marca, { name: 'avisar', defaultChecked: true }, 'Avisarme por correo'));
  assert.match(casilla, /^<label[^>]*><input[^>]*type="checkbox"[^>]*name="avisar"/);
  assert.match(casilla, /Avisarme por correo<\/span><\/label>$/);
  assert.match(casilla, /aria-hidden="true"/, 'el dibujo no se anuncia');
  const opcion = html(h(Marca, { radio: true, name: 'tipo', value: 'quiz' }, 'Cuestionario'));
  assert.match(opcion, /type="radio"[^>]*name="tipo"[^>]*value="quiz"|type="radio"[^>]*value="quiz"[^>]*name="tipo"/);
});

test('rediseño: las pestañas declaran lista, selección y panel, y sólo la activa recibe el Tab', () => {
  const { Pestanas, PanelPestana } = ui();
  const tabs = [{ id: 'plan', label: 'Plan' }, { id: 'muro', label: 'Muro' }];
  const lista = html(h(Pestanas, { id: 'aula', label: 'Secciones del aula', tabs, value: 'muro', onChange() {} }));
  assert.match(lista, /role="tablist"[^>]*aria-label="Secciones del aula"|aria-label="Secciones del aula"[^>]*role="tablist"/);
  const botones = [...lista.matchAll(/<button[^>]*>/g)].map(match => match[0]);
  assert.equal(botones.length, 2);
  assert.match(botones[0], /role="tab"/);
  assert.match(botones[0], /aria-selected="false"/);
  assert.match(botones[0], /tabindex="-1"/);
  assert.match(botones[1], /aria-selected="true"/);
  assert.match(botones[1], /tabindex="0"/);
  assert.match(botones[1], /id="aula-tab-muro"/);
  assert.match(botones[1], /aria-controls="aula-panel-muro"/);
  const panel = html(h(PanelPestana, { id: 'aula', tab: 'muro', value: 'muro' }, 'contenido'));
  assert.match(panel, /role="tabpanel"/);
  assert.match(panel, /id="aula-panel-muro"/);
  assert.match(panel, /aria-labelledby="aula-tab-muro"/);
  assert.equal(html(h(PanelPestana, { id: 'aula', tab: 'plan', value: 'muro' }, 'oculto')), '', 'el panel inactivo no se dibuja');
});

test('rediseño: vacío, carga y error dicen qué pasa y qué se puede hacer', () => {
  const { EstadoVacio, EstadoCarga, EstadoError } = ui();
  const vacio = html(h(EstadoVacio, { foxy: 'libros', titulo: 'Todavía no hay actividades' }, 'Creá la primera.'));
  assert.match(vacio, /<img[^>]*src="\/rediseno\/foxy-libros\.webp"/);
  assert.match(vacio, /alt=""/, 'la ilustración es decorativa');
  assert.match(vacio, /width="411"[^>]*height="560"|height="560"[^>]*width="411"/, 'reserva el lugar de la imagen');
  assert.match(vacio, /<h3[^>]*>Todavía no hay actividades<\/h3>/);
  const carga = html(h(EstadoCarga, { texto: 'Cargando tus aulas' }));
  assert.match(carga, /role="status"/);
  assert.match(carga, /Cargando tus aulas/);
  const error = html(h(EstadoError, { titulo: 'No pudimos cargar tus aulas', onReintentar() {} }, 'Revisá tu conexión.'));
  assert.match(error, /role="alert"/);
  assert.match(error, /<button[^>]*type="button"[^>]*>Reintentar<\/button>/);
  assert.doesNotMatch(html(h(EstadoError, { titulo: 'Sin permiso' }, 'No podés ver esta aula.')), /<button/, 'sin reintento no hay botón');
});

test('rediseño: los componentes tienen entrada propia, fuera de la entrada común', () => {
  assert.doesNotMatch(readFileSync('apps/shared-ui/index.ts', 'utf8'), /rediseno/);
});

// Terminación (TASK-005): las filas de tablas y listas se separan con espacio y fondo alterno, como `.tabla` de la
// maqueta, nunca con una raya entre una fila y la siguiente (`fila + fila { border-top }`).
test('ninguna tabla ni lista del rediseño separa sus filas con rayas', () => {
  const sheets = new Map();
  const visit = path => {
    if (sheets.has(path)) return;
    const css = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//gu, '');
    sheets.set(path, css);
    for (const [, target] of css.matchAll(/@import\s+"([^"]+\.css)"/gu)) visit(new URL(target, `file:///${path}`).pathname.slice(1));
  };
  visit('apps/web/src/application/shell/styles/product.css');
  const rayas = [];
  for (const [path, css] of sheets) {
    for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
      // El conector punteado de los pasos (`li + li::before`) es de la maqueta y no separa filas.
      const entreFilas = selectors.split(',').some(selector => /\.fmr\b/u.test(selector) && !/::(?:before|after)/u.test(selector)
        && /(?:\btr|\bli|\barticle|-fila|-item)\b[^,{]*\+/u.test(selector));
      if (entreFilas && /border-(?:top|bottom)\s*:\s*(?!0|none)/u.test(body)) rayas.push(`${path}: ${selectors.trim()}`);
    }
  }
  assert.deepEqual(rayas, []);
});

// Terminación (TASK-002): un diálogo con un formulario a medio editar no se cierra por un clic afuera, como el
// diálogo anterior de Mi estudio; sí con Escape, con «Cerrar» y con sus botones.
test('Dialogo con cerrarAfuera={false} ignora el clic en el fondo', async () => {
  const { hookView } = await import('./agenda-ui-helpers.test.mjs');
  const { Dialogo } = ui();
  for (const [cerrarAfuera, esperado] of [[undefined, 1], [false, 0]]) {
    let cerradas = 0;
    // Dialogo delega en la capa común: se dibuja ésa, con las props que le pasa.
    const capa = Dialogo({ titulo: 'Contexto', onClose: () => { cerradas += 1; }, children: 'x', ...(cerrarAfuera === undefined ? {} : { cerrarAfuera }) });
    const view = hookView(props => { const tree = capa.type(props); return tree; }, capa.props);
    try {
      try { await view.flush(); } catch { /* sin DOM, abrir el diálogo nativo falla: alcanza con el árbol */ }
      const buscar = node => node && typeof node === 'object' ? (node.type === 'dialog' ? node : [].concat(node.props?.children ?? []).map(buscar).find(Boolean)) : null;
      const dialogo = buscar(view.tree);
      const fondo = {};
      dialogo.props.onMouseDown({ target: fondo, currentTarget: fondo });
      assert.equal(cerradas, esperado);
    } finally { view.close?.(); }
  }
  for (const archivo of [// El editor de creaciones no entra: su cierre ya pregunta «¿Descartás tus cambios?».
    'apps/web/src/features/study/workspace/study-context-dialog.tsx',
    'apps/web/src/features/study/ui/study-material-editor.tsx', 'apps/web/src/features/study/practice/exam-planning/study-exam-session-editor.tsx']) {
    assert.match(readFileSync(archivo, 'utf8'), /<Dialogo[^>]*cerrarAfuera=\{false\}/u, archivo);
  }
});

test('rediseño: «Foxy trabajando» es el único cargador y sólo avanza con etapas reales', () => {
  const { FoxyTrabajando } = ui();
  const sinEtapas = html(h(FoxyTrabajando, { titulo: 'Cargando carpeta…', detalle: 'Un momento.' }));
  assert.match(sinEtapas, /class="fmr-foxy-trabajando" role="status" aria-live="polite"/);
  assert.match(sinEtapas, /class="fmr-puntos" aria-hidden="true"/, 'sin etapas espera con puntos, sin porcentaje');
  assert.doesNotMatch(sinEtapas, /fmr-sendero|\d+ ?%/);
  const conEtapas = html(h(FoxyTrabajando, { titulo: 'Foxy arma tu repaso', etapas: ['Leyendo', 'Ordenando', 'Revisando'], etapa: 1, nota: 'Cerrar no cancela.' }));
  assert.match(conEtapas, /<span>Ordenando<\/span>/, 'muestra la etapa que informa el servidor');
  assert.match(conEtapas, /aria-label="Etapa 2 de 3"/);
  assert.match(conEtapas, /<li class="fmr-hecha">.*<li class="fmr-ahora" aria-current="step">.*<li>/);
  assert.match(conEtapas, /fmr-foxy-trabajando-pie">Cerrar no cancela\./);
  const compacta = html(h(FoxyTrabajando, { titulo: 'Foxy está pensando', compacta: true, nota: 'Pie' }));
  assert.match(compacta, /fmr-foxy-trabajando fmr-foxy-trabajando-compacta/);
  assert.doesNotMatch(compacta, /Pie/, 'la versión compacta no lleva pie');
  assert.match(html(h(FoxyTrabajando, { titulo: 'T', etapas: ['Uno'], etapa: 9 })), /aria-label="Etapa 1 de 1"/, 'una etapa fuera de rango no inventa avance');
});

test('rediseño: la vieja espera lavanda se retiró y nadie la importa', () => {
  assert.equal(existsSync('apps/shared-ui/AsyncFeedback.tsx'), false);
  assert.equal(existsSync('apps/shared-ui/interaction-feedback.module.css'), false);
});

test('rediseño: una confirmación sin armazón queda en la página y con armazón sale como aviso', () => {
  const { ConfirmacionComoAviso, ProveedorAvisos } = ui();
  const suelta = html(h(ConfirmacionComoAviso, { texto: 'Cambios guardados.', onMostrado() {} }, h('p', null, 'Cambios guardados.')));
  assert.match(suelta, /<p>Cambios guardados\.<\/p>/, 'sin proveedor dibuja la confirmación en la página');
  const enArmazon = html(h(ProveedorAvisos, null, h(ConfirmacionComoAviso, { texto: 'Cambios guardados.', onMostrado() {} }, h('p', null, 'en la página'))));
  assert.doesNotMatch(enArmazon, /en la página/, 'dentro del armazón no empuja el contenido');
  const fuente = readFileSync('apps/shared-ui/rediseno/Avisos.tsx', 'utf8');
  assert.match(fuente, /return \[avisar \? '' : texto, confirmar\] as const;/, 'useConfirmacion vacía el texto de la página cuando hay avisos');
});
