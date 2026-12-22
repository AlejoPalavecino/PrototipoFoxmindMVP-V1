import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Chat común del rediseño, parte 8b (TASK-002 de odd/tasks/rediseno-chat.md): ventana de una herramienta.
const ui = () => loadTsModule('apps/shared-ui/rediseno/index.ts');
const html = element => renderToStaticMarkup(element);
const nada = () => {};
const etapas = [
  { titulo: 'Qué', campos: [
    { tipo: 'temas', k: 'temas', rotulo: 'Temas' },
    { tipo: 'op', k: 'nivel', rotulo: 'Nivel', opciones: [{ valor: 'base', label: 'Base' }, { valor: 'desafio', label: 'Desafío', desc: 'Para quien ya sabe' }] },
  ] },
  { titulo: 'Cómo', campos: [
    { tipo: 'num', k: 'cantidad', rotulo: 'Cantidad de preguntas', min: 3, max: 20, ayuda: 'Entre 3 y 20' },
    { tipo: 'multi', k: 'tipos', rotulo: 'Tipos', opciones: [{ valor: 'opcion', label: 'Opción múltiple' }, { valor: 'desarrollo', label: 'Desarrollo' }] },
    { tipo: 'fecha', k: 'para', rotulo: 'Para cuándo', opcional: true },
    { tipo: 'texto', k: 'nota', rotulo: 'Indicaciones', ejemplo: 'Ej.: sin fracciones', si: valores => valores.nivel === 'desafio' },
  ] },
];
const temas = [{ valor: 'u1-t1', label: 'Ecuaciones' }, { valor: 'u1-t2', label: 'Inecuaciones' }];

test('herramienta: sin temas no avanza; con plan se eligen, sin plan se escriben', () => {
  const { faltaEnEtapa } = ui();
  assert.deepEqual(faltaEnEtapa(etapas[0], { temas: [], nivel: 'base' }, true), { k: 'temas', mensaje: 'Elegí al menos un tema' });
  assert.deepEqual(faltaEnEtapa(etapas[0], { temas: '  ', nivel: 'base' }, false), { k: 'temas', mensaje: 'Contale a Foxy sobre qué tema' });
  assert.equal(faltaEnEtapa(etapas[0], { temas: ['u1-t1'], nivel: 'base' }, true), null);
  assert.equal(faltaEnEtapa(etapas[0], { temas: 'fracciones', nivel: 'base' }, false), null);
  assert.deepEqual(faltaEnEtapa(etapas[0], { temas: ['u1-t1'], nivel: '' }, true), { k: 'nivel', mensaje: 'Elegí una opción en «Nivel»' });
});

test('herramienta: los campos condicionales y opcionales no frenan; la regla propia se consulta al final', () => {
  const { faltaEnEtapa, camposVisibles } = ui();
  const base = { cantidad: 10, tipos: ['opcion'], para: '', nota: '' };
  assert.deepEqual(camposVisibles(etapas[1], { ...base, nivel: 'base' }).map(campo => campo.k), ['cantidad', 'tipos', 'para'], 'sin desafío no hay indicaciones');
  assert.equal(faltaEnEtapa(etapas[1], { ...base, nivel: 'base' }, true), null, 'la fecha opcional vacía no frena');
  assert.deepEqual(faltaEnEtapa(etapas[1], { ...base, nivel: 'desafio' }, true), { k: 'nota', mensaje: 'Completá «Indicaciones»' });
  const valida = (valores, etapa) => (etapa === 1 && valores.cantidad > 15 ? 'Con desarrollo, hasta 15' : null);
  assert.deepEqual(faltaEnEtapa(etapas[1], { ...base, nivel: 'base', cantidad: 18 }, true, valida, 1), { k: null, mensaje: 'Con desarrollo, hasta 15' });
});

test('herramienta: siempre queda una opción marcada y el número no sale de su rango', () => {
  const { alternarOpcion, ajustarNumero } = ui();
  assert.deepEqual(alternarOpcion(['opcion'], 'desarrollo'), ['opcion', 'desarrollo']);
  assert.deepEqual(alternarOpcion(['opcion', 'desarrollo'], 'opcion'), ['desarrollo']);
  assert.equal(alternarOpcion(['opcion'], 'opcion'), null);
  assert.equal(ajustarNumero(3, -1, 3, 20), 3);
  assert.equal(ajustarNumero(19, 1, 3, 20), 20);
  assert.equal(ajustarNumero(20, 1, 3, 20), 20);
});

