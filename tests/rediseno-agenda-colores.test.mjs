// Corte 12, parte 12c: el rojo en la paleta (AG-2) y «Cambiar colores» por tipo guardado en el navegador (AG-5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const CLAVE = 'foxmind.agenda.coloresPorTipo';
const ORIGINALES = { CLASS: 'BLUE', MEETING: 'PURPLE', ACTIVITY: 'GREEN', EVALUATION: 'RED', STUDY: 'PINK', REMINDER: 'YELLOW', OTHER: 'GRAPHITE', DEADLINE: 'ORANGE' };

/** Un navegador con almacenamiento propio; `roto` hace fallar las escrituras, como un almacenamiento lleno o bloqueado. */
function navegador(inicial = {}, { roto = false } = {}) {
  const datos = new Map(Object.entries(inicial)), eventos = [];
  const localStorage = {
    getItem: clave => datos.has(clave) ? datos.get(clave) : null,
    setItem(clave, valor) { if (roto) throw new Error('QuotaExceededError'); datos.set(clave, String(valor)); },
    removeItem(clave) { if (roto) throw new Error('SecurityError'); datos.delete(clave); },
  };
  const antes = globalThis.window;
  const ventana = Object.assign(new EventTarget(), { localStorage });
  const despachar = ventana.dispatchEvent.bind(ventana);
  ventana.dispatchEvent = evento => { eventos.push(evento.type); return despachar(evento); };
  globalThis.window = ventana;
  return { datos, eventos, ventana, cerrar() { if (antes === undefined) delete globalThis.window; else globalThis.window = antes; } };
}
const almacen = () => loadTsModule('apps/web/src/shared/colores-tipo-agenda.ts');

test('lo guardado se lee sin confiar en él: tipos o colores desconocidos quedan con el original', () => {
  const { coloresDe, COLORES_ORIGINALES, TIPOS_AGENDA } = almacen();
  assert.deepEqual({ ...COLORES_ORIGINALES }, ORIGINALES);
  assert.deepEqual(TIPOS_AGENDA, Object.keys(ORIGINALES));
  for (const crudo of ['', 'no es json', '[]', 'null', '"BLUE"', '{"CLASS":"blue"}', '{"CLASS":"#ff0000"}', '{"PERSONAL":"RED"}', '{"__proto__":{"CLASS":"RED"}}'])
    assert.deepEqual(coloresDe(crudo), ORIGINALES, crudo);
  assert.deepEqual(coloresDe('{"CLASS":"RED","DEADLINE":"GRAPHITE","OTHER":"nada"}'), { ...ORIGINALES, CLASS: 'RED', DEADLINE: 'GRAPHITE' });
});

test('guardar deja sólo lo que difiere de los originales, avisa a la pantalla y «originales» borra la clave', () => {
  const nav = navegador();
  try {
    const { guardarColoresTipo, coloresDe } = almacen();
    assert.equal(guardarColoresTipo({ ...ORIGINALES, CLASS: 'RED', STUDY: 'PINK' }), true);
    assert.deepEqual(JSON.parse(nav.datos.get(CLAVE)), { CLASS: 'RED' });
    assert.deepEqual(coloresDe(nav.datos.get(CLAVE)).CLASS, 'RED');
    assert.equal(guardarColoresTipo({ ...ORIGINALES }), true);
    assert.equal(nav.datos.has(CLAVE), false, 'elegir los originales no deja nada guardado');
    guardarColoresTipo({ ...ORIGINALES, OTHER: 'BLUE' });
    assert.equal(guardarColoresTipo(null), true);
    assert.equal(nav.datos.has(CLAVE), false);
    assert.deepEqual(nav.eventos, ['foxmind:agenda-colores', 'foxmind:agenda-colores', 'foxmind:agenda-colores', 'foxmind:agenda-colores']);
  } finally { nav.cerrar(); }
});

