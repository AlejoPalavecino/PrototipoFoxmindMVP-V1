import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const css = path => readFileSync(path, 'utf8');
const { rotuloUnidad } = componentWithPorts('apps/shared-ui/rediseno/texto.ts', {});
const { ListaTemas, gruposTemas } = componentWithPorts('apps/shared-ui/rediseno/lista-temas.tsx', {});
const { foxyToolGroups } = componentWithPorts('apps/web/src/features/foxy/tools/foxy-tool-groups.ts', {});
const { temasDelPlan, opcionesTemas } = componentWithPorts('apps/web/src/features/foxy/tools/temas-plan.ts', {});
const { opcionesCarpeta } = componentWithPorts('apps/web/src/features/study/tools/temas-carpeta.ts', {});
const { studyToolGroups } = componentWithPorts('apps/web/src/features/study/tools/study-tool-catalog.ts', {});

test('la unidad se rotula una sola vez aunque su nombre ya traiga el número', () => {
  assert.equal(rotuloUnidad(3, 'Unidad 3: La célula'), 'Unidad 3: La célula');
  assert.equal(rotuloUnidad(2, 'Ecosistemas'), 'Unidad 2: Ecosistemas');
  assert.equal(rotuloUnidad(1, ''), 'Unidad 1');
});

test('un campo no puede ser más ancho que su columna: Unidad y Tema no se superponen', () => {
  assert.match(css('apps/shared-ui/rediseno/componentes.css'), /\.fmr-campo \{[^}]*grid-template-columns: ?minmax\(0, ?1fr\)[^}]*\}/);
});

test('los campos de texto crecen solos: ninguna pantalla vuelve a pedir la manija', () => {
  assert.match(css('apps/shared-ui/rediseno/componentes.css'), /@supports \(field-sizing: content\)/);
  const hojas = carpeta => readdirSync(carpeta, { recursive: true }).map(String).filter(file => file.endsWith('.css') && /rediseno/.test(join(carpeta, file))).map(file => join(carpeta, file));
  const conManija = [...hojas('apps/shared-ui/rediseno'), ...hojas('apps/web/src/features')].filter(file => /resize: ?vertical/.test(css(file)));
  assert.deepEqual(conManija, []);
});

test('cada herramienta tiene su ícono y su color, en Foxy y en Mi estudio', () => {
  const docente = foxyToolGroups({ diagram: true, image: true }).flatMap(grupo => grupo.items);
  assert.equal(new Set(docente.map(item => item.icon)).size, docente.length);
  assert.equal(new Set(docente.map(item => item.tono)).size, docente.length);
  const grupos = studyToolGroups(true), estudio = grupos.flatMap(grupo => grupo.items);
  assert.equal(estudio.length, 8);
  assert.equal(new Set(estudio.map(item => item.icon)).size, estudio.length);
  for (const grupo of grupos) assert.equal(new Set(grupo.items.map(item => item.tono)).size, grupo.items.length, 'dentro de un grupo ningún color se repite');
  assert.ok([...docente, ...estudio].every(item => item.dibujo), 'cada herramienta se presenta con su dibujo');
});

test('la herramienta visual del docente dice lo que puede hacer', () => {
  const nombre = visuales => foxyToolGroups(visuales).flatMap(grupo => grupo.items).find(item => item.value === 'DIAGRAM')?.label;
  assert.equal(nombre({ diagram: true, image: false }), 'Crear un esquema');
  assert.equal(nombre({ diagram: false, image: true }), 'Crear una imagen');
  assert.equal(nombre({ diagram: true, image: true }), 'Imágenes y esquemas');
  assert.equal(nombre({ diagram: false, image: false }), undefined);
});

test('los temas llegan agrupados por unidad y en el orden del plan, para los dos roles', () => {
  const plan = [{ name: 'Unidad 1: Vida', topics: [{ id: 'b', name: 'B' }, { id: 'a', name: 'A' }] }, { name: 'Materia', topics: [{ name: 'Sin guardar' }, { id: 'c', name: 'C' }] }];
  assert.deepEqual(gruposTemas(opcionesTemas(temasDelPlan(plan))).map(grupo => [grupo.titulo, grupo.temas.map(tema => tema.valor)]), [['Unidad 1: Vida', ['b', 'a']], ['Unidad 2: Materia', ['c']]]);
  assert.deepEqual(temasDelPlan(undefined), []);
  assert.deepEqual(opcionesCarpeta([{ title: 'Vida', topics: [{ id: 'x', title: 'X' }] }]), [{ valor: 'x', label: 'X', grupo: 'Unidad 1: Vida' }]);
});

test('la lista de temas elige de a uno, por unidad y respeta el tope', async () => {
  const temas = [{ valor: 'a', label: 'A', grupo: 'U1' }, { valor: 'b', label: 'B', grupo: 'U1' }, { valor: 'c', label: 'C', grupo: 'U2' }];
  const probar = async (props, accion) => {
    let elegidos;
    const view = hookView(ListaTemas, { nombre: 'Temas', temas, elegidos: ['c'], onCambio: valor => { elegidos = valor; }, ...props });
    try { await view.flush(); accion(view.tree); } finally { view.close(); }
    return elegidos;
  };
  const boton = (tree, at) => descendants(tree, node => node.type === 'button')[at], marca = (tree, at) => descendants(tree, node => node.type?.name === 'Marca')[at];
  assert.deepEqual(await probar({}, tree => boton(tree, 0).props.onClick()), ['c', 'a', 'b']);
  assert.deepEqual(await probar({}, tree => boton(tree, 1).props.onClick()), []);
  assert.deepEqual(await probar({}, tree => marca(tree, 1).props.onChange()), ['c', 'b']);
  assert.deepEqual(await probar({ uno: true }, tree => marca(tree, 0).props.onChange()), ['a']);
  await probar({ maximo: 1 }, tree => { assert.equal(boton(tree, 0).props.disabled, true); assert.equal(marca(tree, 0).props.disabled, true); assert.equal(marca(tree, 2).props.disabled, false); });
  assert.match(renderToStaticMarkup(createElement(ListaTemas, { nombre: 'Temas', temas, elegidos: [], onCambio() {} })), /Elegir todos los temas de U1/);
});