test('herramienta: la ventana es un diálogo ancho con etapas, campos nativos y el contexto al pie', () => {
  const { VentanaHerramienta } = ui();
  const vista = html(h(VentanaHerramienta, {
    nombre: 'Preguntas', sub: 'Para practicar', etapas, inicial: { temas: ['u1-t1'], nivel: 'base', cantidad: 10, tipos: ['opcion'] },
    contexto: 'Matemática · 3.° A', ok: 'Crear preguntas', temas, onEnviar: nada, onClose: nada,
  }));
  assert.match(vista, /<dialog class="fmr-dialogo fmr-dialogo-ancho"/);
  assert.match(vista, /<ol class="fmr-hz-etapas" aria-label="Etapas">/);
  assert.match(vista, /<li data-estado="ahora" aria-current="step"><b aria-hidden="true">1<\/b><span>Qué<\/span><\/li>/);
  assert.match(vista, /<li data-estado="falta"><b aria-hidden="true">2<\/b><span>Cómo<\/span><\/li>/);
  assert.match(vista, /<legend>Temas<\/legend>/);
  assert.match(vista, /<span class="fmr-hz-ficha">Ecuaciones<\/span>/, 'el tema elegido se ve como ficha');
  assert.doesNotMatch(vista, /Inecuaciones/, 'los demás temas aparecen al tocar Cambiar');
  assert.match(vista, /aria-expanded="false"[^>]*>.*?Cambiar<\/button>/);
  assert.equal((vista.match(/type="radio"/g) ?? []).length, 2, 'el nivel es una opción nativa');
  assert.match(vista, /class="fmr-hz-ctx"><svg[^>]*>.*?<\/svg><span>Matemática · 3.° A<\/span>/);
  assert.match(vista, />Cancelar<\/button>/, 'en la primera etapa, Cancelar');
  assert.match(vista, />Siguiente<svg/, 'antes de la última, Siguiente');
  assert.doesNotMatch(vista, /Crear preguntas/);
});

test('herramienta: de una sola etapa, sin plan y con número: sin lista de etapas, tema escrito y la acción final', () => {
  const { VentanaHerramienta } = ui();
  const vista = html(h(VentanaHerramienta, {
    nombre: 'Preguntas', etapas: [{ titulo: 'Pedido', campos: [{ tipo: 'temas', k: 'temas', rotulo: 'Tema' }, ...etapas[1].campos] }],
    inicial: { temas: '', cantidad: 3, tipos: ['opcion'] }, contexto: 'Mi carpeta', ok: 'Crear preguntas', onEnviar: nada, onClose: nada,
  }));
  assert.doesNotMatch(vista, /fmr-hz-etapas/);
  assert.match(vista, /<label for="[^"]+">Tema<\/label><input[^>]*placeholder="Ej.: ecuaciones con paréntesis"/);
  assert.match(vista, /aria-label="Una menos"[^>]*disabled=""|disabled=""[^>]*aria-label="Una menos"/, 'en el mínimo no resta');
  assert.match(vista, /<output aria-live="polite">3<\/output>/);
  assert.match(vista, /<label for="[^"]+">Para cuándo \(opcional\)<\/label><input[^>]*type="date"/);
  assert.match(vista, />Crear preguntas<svg/);
});

test('herramienta: la hoja define la ventana dentro de .fmr', () => {
  const css = readFileSync('apps/shared-ui/rediseno/chat.css', 'utf8');
  for (const regla of ['.fmr .fmr-hz-etapas {', '.fmr .fmr-hz-campos {', '.fmr .fmr-hz-ancho {', '.fmr .fmr-hz-ctx {']) assert.ok(css.includes(regla), regla);
  assert.ok(readFileSync('apps/shared-ui/rediseno/componentes.css', 'utf8').includes('.fmr .fmr-dialogo-ancho {'));
});

test('herramienta: con el saldo agotado avisa cuándo se renueva, conserva lo elegido y no envía', async () => {
  const { componentWithPorts } = await import('./foxmind-3d-flows-loader.test.mjs');
  const { hookView, descendants } = await import('./agenda-ui-helpers.test.mjs');
  const { VentanaHerramienta } = componentWithPorts('apps/shared-ui/rediseno/chat-herramienta.tsx', {});
  const enviados = [], vistas = [];
  const saldo = consumido => ({ ver: () => vistas.push('saldo'), estado: { connected: true, snapshot: { consumedMicrousd: consumido, reservedMicrousd: 0, limitMicrousd: 100, remainingMicrousd: 100 - consumido, tools: [], renewsAt: '2027-01-01T03:00:00.000Z' } } });
  const abrir = props => hookView(VentanaHerramienta, { nombre: 'Preguntas', etapas: [etapas[0]], inicial: { temas: ['u1-t1'], nivel: 'base' }, contexto: 'Matemática', ok: 'Crear', temas,
    onEnviar: valores => enviados.push(valores), onClose: nada, ...props });
  const botones = vista => descendants(vista.tree.props.pie, nodo => nodo.type?.name === 'Boton');
  const agotada = abrir({ saldo: saldo(100) }), conSaldo = abrir({ saldo: saldo(40) });
  try {
    await agotada.flush(); await conSaldo.flush();
    botones(agotada).at(-1).props.onClick(); await agotada.flush();
    assert.deepEqual(enviados, []);
    const [nota] = descendants(agotada.tree, nodo => nodo.type?.name === 'Nota');
    assert.equal(nota.props.titulo, 'Usaste todo tu saldo de IA de este mes');
    assert.match(html(nota), /Foxy vuelve a responder el .*Lo que elegiste queda en su lugar/);
    descendants(nota, nodo => nodo.type?.name === 'Boton')[0].props.onClick();
    assert.deepEqual(vistas, ['saldo']);
    botones(conSaldo).at(-1).props.onClick(); await conSaldo.flush();
    assert.deepEqual(enviados, [{ temas: ['u1-t1'], nivel: 'base' }]);
  } finally { agotada.close(); conSaldo.close(); }
});