test('sin almacenamiento la elección vale en la pestaña y guardar devuelve false; sin ventana no rompe', async () => {
  const nav = navegador({}, { roto: true });
  try {
    const { guardarColoresTipo, useColoresTipo } = almacen();
    assert.equal(guardarColoresTipo({ ...ORIGINALES, MEETING: 'GREEN' }), false);
    const view = hookView(() => useColoresTipo(), {});
    await view.flush();
    try { assert.equal(view.tree.MEETING, 'GREEN', 'la pestaña ve lo elegido aunque el navegador no lo haya guardado'); } finally { view.close(); }
  } finally { nav.cerrar(); }
  const { guardarColoresTipo, useColoresTipo } = almacen();
  assert.equal(guardarColoresTipo({ ...ORIGINALES, CLASS: 'RED' }), false);
  const view = hookView(() => useColoresTipo(), {});
  await view.flush();
  try { assert.equal(view.tree.CLASS, 'RED'); } finally { view.close(); }
});

test('otra pestaña que cambia los colores se ve; un cambio de otra clave no vuelve a leer', async () => {
  const nav = navegador({ [CLAVE]: '{"CLASS":"GREEN"}' });
  try {
    const { useColoresTipo } = almacen();
    const view = hookView(() => useColoresTipo(), {});
    await view.flush();
    try {
      assert.equal(view.tree.CLASS, 'GREEN');
      nav.datos.set(CLAVE, '{"CLASS":"PINK"}');
      nav.ventana.dispatchEvent(Object.assign(new Event('storage'), { key: 'otra.clave' }));
      await view.flush();
      assert.equal(view.tree.CLASS, 'GREEN');
      nav.ventana.dispatchEvent(Object.assign(new Event('storage'), { key: CLAVE }));
      await view.flush();
      assert.equal(view.tree.CLASS, 'PINK');
    } finally { view.close(); }
  } finally { nav.cerrar(); }
});

test('el modelo pinta con los colores elegidos: «Automático», cierres y leyenda; un color propio manda', () => {
  const modelo = loadTsModule('apps/web/src/features/agenda/rediseno/modelo.ts');
  const colores = { ...ORIGINALES, CLASS: 'RED', DEADLINE: 'GRAPHITE', STUDY: 'YELLOW' };
  const evento = { id: 'e', title: 'Clase', description: '', category: 'CLASS', schedule: { kind: 'ALL_DAY', startDate: '2026-12-10', endDateExclusive: '2026-12-11' }, repeat: { kind: 'NONE' } };
  const item = { kind: 'PRIVATE_EVENT', occurrenceId: 'e', event: evento };
  const cierre = { kind: 'ACADEMIC_DEADLINE', id: 'd', title: 'TP' };
  assert.equal(modelo.tonoItem(item), 'azul');
  assert.equal(modelo.tonoItem(item, colores), 'rojo');
  assert.equal(modelo.tonoItem({ ...item, event: { ...evento, color: 'GREEN' } }, colores), 'verde', 'el color propio manda');
  assert.equal(modelo.tonoItem({ ...item, event: { ...evento, color: 'RED' } }), 'rojo', 'el rojo se guarda como color propio');
  assert.equal(modelo.tonoItem(cierre, colores), 'gris');
  assert.equal(modelo.tonoEvento({ ...evento, category: 'EVALUATION', reviewSession: { folderId: 'f', examId: 'x' } }, colores), 'ambar', 'un repaso usa el color de Estudio');
  assert.deepEqual(modelo.leyenda('teacher', [], colores).map(tipo => tipo.tono), ['rojo', 'violeta', 'verde', 'rojo', 'ambar', 'ambar', 'gris', 'gris']);
  assert.equal(modelo.nombreTipo('DEADLINE'), 'Cierre de actividad');
  assert.equal(modelo.tonoColor('RED'), 'rojo');
});

