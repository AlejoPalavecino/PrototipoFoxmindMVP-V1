import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { appStylesheets } from './helpers/global-style-fixture.mjs';

// Chat común del rediseño, parte 8a (TASK-001 de odd/tasks/rediseno-chat.md): cáscara, barra, bienvenida, hilo, espera y redactor.
const ui = () => loadTsModule('apps/shared-ui/rediseno/index.ts');
const html = element => renderToStaticMarkup(element);
const nada = () => {};
const grupos = [
  { titulo: 'Para preparar clases', items: [{ id: 'apunte', nombre: 'Apunte', ayuda: 'Un texto para leer', icono: 'file-text' }, { id: 'esquema', nombre: 'Esquema', ayuda: 'Un dibujo que ordena' }] },
  { titulo: 'Para evaluar', items: [{ id: 'quiz', nombre: 'Preguntas', ayuda: 'Para practicar' }] },
];
const saldo = (consumido, extra = {}) => ({
  subjectId: 'u1', limitMicrousd: 3_000_000, consumedMicrousd: consumido, reservedMicrousd: 0,
  remainingMicrousd: Math.max(0, 3_000_000 - consumido), periodStart: '2026-12-01T03:00:00.000Z', renewsAt: '2027-01-01T03:00:00.000Z', tools: [], ...extra,
});

test('chat: la barra tiene Herramientas, Historial y Nueva conversación, y nada más fijo (FX-7)', () => {
  const { BarraChat } = ui();
  const barra = html(h(BarraChat, { grupos, onHerramienta: nada, onHistorial: nada, onNueva: nada }));
  const botones = [...barra.matchAll(/<button[^>]*>/g)].map(match => match[0]);
  assert.equal(botones.length, 3);
  assert.match(botones[0], /aria-haspopup="menu"/);
  assert.doesNotMatch(botones[0], /aria-label=/, 'el menú se nombra por su texto visible');
  assert.match(barra, /<span>Herramientas<\/span>/);
  assert.match(botones[1], /aria-label="Historial"/);
  assert.match(botones[2], /aria-label="Nueva conversación"/);
  assert.doesNotMatch(barra, /Creaciones|Biblioteca|Fuentes/, 'creaciones va al Historial y fuentes, al redactor');
  const sinHerramientas = html(h(BarraChat, { grupos: [], onHerramienta: nada, onHistorial: nada, onNueva: nada }));
  assert.doesNotMatch(sinHerramientas, /Herramientas/, 'sin herramientas no hay menú vacío');
});

test('chat: el menú de herramientas agrupa en el mismo orden que la bienvenida', () => {
  const { itemsHerramientas, gruposMenu } = ui();
  const elegidas = [];
  const items = itemsHerramientas(grupos, id => elegidas.push(id));
  assert.deepEqual(items.map(item => [item.grupo, item.label]), [['Para preparar clases', 'Apunte'], ['Para preparar clases', 'Esquema'], ['Para evaluar', 'Preguntas']]);
  items[2].onSelect();
  assert.deepEqual(elegidas, ['quiz']);
  assert.deepEqual(gruposMenu(items).map(tramo => [tramo.grupo, tramo.items.length]), [['Para preparar clases', 2], ['Para evaluar', 1]]);
  assert.deepEqual(gruposMenu([{ id: 'a', label: 'A', onSelect: nada }]).map(tramo => tramo.grupo), [undefined], 'sin grupo, un tramo sin título');
});

