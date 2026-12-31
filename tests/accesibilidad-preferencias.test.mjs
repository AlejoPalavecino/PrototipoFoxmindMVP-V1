import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { appStylesheets } from './helpers/global-style-fixture.mjs';
import { ACCESSIBILITY_PREFERENCES, FACTORY_ACCESSIBILITY, isAccessibilityPreferences } from '../src/core/domain/identity/accessibility-preferences.ts';
import { ACCESSIBILITY_STORAGE_KEY, accessibilityScript } from '../apps/web/src/application/server/accessibility-script.ts';

// Mecanismo de preferencias de accesibilidad (TASK-001 de odd/tasks/accesibilidad.md): catálogo cerrado, atributos en <html>
// antes de dibujar y las dos opciones que no dependen de la maqueta (tamaño y movimiento).
const ATRIBUTO = { textSize: 'data-fm-text-size', contrast: 'data-fm-contrast', font: 'data-fm-font', spacing: 'data-fm-spacing', motion: 'data-fm-motion' };
const sinComentarios = file => readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const hojas = appStylesheets().map(file => ({ file: file.replaceAll('\\', '/'), css: sinComentarios(file) }));
const hoja = nombre => hojas.find(({ file }) => file.endsWith(nombre))?.css ?? '';

/** Corre el script como lo haría el navegador y devuelve los atributos data-* que dejó en <html>. */
function correr(guardado, { falla = false, sistema } = {}) {
  const dataset = {};
  const localStorage = { getItem(clave) { if (falla) throw new Error('SecurityError'); assert.equal(clave, ACCESSIBILITY_STORAGE_KEY); return guardado; } };
  vm.runInNewContext(accessibilityScript, { localStorage, document: { documentElement: { dataset } }, JSON,
    ...(sistema === undefined ? {} : { matchMedia: consulta => { assert.equal(consulta, '(prefers-contrast: more)'); return { matches: sistema }; } }) });
  return dataset;
}

test('accesibilidad: el catálogo es cerrado y el primer valor de cada preferencia es el de fábrica', () => {
  assert.deepEqual(ACCESSIBILITY_PREFERENCES, {
    textSize: ['100', '115', '130', '150'],
    contrast: ['auto', 'normal', 'high'],
    font: ['default', 'legible', 'dyslexia'],
    spacing: ['normal', 'wide'],
    motion: ['auto', 'reduced'],
    readingSpeed: ['1', '0.75', '1.25', '1.5'],
  });
  // La velocidad de lectura se guarda con las demás, pero no cambia lo que se ve.
  assert.deepEqual(Object.keys(ACCESSIBILITY_PREFERENCES).filter(clave => clave !== 'readingSpeed'), Object.keys(ATRIBUTO));
  assert.deepEqual(correr(JSON.stringify({ readingSpeed: '1.5' })), {});
});

test('accesibilidad: el conjunto se acepta entero y del catálogo, o se rechaza', () => {
  assert.ok(isAccessibilityPreferences(FACTORY_ACCESSIBILITY));
  assert.ok(isAccessibilityPreferences({ ...FACTORY_ACCESSIBILITY, textSize: '150', readingSpeed: '0.75' }));
  const { font, ...incompleto } = FACTORY_ACCESSIBILITY;
  for (const valor of [null, undefined, 'high', 1, [], {}, incompleto, { ...FACTORY_ACCESSIBILITY, textSize: '200' }, { ...FACTORY_ACCESSIBILITY, textSize: 100 },
    { ...FACTORY_ACCESSIBILITY, contrast: ['high'] }, { ...FACTORY_ACCESSIBILITY, theme: 'dark' }, { ...incompleto, theme: 'dark' }])
    assert.equal(isAccessibilityPreferences(valor), false, JSON.stringify(valor));
});

test('accesibilidad: sin nada guardado, o con los valores de fábrica, <html> no recibe ningún atributo', () => {
  assert.deepEqual(correr(null), {});
  assert.deepEqual(correr('{}'), {});
  const fabrica = Object.fromEntries(Object.entries(ACCESSIBILITY_PREFERENCES).map(([clave, valores]) => [clave, valores[0]]));
  assert.deepEqual(correr(JSON.stringify(fabrica)), {});
});

test('accesibilidad: cada valor elegido llega a <html> con su atributo', () => {
  const elegido = { textSize: '130', contrast: 'high', font: 'dyslexia', spacing: 'wide', motion: 'reduced' };
  assert.deepEqual(correr(JSON.stringify(elegido)), { fmTextSize: '130', fmContrast: 'high', fmFont: 'dyslexia', fmSpacing: 'wide', fmMotion: 'reduced' });
  assert.deepEqual(correr(JSON.stringify({ contrast: 'normal' })), { fmContrast: 'normal' }, '«normal» se distingue de «automático»');
  // dataset.fmTextSize es el atributo data-fm-text-size: los nombres que usan las hojas salen de las claves del catálogo.
  for (const [clave, atributo] of Object.entries(ATRIBUTO))
    assert.equal(atributo, `data-fm-${clave.replace(/[A-Z]/g, letra => `-${letra.toLowerCase()}`)}`);
});

test('accesibilidad: «Automático» se dibuja en alto si el sistema pide más contraste, y una elección lo reemplaza', () => {
  assert.deepEqual(correr(null, { sistema: true }), { fmContrast: 'high' });
  assert.deepEqual(correr(null, { sistema: false }), {});
  assert.deepEqual(correr(JSON.stringify({ contrast: 'auto', textSize: '130' }), { sistema: true }), { fmContrast: 'high', fmTextSize: '130' });
  assert.deepEqual(correr(JSON.stringify({ contrast: 'normal' }), { sistema: true }), { fmContrast: 'normal' });
  assert.deepEqual(correr(null, { falla: true, sistema: true }), { fmContrast: 'high' }, 'sin almacenamiento también sigue al sistema');
});