test('«Tipos y colores»: un grupo por tipo con los ocho colores, guarda al elegir y vuelve a los originales', async () => {
  const nav = navegador();
  try {
    const { ColoresAgenda } = loadTsModule('apps/web/src/features/agenda/rediseno/ColoresAgenda.tsx');
    let cierres = 0;
    const colores = { ...ORIGINALES };
    const view = hookView(ColoresAgenda, { colores, onClose: () => { cierres++; } });
    await view.flush();
    try {
      assert.equal(view.tree.props.titulo, 'Tipos y colores');
      assert.match(view.tree.props.sub, /Un evento con color propio lo conserva\./);
      const html = renderToStaticMarkup(view.tree);
      const grupos = descendants(view.tree, node => node.type === 'fieldset');
      assert.equal(grupos.length, 8);
      assert.deepEqual(grupos.map(grupo => renderToStaticMarkup(grupo.props.children[0]).replace(/<[^>]+>/g, '')),
        ['Clase', 'Reunión', 'Tarea', 'Evaluación', 'Estudio', 'Recordatorio', 'Otro', 'Cierre de actividad']);
      const radios = descendants(grupos[0], node => node.type === 'input');
      assert.deepEqual(radios.map(radio => radio.props['aria-label']), ['Azul', 'Verde', 'Dorado', 'Naranja', 'Rojo', 'Rosa', 'Violeta', 'Pizarra']);
      assert.deepEqual(radios.filter(radio => radio.props.checked).map(radio => radio.props.value), ['BLUE']);
      assert.doesNotMatch(html, /Color cambiado/);
      const boton = nombre => descendants(view.tree, node => node.type?.name === 'Boton' && [].concat(node.props.children).includes(nombre))[0];
      assert.equal(boton('Volver a los colores originales').props.disabled, true, 'sin cambios no hay nada que volver');
      radios.find(radio => radio.props.value === 'RED').props.onChange();
      await view.flush();
      assert.deepEqual(JSON.parse(nav.datos.get(CLAVE)), { CLASS: 'RED' });
      assert.match(renderToStaticMarkup(view.tree), /role="status">Clase: Rojo\.</);
      boton('Listo').props.onClick();
      assert.equal(cierres, 1);
    } finally { view.close(); }

    const cambiada = hookView(ColoresAgenda, { colores: { ...ORIGINALES, CLASS: 'RED' }, onClose() {} });
    await cambiada.flush();
    try {
      assert.match(renderToStaticMarkup(cambiada.tree), /Clase<small>Color cambiado<\/small>/);
      const volver = descendants(cambiada.tree, node => node.type?.name === 'Boton' && [].concat(node.props.children).includes('Volver a los colores originales'))[0];
      assert.equal(volver.props.disabled, false);
      volver.props.onClick();
      await cambiada.flush();
      assert.equal(nav.datos.has(CLAVE), false);
      assert.match(renderToStaticMarkup(cambiada.tree), /Volviste a los colores originales\./);
    } finally { cambiada.close(); }
  } finally { nav.cerrar(); }
});

test('si el navegador no guarda, el diálogo lo dice a la vista', async () => {
  const nav = navegador({}, { roto: true });
  try {
    const { ColoresAgenda } = loadTsModule('apps/web/src/features/agenda/rediseno/ColoresAgenda.tsx');
    const view = hookView(ColoresAgenda, { colores: { ...ORIGINALES }, onClose() {} });
    await view.flush();
    try {
      descendants(view.tree, node => node.type === 'input' && node.props.name === 'ag-color-OTHER' && node.props.value === 'BLUE')[0].props.onChange();
      await view.flush();
      assert.match(renderToStaticMarkup(view.tree), /<p class="fmr-ag-aviso" data-tipo="error" role="status">Este navegador no guardó los colores: valen hasta que cierres la pestaña\.<\/p>/);
    } finally { view.close(); }
  } finally { nav.cerrar(); }
});

test('la base y el dominio aceptan el rojo con una migración aditiva; la hoja tiene el pie de la leyenda', () => {
  const migracion = readFileSync('prisma/migrations/202612100002_agenda_red_color/migration.sql', 'utf8');
  assert.match(migracion, /'RED'/);
  assert.match(migracion, /NOT VALID;\s*ALTER TABLE agenda_events VALIDATE CONSTRAINT agenda_event_color;/);
  assert.doesNotMatch(migracion, /UPDATE|DELETE/);
  const { EVENT_COLORS, parseAgendaEvent } = loadTsModule('src/core/domain/agenda/index.ts');
  assert.deepEqual(EVENT_COLORS, ['BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'RED', 'PINK', 'PURPLE', 'GRAPHITE']);
  assert.equal(parseAgendaEvent({ title: 'Parcial', description: '', category: 'EVALUATION', color: 'RED',
    schedule: { kind: 'ALL_DAY', startDate: '2026-12-10', endDateExclusive: '2026-12-11' }, repeat: { kind: 'NONE' } }).color, 'RED');
  const hoja = readFileSync('apps/web/src/features/agenda/styles/rediseno/agenda.css', 'utf8');
  for (const selector of ['fmr-ag-pie-leyenda', 'fmr-ag-tipos', 'fmr-ag-tipo legend']) assert.ok(hoja.includes(`.fmr .${selector}`), selector);
});