test('chat: la cáscara tiene título, contexto, barra, hilo y redactor', () => {
  const { ChatCascara, ContextoChat } = ui();
  const vista = html(h(ChatCascara, {
    titulo: 'Foxy AI', contexto: h(ContextoChat, { texto: 'Matemática · 3.° A', ayuda: 'Cambiá el aula', onClick: nada }),
    barra: h('button', { type: 'button' }, 'B'), redactor: h('form', null, 'R'),
  }, h('p', null, 'hilo')));
  assert.match(vista, /<h1 class="fmr-chat-tit">Foxy AI<\/h1>/);
  assert.match(vista, /aria-label="Contexto: Matemática · 3.° A. Cambiá el aula"/);
  assert.match(vista, /<span class="fmr-chat-ctx-r" aria-hidden="true">Contexto<\/span>/);
  assert.match(vista, /class="fmr-chat-hilo"><p>hilo<\/p>/);
  assert.ok(vista.indexOf('fmr-chat-cab') < vista.indexOf('fmr-chat-hilo') && vista.indexOf('fmr-chat-hilo') < vista.indexOf('<form'), 'cabecera, hilo y redactor, en ese orden');
});

test('chat: la bienvenida muestra las herramientas por grupo y las preguntas para empezar', () => {
  const { BienvenidaChat } = ui();
  const vista = html(h(BienvenidaChat, { titulo: 'Hola', sub: '¿Qué preparamos?', grupos, onHerramienta: nada, sugerencias: ['¿Cómo explico fracciones?'], onSugerencia: nada }));
  assert.match(vista, /<section[^>]*aria-label="Para preparar clases"/);
  assert.equal((vista.match(/class="fmr-chat-h"/g) ?? []).length, 3);
  assert.match(vista, /<strong>Apunte<\/strong><small>Un texto para leer<\/small>/);
  assert.match(vista, /O preguntale directo:/);
  assert.match(vista, /¿Cómo explico fracciones\?<\/button>/);
  const sinSugerencias = html(h(BienvenidaChat, { titulo: 'Hola', sub: 's', grupos, onHerramienta: nada }));
  assert.doesNotMatch(sinSugerencias, /O preguntale directo/);
});

test('chat: el mensaje de una herramienta ocupa una línea y el de Foxy lleva su marca', () => {
  const { MensajePropio, MensajeFoxy } = ui();
  assert.match(html(h(MensajePropio, { texto: 'Hola' })), /<div class="fmr-chat-burbuja">Hola<\/div>/);
  const herramienta = html(h(MensajePropio, { texto: 'Ecuaciones, 10 preguntas', herramienta: { nombre: 'Preguntas' } }));
  assert.match(herramienta, /fmr-chat-una/);
  assert.match(herramienta, /<span class="fmr-chat-b-h">Preguntas<\/span><span class="fmr-chat-corta">Ecuaciones, 10 preguntas<\/span>/);
  const foxy = html(h(MensajeFoxy, null, h('p', null, 'Respuesta')));
  assert.match(foxy, /<img class="fmr-chat-marca"[^>]*alt=""/);
  assert.match(foxy, /<span class="fmr-solo-lector">Foxy:<\/span><p>Respuesta<\/p>/);
});

test('chat: la espera lista sólo las etapas dadas, sin porcentajes, y ofrece Detener (FX-5)', () => {
  const { EsperaChat, tiempoEspera } = ui();
  const vista = html(h(EsperaChat, { titulo: 'Preparando la propuesta', etapas: ['Pedido recibido', 'En cola', 'Preparando la propuesta'], actual: 1, onDetener: nada }));
  assert.match(vista, /role="status"/);
  const items = [...vista.matchAll(/<li[ >][^>]*>/g)].map(match => match[0]);
  assert.deepEqual(items.map(item => item.match(/data-estado="(\w+)"/)[1]), ['hecha', 'ahora'], 'la que falta aparece recién cuando llega');
  assert.match(items[1], /aria-current="step"/);
  assert.doesNotMatch(vista, /%/, 'el proveedor no informa avance: no hay porcentaje');
  assert.match(vista, />Detener<\/button>/);
  assert.doesNotMatch(html(h(EsperaChat, { titulo: 'Un momento' })), /<ol|Detener/, 'sin etapas ni Detener, sólo el título');
  assert.equal(tiempoEspera(0, 4_900), '', 'una respuesta rápida no muestra contador');
  assert.equal(tiempoEspera(0, 12_000), 'Van 12 s');
  assert.equal(tiempoEspera(0, 125_000), 'Van 2 min 05 s');
});

