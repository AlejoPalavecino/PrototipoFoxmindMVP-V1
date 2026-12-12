import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { appStylesheets } from './helpers/global-style-fixture.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Cimientos del rediseño (odd/tasks/rediseno-cimientos.md). La capa nueva convive con las anteriores
// hasta el corte de cierre: no puede alcanzar a ninguna pantalla que no la haya adoptado.
const SHEET = 'apps/shared-ui/rediseno/tokens.css';
const sheets = appStylesheets();
const sheetPath = sheets.find(file => file === resolve(SHEET));
const css = sheetPath ? readFileSync(sheetPath, 'utf8') : '';
const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
// Todas las hojas de la capa cumplen las mismas reglas de alcance y de prefijo: las compartidas (variables y componentes)
// y las de cada pantalla migrada, que viven en una carpeta `rediseno` dentro de los estilos de su funcionalidad.
// base.css y las hojas heredado-* conservan las marcas del tema anterior (fmr-h-*) mientras sus pantallas no migran: no siguen
// estas reglas de alcance y las cubre tests/rediseno-retiro-tema.test.mjs.
const transicion = file => /\/(heredado-[\w-]+|base)\.css$/.test(file);
const layerFiles = sheets.map(file => file.replaceAll('\\', '/')).filter(file => file.includes('/rediseno/') && !transicion(file));
const layer = layerFiles
  .map(file => readFileSync(file, 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
const value = name => plain.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim();
const hex = name => value(name)?.toLowerCase();
function luminance(color) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
function rules(source) {
  // Selectores de primer nivel y de dentro de @media; @font-face no tiene selector.
  const found = [];
  const body = source.replace(/@font-face\s*\{[^}]*\}/g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '').replace(/@media[^{]*\{/g, '').replace(/\}\s*\}/g, '}');
  for (const [, selector] of body.matchAll(/(?:^|\})\s*([^{}@]+)\{/g)) found.push(...selector.split(/,(?![^()]*\))/).map(item => item.trim()).filter(Boolean)); // no parte las comas de :is(a, b)
  return found;
}
function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) { if (!['node_modules', '.next', 'rediseno'].includes(entry)) yield* walk(path); }
    else if (/\.(css|tsx?)$/.test(entry)) yield path;
  }
}

test('rediseño: la capa de variables está en la cascada real y la última hoja es del rediseño', () => {
  assert.ok(sheetPath, `${SHEET} debe importarse desde product.css`);
  assert.ok(sheets.at(-1).replaceAll('\\', '/').includes('/rediseno/'), 'la última hoja de la cascada es del rediseño');
  assert.ok(layerFiles.some(file => file.endsWith('/features/identity/styles/rediseno/acceso.css')), 'la hoja de acceso entra en las reglas de la capa');
});

test('rediseño: ningún selector alcanza a una pantalla que no adoptó la capa', () => {
  const selectors = rules(layer);
  const frames = [...layer.matchAll(/@keyframes\s+([\w-]+)/g)].map(match => match[1]);
  assert.deepEqual(frames.filter(name => !name.startsWith('fmr-')), [], 'las animaciones también llevan prefijo');
  const classes = [...new Set(selectors.flatMap(selector => selector.match(/\.[a-zA-Z][\w-]*/g) ?? []))];
  assert.deepEqual(classes.filter(name => name !== '.fmr' && !name.startsWith('.fmr-')), [], 'ninguna clase puede chocar con las hojas anteriores');
  assert.ok(selectors.length > 0, 'la hoja declara reglas');
  const outside = selectors.filter(selector => !/^(:where\(\.fmr\)|\.fmr)(?![\w-])/.test(selector));
  assert.deepEqual(outside, [], 'cada selector empieza por .fmr o :where(.fmr)');
  assert.doesNotMatch(layer, /:root|(^|[\s,}])(html|body)\s*[{,]/, 'no toca :root, html ni body');
});

test('rediseño: todas las variables llevan prefijo propio y ninguna existía antes', () => {
  const declared = [...layer.matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1]);
  const used = [...layer.matchAll(/var\((--[\w-]+)/g)].map(match => match[1]);
  assert.deepEqual([...new Set(used.filter(name => !declared.includes(name)))], [], 'no usa variables de otra capa ni sin declarar');
  assert.ok(declared.length >= 40, 'declara la paleta, la escala y la forma');
  assert.deepEqual(declared.filter(name => !name.startsWith('--fmr-')), []);
  const earlier = [...walk('apps/web/src'), ...walk('apps/shared-ui')]
    .filter(path => /--fmr-/.test(readFileSync(path, 'utf8')));
  assert.deepEqual(earlier, [], 'nadie fuera de una carpeta rediseno usa --fmr-*');
});