test('accesibilidad: un dato roto, desconocido o de otro tipo se ignora sin romper la página', () => {
  for (const guardado of ['no es json', 'null', '[]', '"130"', '42', JSON.stringify({ textSize: 130 }), JSON.stringify({ textSize: '200', contrast: 'dark', font: ['dyslexia'] }),
    JSON.stringify({ otra: 'cosa', __proto__: { textSize: '150' } }), JSON.stringify({ textSize: { toString: '130' } })])
    assert.deepEqual(correr(guardado), {}, guardado);
  assert.deepEqual(correr(JSON.stringify({ textSize: '115', contrast: 'dark' })), { fmTextSize: '115' }, 'lo válido se aplica aunque otro valor no lo sea');
  assert.deepEqual(correr(null, { falla: true }), {}, 'un navegador que bloquea el almacenamiento no rompe la página');
});

test('accesibilidad: el script sólo lee la copia del navegador y no sale a la red', () => {
  assert.doesNotMatch(accessibilityScript, /fetch\(|XMLHttpRequest|cookie|sessionStorage|setItem|eval\(|innerHTML/);
  assert.equal(accessibilityScript.match(/localStorage/g)?.length, 1);
  assert.equal(ACCESSIBILITY_STORAGE_KEY, 'foxmind.accessibility');
});

test('accesibilidad: el documento corre el script antes de dibujar, en su propia etiqueta y con el nonce de la página', () => {
  const documento = readFileSync('apps/web/pages/_document.tsx', 'utf8');
  assert.match(documento, /import \{ accessibilityScript \} from '\.\.\/src\/application\/server\/accessibility-script'/);
  // Dos etiquetas: si la captura del token fallara, las preferencias se aplican igual, y al revés.
  assert.match(documento, /<script\$\{atributo\}>\$\{tokenCaptureScript\}<\/script><script\$\{atributo\}>\$\{accessibilityScript\}<\/script>\$\{renderToStaticMarkup/);
});

test('accesibilidad: el tamaño escala la raíz con los valores del catálogo, y sólo con esos', () => {
  const base = hoja('/rediseno/base.css');
  const reglas = [...base.matchAll(/:root\[data-fm-text-size="(\d+)"\]\s*\{\s*font-size:\s*(\d+)%;\s*\}/g)].map(([, valor, porcentaje]) => [valor, porcentaje]);
  assert.deepEqual(reglas, ACCESSIBILITY_PREFERENCES.textSize.slice(1).map(valor => [valor, valor]));
});

test('accesibilidad: «reducido» apaga el movimiento igual que el pedido del sistema', () => {
  const tokens = hoja('/rediseno/tokens.css');
  const sistema = tokens.match(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*([^{}]+)\{([^}]+)\}/);
  const elegido = tokens.match(/((?:\.fmr:is\(\[data-fm-motion="reduced"\] \*\)[^{,]*,?\s*)+)\{([^}]+)\}/);
  assert.ok(sistema && elegido, 'están las dos reglas');
  assert.equal(elegido[2].trim(), sistema[2].trim(), 'las mismas declaraciones');
  const alcance = lista => lista.split(',').map(selector => selector.trim().replace('.fmr:is([data-fm-motion="reduced"] *)', '.fmr'));
  assert.deepEqual(alcance(elegido[1]), alcance(sistema[1]), 'los mismos elementos');
});

test('accesibilidad: las hojas sólo usan atributos y valores que existen en el catálogo', () => {
  const usados = hojas.flatMap(({ file, css }) => [...css.matchAll(/\[(data-fm-[\w-]+)(?:="([^"]*)")?\]/g)].map(([, atributo, valor]) => ({ file, atributo, valor })));
  assert.ok(usados.length >= 4, 'el tamaño y el movimiento ya tienen reglas');
  for (const { file, atributo, valor } of usados) {
    const clave = Object.keys(ATRIBUTO).find(nombre => ATRIBUTO[nombre] === atributo);
    assert.ok(clave, `${atributo} en ${file} no es una preferencia`);
    if (valor !== undefined) assert.ok(ACCESSIBILITY_PREFERENCES[clave].slice(1).includes(valor), `${atributo}="${valor}" en ${file} no está en el catálogo`);
  }
});

test('accesibilidad: la línea base de axe sólo nombra páginas de la galería y cantidades', () => {
  const base = JSON.parse(readFileSync('tests/helpers/rediseno/axe-linea-base.json', 'utf8'));
  const verificador = readFileSync('tests/helpers/rediseno/verificar-accesibilidad.mjs', 'utf8');
  const lector = readFileSync('tests/helpers/lector.mjs', 'utf8');
  assert.match(verificador, /await conAxe\(page/);
  assert.match(lector, /values: nivel/, 'axe corre sólo las reglas del nivel elegido');
  assert.match(lector, /const NIVEL = \['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'\];/, 'el nivel es WCAG 2.2 AA');
  const paginas = verificador.match(/for \(const ruta of \[([^\]]+)\]\) \{\n    const pagina/)[1].split(',').map(ruta => `/${ruta.trim().slice(1, -1)}`);
  for (const [pagina, reglas] of Object.entries(base.paginas)) {
    assert.ok(paginas.includes(pagina), `${pagina} es una página que axe revisa`);
    for (const [regla, elementos] of Object.entries(reglas)) assert.ok(Number.isInteger(elementos) && elementos > 0, `${pagina} ${regla}`);
  }
  // La línea base quedó en cero: sumar una violación acá es una decisión que se ve en la revisión.
  assert.equal(Object.values(base.paginas).flatMap(Object.values).reduce((suma, n) => suma + n, 0), 0);
});
