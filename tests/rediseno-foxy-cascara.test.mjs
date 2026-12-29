// Foxy docente adopta el armazón y la cáscara del chat común (corte 9, parte 9a, TASK-002).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

const hoja = 'apps/web/src/features/foxy/styles/rediseno/foxy.css';
const conversacion = { id: 'chat', title: 'Fotosíntesis', context: { kind: 'GENERAL' }, revision: '0' };
const base = { capabilities: { textGeneration: { enabled: true } }, conversations: [conversacion], nextConversationCursor: null, current: conversacion,
  turns: [], activeTurn: null, nextAfterSequence: null, pending: null, error: null, busy: false };
const espacio = (state, props = {}) => {
  const { FoxyWorkspace } = componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx', {});
  return hookView(FoxyWorkspace, { controller: { send: async () => 'accepted', select: async () => true }, state, classrooms: [], ...props });
};

test('Foxy se dibuja dentro del armazón del rediseño, sin el tema anterior ni el menú anterior', () => {
  const pantalla = fs.readFileSync('apps/web/src/screens/foxy-screen.tsx', 'utf8');
  assert.match(pantalla, /<ArmazonRediseno[\s\S]*actual="\/foxy-ai"[\s\S]*principalId="foxy-main"/);
  // Terminación, TASK-001: la isla del tema anterior ya no existe; el fondo y la letra son los del rediseño.
  assert.match(pantalla, /<div className="fmr-foxy-isla">/);
  assert.doesNotMatch(pantalla, /fm3d-theme|foxmind-product|shared-ui\/feedback/);
  assert.match(pantalla, /<main id="foxy-main" className="fmr-foxy-principal" tabIndex=\{-1\}>/);
  assert.doesNotMatch(pantalla, /AccountNavbar/);
  // El chat lee el saldo que ya escucha el menú: no abre otra conexión.
  assert.match(fs.readFileSync('apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx', 'utf8'), /useSaldoCompartido\(\)/);
  assert.match(fs.readFileSync('apps/web/src/application/navigation/armazon-rediseno.tsx', 'utf8'), /<ContextoSaldo\.Provider value=\{compartido\}>/);
  for (const viejo of ['foxy-composer.tsx', 'foxy-welcome.tsx']) assert.equal(fs.existsSync(`apps/web/src/features/foxy/conversations/${viejo}`), false, viejo);
});

test('la cáscara lleva título, contexto, barra con Herramientas, Historial y Nueva, y el redactor con saldo y fuentes', async () => {
  const vistos = [], abiertas = [];
  const estado = { snapshot: { used: 3, limit: 10 }, connected: true };
  const view = espacio(base, { saldo: { estado, ver: () => vistos.push('saldo') }, onOpenLibrary: () => abiertas.push('fuentes') });
  try {
    await view.flush();
    const cascara = descendants(view.tree, n => n.type?.name === 'ChatCascara')[0];
    assert.equal(cascara.props.titulo, 'Fotosíntesis');
    assert.equal(descendants(cascara.props.contexto, n => n.type?.name === 'ContextoChat').length, 1);
    const redactor = descendants(cascara.props.redactor, n => n.type?.name === 'RedactorChat')[0];
    assert.equal(redactor.props.saldo, estado);
    redactor.props.onVerSaldo();
    assert.deepEqual(vistos, ['saldo']);
    assert.equal(typeof redactor.props.fuentes.onAbrir, 'function');
    assert.equal(redactor.props.fuentes.cantidad, 0);
    const menu = descendants(view.tree, n => n.type?.name === 'FoxyMenu')[0];
    assert.deepEqual(menu.props.grupos.map(g => [g.label, g.items.length]), [['Preparar la clase', 4], ['Practicar y evaluar', 4]]);
  } finally { view.close(); }
});

test('con mensajes, el hilo sigue al final; sin mensajes, no', async () => {
  const turno = { id: 't', sequence: 1, state: 'READY', purpose: 'CHAT', message: 'Hola', createdAt: '2026-12-10T10:00:00Z', answer: { title: 'R', markdown: 'Listo', warnings: [], missingInformation: [] } };
  const view = espacio({ ...base, turns: [turno] });
  try {
    await view.flush();
    const { desplazamiento } = descendants(view.tree, n => n.type?.name === 'ChatCascara')[0].props;
    assert.equal(typeof desplazamiento.onScroll, 'function');
    assert.ok('current' in desplazamiento.ref);
  } finally { view.close(); }
});

test('la bienvenida pregunta qué preparamos y el Historial reúne conversaciones y creaciones en un panel', async () => {
  const view = espacio({ ...base, current: null });
  try {
    await view.flush();
    const bienvenida = descendants(view.tree, n => n.type?.name === 'FoxyBienvenida')[0];
    assert.equal(bienvenida.props.titulo, '¿Qué preparamos hoy?');
    assert.match(renderToStaticMarkup(bienvenida), /foxy-pizarron|pizarron/);
    assert.match(bienvenida.props.sub, /^Trabajo con el contexto general\. Elegí/);
    // La bienvenida se lee desde arriba: el hilo no la desplaza hasta el final.
    assert.equal(descendants(view.tree, n => n.type?.name === 'ChatCascara')[0].props.desplazamiento, undefined);
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyHistorial').length, 0);
    descendants(view.tree, n => n.type?.name === 'BarraChat')[0].props.onHistorial(); await view.flush();
    const historial = descendants(view.tree, n => n.type?.name === 'FoxyHistorial')[0];
    assert.equal(historial.type(historial.props).type.name, 'PanelHistorial');
    historial.props.onClose(); await view.flush();
    assert.equal(descendants(view.tree, n => n.type?.name === 'FoxyHistorial').length, 0);
  } finally { view.close(); }
});

