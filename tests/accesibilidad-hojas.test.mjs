import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { appStylesheets } from './helpers/global-style-fixture.mjs';

// Hojas del producto listas para las preferencias de accesibilidad (TASK-002 de odd/tasks/accesibilidad.md):
// el texto crece con el tamaño elegido, que escala la raíz, sólo si su tamaño está en unidades relativas.
function modulos(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
    ? (['node_modules', '.next'].includes(entry.name) ? [] : modulos(join(dir, entry.name)))
    : entry.name.endsWith('.module.css') ? [join(dir, entry.name)] : []);
}
const hojas = [...appStylesheets(), ...modulos('apps/web/src'), ...modulos('apps/shared-ui')]
  .map(file => ({ nombre: basename(file), css: readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') }));
/** Cada bloque de declaraciones con su selector, también los de dentro de @media. */
const bloques = css => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, cuerpo]) => ({ selector: selector.trim().replace(/\s+/g, ' '), cuerpo }));

// Un dibujo no es texto para leer: escala entero con su caja. Cada excepción dice por qué.
const TAMANOS_EN_PIXELES = [
  // Miniaturas de una hoja, ocultas al lector de pantalla (aria-hidden): el texto es parte del dibujo.
  'herramientas.css | .fmr .fmr-foxy .fmr-foxy-hojita | 6.4px',
  'herramientas.css | .fmr .fmr-foxy .fmr-foxy-hojita | 4.5px',
  'herramientas.css | .fmr .fmr-foxy .fmr-foxy-hojas | 12.8px',
  'llevar.css | .fmr .fmr-foxy .fmr-foxy-c-doc | 11px',
  // Rótulos dentro de un SVG: son unidades del dibujo, que crece con el ancho del gráfico.
  'componentes.css | .fmr .fmr-graf-notas text | 11px',
  'componentes.css | .fmr .fmr-graf-notas text.fmr-graf-valor | 12px',
];

test('accesibilidad: ningún tamaño de letra está en píxeles, salvo los dibujos', () => {
  assert.ok(hojas.length > 30, 'se leen las hojas de la cascada real y los módulos');
  const encontrados = hojas.flatMap(({ nombre, css }) => bloques(css).flatMap(({ selector, cuerpo }) =>
    [...cuerpo.matchAll(/(?:^|[;\s])font(?:-size)?\s*:\s*([^;]+)/g)].filter(([, valor]) => /\d(?:\.\d+)?px/.test(valor))
      .map(([, valor]) => `${nombre} | ${selector} | ${valor.trim()}`)));
  assert.deepEqual(encontrados.sort(), [...TAMANOS_EN_PIXELES].sort(),
    'un tamaño en píxeles no crece con el texto: usá rem, em o una variable --fmr-t-*; una excepción nueva se justifica en esta lista');
});
