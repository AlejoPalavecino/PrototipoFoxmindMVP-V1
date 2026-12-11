import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Componentes compartidos del rediseño, parte 1c (TASK-003 de odd/tasks/rediseno-cimientos.md).
const ui = () => loadTsModule('apps/shared-ui/rediseno/index.ts');
const html = element => renderToStaticMarkup(element);
const opciones = [{ value: 'mes', label: 'Mes' }, { value: 'semana', label: 'Semana' }, { value: 'dia', label: 'Día' }];

test('rediseño: el desplegable se abre con las flechas sobre la opción elegida y se recorre sin dar la vuelta', () => {
  const { teclaDesplegable } = ui();
  const etiquetas = opciones.map(opcion => opcion.label);
  const cerrado = { abierto: false, activo: 1 };
  assert.deepEqual(teclaDesplegable(cerrado, 'ArrowDown', etiquetas), { abierto: true, activo: 1 }, 'abrir no cambia la opción activa');
  assert.deepEqual(teclaDesplegable(cerrado, 'Enter', etiquetas), { abierto: true, activo: 1 });
  assert.equal(teclaDesplegable(cerrado, 'Tab', etiquetas), null, 'cerrado, el Tab sigue de largo');
  const abierto = { abierto: true, activo: 1 };
  assert.deepEqual(teclaDesplegable(abierto, 'ArrowDown', etiquetas), { abierto: true, activo: 2 });
  assert.deepEqual(teclaDesplegable({ abierto: true, activo: 2 }, 'ArrowDown', etiquetas), { abierto: true, activo: 2 }, 'se queda en la última');
  assert.deepEqual(teclaDesplegable(abierto, 'Home', etiquetas), { abierto: true, activo: 0 });
  assert.deepEqual(teclaDesplegable(abierto, 'd', etiquetas), { abierto: true, activo: 2 }, 'la primera letra salta a la opción');
  assert.deepEqual(teclaDesplegable(abierto, 'Enter', etiquetas), { abierto: false, activo: 1, elegir: 1 });
  assert.deepEqual(teclaDesplegable(abierto, ' ', etiquetas), { abierto: false, activo: 1, elegir: 1 });
  assert.deepEqual(teclaDesplegable(abierto, 'Escape', etiquetas), { abierto: false, activo: 1 }, 'Escape cierra sin elegir');
  assert.deepEqual(teclaDesplegable(abierto, 'Tab', etiquetas), { abierto: false, activo: 1, seguir: true }, 'Tab cierra y deja pasar el foco');
});

test('rediseño: el desplegable cerrado dice qué es, qué valor tiene y que está cerrado', () => {
  const { Desplegable } = ui();
  const cerrado = html(h(Desplegable, { id: 'vista', label: 'Vista del calendario', options: opciones, value: 'semana', onChange() {} }));
  const boton = cerrado.match(/<button[^>]*>/)[0];
  assert.match(boton, /role="combobox"/);
  assert.match(boton, /aria-haspopup="listbox"/);
  assert.match(boton, /aria-expanded="false"/);
  assert.match(boton, /aria-controls="vista-lista"/);
  assert.match(boton, /aria-label="Vista del calendario"/);
  assert.match(cerrado, />Semana</);
  assert.doesNotMatch(cerrado, /<select/, 'no usa el control nativo');
  assert.doesNotMatch(cerrado, /role="listbox"/, 'la lista no existe mientras está cerrado');
  assert.match(html(h(Desplegable, { id: 'vista', name: 'vista', label: 'Vista', options: opciones, value: 'dia', onChange() {} })), /<input[^>]*type="hidden"[^>]*name="vista"[^>]*value="dia"/);
});

test('rediseño: el menú cerrado es un botón que anuncia un menú', () => {
  const { Menu } = ui();
  const cerrado = html(h(Menu, { label: 'Más acciones', items: [{ id: 'archivar', label: 'Archivar', onSelect() {} }] }, '⋯'));
  const boton = cerrado.match(/<button[^>]*>/)[0];
  assert.match(boton, /aria-haspopup="menu"/);
  assert.match(boton, /aria-expanded="false"/);
  assert.match(boton, /aria-label="Más acciones"/);
  assert.doesNotMatch(cerrado, /role="menu"/);
});

test('rediseño: el panel lateral es un diálogo nativo con título y botón para cerrar', () => {
  const { Panel } = ui();
  const panel = html(h(Panel, { titulo: 'Temas de la unidad', sub: 'Elegí los que vas a practicar', pie: h('button', { type: 'button' }, 'Confirmar'), onClose() {} }, 'contenido'));
  assert.match(panel, /^<dialog/);
  const id = panel.match(/aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(id, 'el diálogo toma su nombre del título');
  assert.ok(panel.includes(`<h2 id="${id}">Temas de la unidad</h2>`));
  assert.match(panel, /aria-label="Cerrar panel"/);
  assert.match(panel, /<footer[^>]*><button type="button">Confirmar<\/button><\/footer>/);
});

test('rediseño: la zona para subir separa lo que entra de lo que no, y dice por qué', () => {
  const { filtrarArchivos } = ui();
  const archivo = (name, size, type = '') => ({ name, size, type });
  const reglas = { accept: '.pdf,.docx,image/*', maxBytes: 1000, multiple: true };
  const { aceptados, rechazados } = filtrarArchivos([archivo('plan.pdf', 900), archivo('FOTO.PNG', 10, 'image/png'), archivo('enorme.pdf', 1001), archivo('virus.exe', 5)], reglas);
  assert.deepEqual(aceptados.map(item => item.name), ['plan.pdf', 'FOTO.PNG']);
  assert.deepEqual(rechazados.map(item => [item.archivo.name, item.motivo]), [['enorme.pdf', 'tamano'], ['virus.exe', 'tipo']]);
  const uno = filtrarArchivos([archivo('a.pdf', 1), archivo('b.pdf', 1)], { ...reglas, multiple: false });
  assert.deepEqual(uno.aceptados.map(item => item.name), ['a.pdf']);
  assert.deepEqual(uno.rechazados.map(item => [item.archivo.name, item.motivo]), [['b.pdf', 'cantidad']]);
});

test('rediseño: la zona para subir es un selector de archivos con nombre, ayuda y tipos a la vista', () => {
  const { ZonaSubida } = ui();
  const zona = html(h(ZonaSubida, { id: 'programa', titulo: 'Arrastrá el programa acá', ayuda: 'PDF o Word, hasta 10 MB', accept: '.pdf,.docx', maxBytes: 10485760, onArchivos() {}, onRechazo() {} }));
  const input = zona.match(/<input[^>]*>/)[0];
  assert.match(input, /type="file"/);
  assert.match(input, /accept="\.pdf,\.docx"/);
  assert.match(input, /aria-describedby="programa-ayuda"/);
  assert.doesNotMatch(input, /multiple/);
  assert.match(zona, /<label[^>]*for="programa"/);
  assert.match(zona, /Arrastrá el programa acá/);
  assert.match(zona, /id="programa-ayuda"[^>]*>[^<]*PDF o Word, hasta 10 MB/);
});