test('el hilo usa los mensajes del chat común: el pedido propio, la espera con etapas reales y «Retomar mensaje»', () => {
  const { renderFoxyTranscript } = componentWithPorts('apps/web/src/features/foxy/conversations/foxy-transcript.tsx', {});
  const escritos = [];
  const turno = (id, state, purpose = 'CHAT') => ({ id, sequence: 1, state, purpose, message: `Pedido ${id}`, createdAt: '2026-12-10T10:00:00Z', answer: null });
  const arbol = renderFoxyTranscript({ state: { ...base, turns: [turno('a', 'FAILED')], activeTurn: null }, controller: {}, enabled: true, setText: t => escritos.push(t) });
  const propio = descendants(arbol, n => n.type?.name === 'MensajePropio' || n.type?.name === 'Pedido')[0];
  assert.equal(propio.props.texto, 'Pedido a');
  descendants(arbol, n => n.type?.name === 'Boton' && n.props.children === 'Retomar mensaje')[0].props.onClick();
  assert.deepEqual(escritos, ['Pedido a']);
  const espera = renderToStaticMarkup(renderFoxyTranscript({ state: { ...base, turns: [turno('b', 'QUEUED', 'LESSON_PLAN')], activeTurn: { id: 'b', state: 'QUEUED' } },
    controller: {}, enabled: true }));
  for (const etapa of ['Pedido recibido', 'En cola']) assert.match(espera, new RegExp(etapa));
  assert.doesNotMatch(espera, /Preparando la propuesta/, 'la etapa siguiente aparece cuando el servidor la informa');
  assert.doesNotMatch(espera, /%|role="progressbar"/);
});

test('la hoja de Foxy respeta la capa del rediseño', () => {
  const css = fs.readFileSync(hoja, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectores = [...css.matchAll(/(^|\})\s*([^{}@]+)\{/g)].map(m => m[2].trim()).filter(Boolean);
  assert.ok(selectores.length > 10);
  for (const selector of selectores) for (const parte of selector.split(/,(?![^(]*\))/)) assert.match(parte.trim(), /^\.fmr \.fmr-foxy/, parte);
  assert.deepEqual([...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]).filter(v => !v.startsWith('--fmr-')))], []);
  assert.doesNotMatch(css, /outline:\s*none/);
  assert.match(fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8'), /@import "\.\.\/\.\.\/\.\.\/features\/foxy\/styles\/rediseno\/foxy\.css";/);
});

// Terminación, TASK-001: lo que Foxy dibuja dentro de la creación abierta ya no usa clases del tema anterior.
const claseVieja = /\b(p5-(primary|action|close|dialog|notice)|parity-(foxy|ai)-|brujula-dialog-body|foxy-multiShare|fm3d)/;
const sinTemaAnterior = rutas => { for (const ruta of rutas) assert.doesNotMatch(fs.readFileSync(ruta, 'utf8'), claseVieja, ruta); };
const flujo = 'apps/web/src/application/workflows/foxy-workspace';

test('la creación abierta, el traspaso a actividades y el compartir en varias aulas usan el diseño nuevo', () => {
  sinTemaAnterior([
    `${flujo}/FoxyResourceWorkspace.tsx`, ...['LlevarAula', 'LlevarAulas', 'LlevarConsigna', 'LlevarAlumno', 'LlevarFinal'].map(pieza => `${flujo}/llevar/${pieza}.tsx`), `${flujo}/FoxyQuizReview.tsx`, `${flujo}/foxy-quiz-preview.tsx`,
    `${flujo}/foxy-resource-multi-share.tsx`, 'apps/web/src/features/foxy/workspace/foxy-creation-panel.tsx',
    'apps/web/src/features/foxy/publication/foxy-multi-share-panel.tsx', 'apps/web/src/features/foxy/publication/foxy-publication-management-panel.tsx',
  ]);
});

test('las imágenes y esquemas, el contexto, los diálogos y la espera usan el diseño nuevo, sin FoxyDialog', () => {
  const rutas = [
    `${flujo}/FoxyWorkspaceSession.tsx`, 'apps/web/src/features/foxy/visuals/foxy-visual-reader-dialog.tsx', 'apps/web/src/features/foxy/visuals/foxy-visual-reader.tsx',
    'apps/web/src/features/foxy/visuals/foxy-visual-workspace.tsx', 'apps/web/src/features/foxy/visuals/foxy-visual-publication-panel.tsx',
    'apps/web/src/features/foxy/context/foxy-context-picker.tsx', 'apps/web/src/features/foxy/context/foxy-source-report.tsx',
    'apps/web/src/features/foxy/conversations/foxy-rename-dialog.tsx',
    'apps/web/src/features/foxy/conversations/foxy-resultado.tsx', 'apps/web/src/features/foxy/conversations/foxy-transcript.tsx',
    'apps/web/src/features/foxy/workspace/foxy-workspace.tsx',
  ];
  sinTemaAnterior(rutas);
  for (const ruta of rutas) assert.doesNotMatch(fs.readFileSync(ruta, 'utf8'), /\bFoxyDialog\b/, ruta);
});