test('rediseño: la paleta es la de la maqueta aprobada y coincide con la guía de marca', () => {
  // Colores de la guía de marca (apps/web/public/brand/README.md).
  const marca = { '--fm-naranja': '#ff782d', '--fm-brasa': '#b8420a', '--fm-corteza': '#4b2417', '--fm-noche': '#202c3d', '--fm-crema': '#fdf6ee',
    '--fm-lago': '#1b3a52', '--fm-pino': '#1d6b57', '--fm-sol': '#ffc94d', '--fm-sendero': '#d9a66b' };
  const guide = name => marca[name];
  for (const [mine, theirs] of [['--fmr-naranja', '--fm-naranja'], ['--fmr-brasa', '--fm-brasa'], ['--fmr-corteza', '--fm-corteza'],
    ['--fmr-noche', '--fm-noche'], ['--fmr-crema', '--fm-crema'], ['--fmr-lago', '--fm-lago'], ['--fmr-pino', '--fm-pino'],
    ['--fmr-sol', '--fm-sol'], ['--fmr-sendero', '--fm-sendero']])
    assert.equal(hex(mine), guide(theirs), `${mine} debe valer ${theirs}`);
  assert.equal(hex('--fmr-linea'), '#e6d9c8');
  assert.equal(hex('--fmr-error'), '#a8261b');
  assert.deepEqual([value('--fmr-r-sm'), value('--fmr-r-md'), value('--fmr-r-lg')], ['10px', '14px', '20px']);
});

test('rediseño: los textos y los estados se leen sobre blanco y sobre crema', () => {
  for (const surface of ['#ffffff', hex('--fmr-crema')]) {
    for (const name of ['--fmr-brasa', '--fmr-txt-2', '--fmr-txt-3', '--fmr-aviso', '--fmr-error', '--fmr-pino', '--fmr-lago', '--fmr-noche'])
      assert.ok(contrast(hex(name), surface) >= 4.5, `${name} sobre ${surface}: ${contrast(hex(name), surface).toFixed(2)}`);
  }
  // Borde de campos, casillas, desplegables y tarjetas: un componente se distingue con 3:1 (WCAG 1.4.11).
  for (const surface of ['#ffffff', hex('--fmr-crema'), hex('--fmr-hundido'), hex('--fmr-hundido-2')])
    assert.ok(contrast(hex('--fmr-linea-fuerte'), surface) >= 3, `borde de controles sobre ${surface}: ${contrast(hex('--fmr-linea-fuerte'), surface).toFixed(2)}`);
  assert.ok(contrast('#ffffff', hex('--fmr-brasa')) >= 4.5, 'texto blanco sobre el botón primario');
  assert.ok(contrast(hex('--fmr-crema'), hex('--fmr-lago')) >= 4.5, 'texto crema sobre el menú');
});

test('rediseño: el foco se ve en claro, sobre el lago y con colores forzados', () => {
  for (const surface of ['#ffffff', hex('--fmr-crema'), hex('--fmr-hundido')])
    assert.ok(contrast(hex('--fmr-foco-color'), surface) >= 3, `aro de foco sobre ${surface}`);
  assert.ok(contrast(hex('--fmr-foco-color-oscuro'), hex('--fmr-lago')) >= 3, 'aro de foco sobre el lago');
  assert.match(plain, /\.fmr :focus-visible\s*\{[^}]*outline:\s*2px solid transparent/, 'el contorno transparente se vuelve visible con colores forzados');
  assert.match(plain, /\.fmr \.fmr-oscuro :focus-visible\s*\{[^}]*--fmr-foco-color-oscuro/, 'las superficies oscuras usan el aro sol');
  assert.doesNotMatch(layer, /outline:\s*(none|0)\b/, 'nunca se apaga el contorno');
  assert.doesNotMatch(layer, /(^|\})\s*\.fmr[^{]*:focus-visible\s*\{[^}]*border-radius/, 'el foco no le cambia la forma a un control redondo');
});

test('rediseño: los títulos usan Bricolage Grotesque servida por la app, con su licencia', () => {
  assert.match(value('--fmr-f-titulo') ?? '', /^'Bricolage Grotesque', 'Nunito'/);
  assert.match(value('--fmr-f-texto') ?? '', /^'Nunito'/);
  const face = css.match(/@font-face\s*\{[^}]*Bricolage Grotesque[^}]*\}/)?.[0] ?? '';
  const url = face.match(/url\('([^']+)'\)/)?.[1];
  assert.ok(url?.startsWith('/fonts/'), 'la fuente se sirve desde /fonts/');
  assert.match(face, /font-display:\s*swap/);
  assert.ok(existsSync(join('apps/web/public', url)), `${url} existe`);
  assert.ok(existsSync('apps/web/public/fonts/OFL-Bricolage-Grotesque.txt'), 'la licencia acompaña a la fuente');
});

test('rediseño: las escenas de Foxy que usa la maqueta existen en la app', () => {
  const { rediseñoFoxy } = loadTsModule('apps/shared-ui/rediseno/assets.ts');
  assert.deepEqual(Object.keys(rediseñoFoxy).sort(), ['celu', 'exito', 'libros', 'pensando', 'pizarron', 'puf', 'sillon', 'warm']);
  for (const [name, asset] of Object.entries(rediseñoFoxy)) {
    assert.match(asset.src, /^\/rediseno\/foxy-[a-z]+\.webp$/, name);
    assert.ok(existsSync(join('apps/web/public', asset.src)), `${asset.src} existe`);
    assert.ok(asset.width > 0 && asset.height > 0, `${name} declara su tamaño para no mover la página al cargar`);
    assert.deepEqual(readFileSync(join('apps/web/public', asset.src)), readFileSync(join('design/foxmind-rediseno/assets/img', asset.src.split('/').pop())), `${name} es la imagen de la maqueta`);
  }
});