test('chat: Enter envía, Shift+Enter y la composición agregan una línea', () => {
  const { enviaConTecla } = ui();
  assert.equal(enviaConTecla({ key: 'Enter', shiftKey: false }), true);
  assert.equal(enviaConTecla({ key: 'Enter', shiftKey: true }), false);
  assert.equal(enviaConTecla({ key: 'Enter', shiftKey: false, isComposing: true }), false);
  assert.equal(enviaConTecla({ key: 'a', shiftKey: false }), false);
});

test('chat: sin saldo avisa antes de enviar; con saldo o sin dato, envía y decide el servidor', () => {
  const { decidirEnvio } = ui();
  assert.equal(decidirEnvio('   ', saldo(0)), 'vacio');
  assert.equal(decidirEnvio('Hola', saldo(1_000_000)), 'enviar');
  assert.equal(decidirEnvio('Hola', saldo(2_990_000)), 'enviar', 'al 99 % todavía envía');
  assert.equal(decidirEnvio('Hola', saldo(3_000_000)), 'sin-saldo');
  assert.equal(decidirEnvio('Hola', null), 'enviar', 'sin saldo conocido, el rechazo del servidor queda como respaldo');
});

test('chat: el redactor muestra fuentes, saldo usado, envío y la nota', () => {
  const { RedactorChat } = ui();
  const vista = html(h(RedactorChat, {
    valor: 'Hola', onCambio: nada, onEnviar: nada, onVerSaldo: nada,
    saldo: { snapshot: saldo(2_550_000), connected: true }, fuentes: { cantidad: 2, onAbrir: nada },
  }));
  assert.match(vista, /<textarea[^>]*aria-label="Mensaje para Foxy"[^>]*>Hola<\/textarea>/);
  assert.match(vista, /aria-label="Fuentes: 2 elegidas"/);
  assert.match(vista, /class="fmr-chat-saldo fmr-saldo-alta"[^>]*aria-label="Saldo de IA: 85 % usado"/);
  assert.match(vista, /<button type="submit" class="fmr-chat-enviar" aria-label="Enviar mensaje"/);
  assert.match(vista, /Foxy puede equivocarse\. Revisá lo que te propone antes de usarlo\./);
  const vacio = html(h(RedactorChat, { valor: '', onCambio: nada, onEnviar: nada, onVerSaldo: nada }));
  assert.match(vacio, /class="fmr-chat-enviar"[^>]*disabled=""/, 'vacío no se envía');
  assert.doesNotMatch(vacio, /fmr-chat-saldo|Fuentes/, 'sin saldo ni fuentes, no se dibujan');
  const tope = html(h(RedactorChat, { valor: 'x', onCambio: nada, onEnviar: nada, onVerSaldo: nada, saldo: { snapshot: saldo(3_000_000), connected: true } }));
  assert.match(tope, /fmr-saldo-tope[^>]*aria-label="Saldo de IA: 100 % usado"/);
});

test('chat: la hoja del chat está en la cascada, cuelga de .fmr y respeta el foco', () => {
  const sheet = appStylesheets().map(file => file.replaceAll('\\', '/')).find(file => file.endsWith('/shared-ui/rediseno/chat.css'));
  assert.ok(sheet, 'chat.css se importa desde product.css');
  const css = readFileSync(sheet, 'utf8');
  const reglas = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '').replace(/@media[^{]+\{/g, '');
  for (const selector of reglas.matchAll(/(^|\})([^{}]*)\{/g)) {
    for (const parte of selector[2].split(',')) assert.match(parte.trim(), /^\.fmr \.fmr-/, `${parte.trim()} cuelga de .fmr`);
  }
  assert.doesNotMatch(css, /outline:\s*none/);
  assert.doesNotMatch(css.replace(/var\(--fmr-[a-z0-9-]+\)/g, ''), /var\(--/, 'sólo variables del rediseño');
  assert.match(css, /\.fmr \.fmr-chat-burbuja \{[^}]*white-space: pre-wrap/, 'el texto propio conserva sus líneas');
});
