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

// Colores (TASK-003): un tema de contraste repinta la aplicación pisando variables. Un color escrito a mano en una hoja
// queda fuera de su alcance, así que todos se declaran en tokens.css. La base de la página es la única hoja exceptuada.
const FUERA_DE_LA_CAPA = ['tokens.css', 'base.css'];
// Una sombra difusa no lleva información: puede quedar con su transparencia escrita. Un aro dibujado con sombra sí usa variable.
const ES_SOMBRA = /^(?:box-shadow|text-shadow|filter|-webkit-filter|backdrop-filter)$/;

test('accesibilidad: ningún color está escrito a mano fuera de tokens.css', () => {
  const encontrados = hojas.filter(({ nombre }) => !FUERA_DE_LA_CAPA.includes(nombre)).flatMap(({ nombre, css }) => bloques(css).flatMap(({ selector, cuerpo }) =>
    cuerpo.split(';').flatMap(declaracion => {
      const corte = declaracion.indexOf(':');
      if (corte < 0) return [];
      const propiedad = declaracion.slice(0, corte).trim(), valor = declaracion.slice(corte + 1);
      const literales = [...valor.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:white|black)\b/g), ...(ES_SOMBRA.test(propiedad) ? [] : valor.matchAll(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([^)]*\)/g))];
      return literales.map(([literal]) => `${nombre} | ${selector} | ${propiedad}: ${literal}`);
    })));
  assert.deepEqual(encontrados, [], 'declará el color como variable --fmr-* en tokens.css y usala acá');
});

test('accesibilidad: cada variable de color nueva está declarada una sola vez, en la capa', () => {
  const tokens = hojas.find(({ nombre }) => nombre === 'tokens.css').css;
  const declaradas = [...tokens.matchAll(/(--fmr-[\w-]+)\s*:/g)].map(([, nombre]) => nombre);
  assert.deepEqual(declaradas.filter((nombre, indice) => declaradas.indexOf(nombre) !== indice), [], 'ninguna variable se declara dos veces en tokens.css');
  // El texto sobre un color fuerte y el blanco de la paleta son variables distintas de la superficie: un tema puede separarlas.
  for (const [nombre, valor] of [['--fmr-blanco', '#FFFFFF'], ['--fmr-txt-sobre', 'var(--fmr-blanco)'], ['--fmr-sup', '#FFFFFF']])
    assert.match(tokens, new RegExp(`${nombre}:\\s*${valor.replace(/[()]/g, '\\$&')};`), nombre);
});
