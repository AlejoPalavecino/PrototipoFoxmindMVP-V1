// Terminación del rediseño, TASK-004: el tema anterior (fm3d, parity, p5, expedition, study-exact, la paleta --fm-/--xp-
// y la tipografía Fredoka) ya no dibuja ninguna pantalla. Esta guarda recorre el grafo de hojas que carga product.css y
// falla si algo de ese tema vuelve. Lo que sobreviva por una razón justificada va en PERMITIDOS, con su motivo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const entrada = join(raiz, 'apps/web/src/application/shell/styles/product.css');
const sinComentarios = texto => texto.replace(/\/\*[\s\S]*?\*\//g, '');

/** Hojas del grafo de product.css, en orden de carga. `tailwindcss` es un paquete, no una hoja del repositorio. */
function grafo(archivo = entrada, vistas = new Map()) {
  if (vistas.has(archivo)) return vistas;
  const texto = readFileSync(archivo, 'utf8');
  vistas.set(archivo, texto);
  for (const [, destino] of sinComentarios(texto).matchAll(/@import\s+["']([^"']+)["']/g)) {
    if (destino === 'tailwindcss') continue;
    grafo(resolve(dirname(archivo), destino), vistas);
  }
  return vistas;
}
const hojas = () => [...grafo()].map(([archivo, texto]) => ({ ruta: relative(raiz, archivo).replaceAll('\\', '/'), css: sinComentarios(texto) }));

/** Sobrevivientes justificados: { archivo, patron, motivo }. Cada entrada exime a ese archivo de ese patrón. */
const PERMITIDOS = [];
const permitido = (ruta, patron) => PERMITIDOS.some(item => item.archivo === ruta && item.patron === patron);

const PROHIBIDOS = {
  fredoka: /fredoka/i,
  'selector fm3d-': /[.#\[="'\s]fm3d-/,
  'selector parity-': /\.parity-/,
  'selector p5-': /\.p[5-9]-/,
  'selector study-exact-': /study-exact-/,
  'selector expedition-': /expedition-/,
  'id foxmind-product': /#foxmind-product/,
  'variable --fm-': /--fm-/,
  'variable --xp-': /--xp-/,
};

test('el grafo de product.css carga sólo hojas del rediseño, la base y Tailwind', () => {
  const ajenas = hojas().map(hoja => hoja.ruta).filter(ruta => !/\/rediseno\//.test(ruta) && ruta !== 'apps/web/src/application/shell/styles/product.css'
    && !PERMITIDOS.some(item => item.archivo === ruta));
  assert.deepEqual(ajenas, [], `hojas del tema anterior todavía importadas: ${ajenas.join(', ')}`);
});

for (const [nombre, patron] of Object.entries(PROHIBIDOS)) {
  test(`ninguna hoja del grafo contiene «${nombre}»`, () => {
    const hallazgos = hojas().filter(hoja => patron.test(hoja.css) && !permitido(hoja.ruta, nombre)).map(hoja => hoja.ruta);
    assert.deepEqual(hallazgos, [], `${nombre} sigue en: ${hallazgos.join(', ')}`);
  });
}

test('ninguna variable --fm-/--xp- se lee fuera del grafo (módulos CSS ni estilos en línea)', () => {
  const carpetas = ['apps/web/src', 'apps/web/pages', 'apps/shared-ui'];
  const lectores = [];
  const recorrer = dir => {
    for (const entrada of readdirSync(join(raiz, dir), { withFileTypes: true })) {
      const ruta = `${dir}/${entrada.name}`;
      if (entrada.isDirectory()) recorrer(ruta);
      else if (/\.(css|tsx?)$/.test(entrada.name) && !/\.test\./.test(entrada.name) && /var\(--(fm|xp)-/.test(readFileSync(join(raiz, ruta), 'utf8'))) lectores.push(ruta);
    }
  };
  for (const carpeta of carpetas) if (existsSync(join(raiz, carpeta))) recorrer(carpeta);
  assert.deepEqual(lectores, [], `leen una variable que ya no existe: ${lectores.join(', ')}`);
});

test('no quedan archivos de la tipografía anterior en public ni en next/font', () => {
  const publico = join(raiz, 'apps/web/public');
  const archivos = existsSync(publico) ? readdirSync(publico, { recursive: true }).map(String) : [];
  assert.deepEqual(archivos.filter(nombre => /fredoka/i.test(nombre)), []);
  const codigo = ['apps/web/pages/_app.tsx', 'apps/web/pages/_document.tsx'].filter(ruta => existsSync(join(raiz, ruta)))
    .map(ruta => readFileSync(join(raiz, ruta), 'utf8')).join('\n');
  assert.doesNotMatch(codigo, /fredoka/i);
});
