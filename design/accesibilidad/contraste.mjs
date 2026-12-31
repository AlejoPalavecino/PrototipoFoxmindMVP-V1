// Calcula el contraste (WCAG 2.x) de cada par de colores que usa la maqueta, con los valores de fábrica y con contraste alto.
// Lee los valores de css/tokens.css, así la tabla no se desactualiza. Uso: node design/accesibilidad/contraste.mjs [--md]
import fs from 'node:fs';
const css = fs.readFileSync(new URL('./css/tokens.css', import.meta.url), 'utf8');
const bloque = (selector) => { const i = css.indexOf(selector + ' {'); if (i < 0) throw new Error('No está ' + selector); return css.slice(css.indexOf('{', i) + 1, css.indexOf('\n}', i)); };
const leer = (txt) => Object.fromEntries([...txt.matchAll(/(--fmr-[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const base = leer(bloque('.fmr')), alto = { ...base, ...leer(bloque('html[data-fm-contrast="high"] .fmr')) };
const resolver = (tema, v) => { let x = v.startsWith('--') ? tema[v] : v, n = 0; while (/^var\(/.test(x) && n++ < 8) x = tema[x.slice(4, -1).trim()]; if (!/^#[0-9a-f]{6}$/i.test(x)) throw new Error(`${v} no es un color liso: ${x}`); return x.toUpperCase(); };
const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const razon = (a, b) => { const [h, l] = [lum(a), lum(b)].sort((x, y) => y - x); return (h + 0.05) / (l + 0.05); };
const T = 7, B = 3; // piso con contraste alto: texto 7:1, bordes y piezas sin texto 3:1
const PARES = [
  ['Texto principal sobre el fondo de la página', '--fmr-txt', '--fmr-fondo', T],
  ['Texto principal sobre una tarjeta', '--fmr-txt', '--fmr-sup', T],
  ['Texto principal sobre un pozo o un renglón', '--fmr-txt', '--fmr-hundido', T],
  ['Texto secundario sobre el fondo de la página', '--fmr-txt-2', '--fmr-fondo', T],
  ['Texto secundario sobre una tarjeta', '--fmr-txt-2', '--fmr-sup', T],
  ['Texto secundario sobre un pozo o un renglón', '--fmr-txt-2', '--fmr-hundido', T],
  ['Texto secundario sobre el riel de una barra', '--fmr-txt-2', '--fmr-hundido-2', T],
  ['Texto de ejemplo de un campo', '--fmr-txt-3', '--fmr-sup', T],
  ['Texto de un botón deshabilitado', '--fmr-txt-3', '--fmr-hundido', T],
  ['Enlace sobre una tarjeta', '--fmr-brasa', '--fmr-sup', T],
  ['Enlace sobre el fondo de la página', '--fmr-brasa', '--fmr-fondo', T],
  ['Enlace sobre un pozo', '--fmr-brasa', '--fmr-hundido', T],
  ['Fecha cercana (brasa sobre naranja suave)', '--fmr-brasa', '--fmr-naranja-suave', T],
  ['Botón primario: texto sobre brasa', '--fmr-sobre-primario', '--fmr-brasa', T],
  ['Botón primario al pasar el cursor', '--fmr-sobre-primario', '--fmr-brasa-hover', T],
  ['Estado correcto: texto sobre su fondo', '--fmr-ok', '--fmr-ok-suave', T],
  ['Estado de aviso: texto sobre su fondo', '--fmr-aviso', '--fmr-aviso-suave', T],
  ['Estado de error: texto sobre su fondo', '--fmr-error', '--fmr-error-suave', T],
  ['Estado informativo: texto sobre su fondo', '--fmr-info', '--fmr-info-suave', T],
  ['Texto de un aviso correcto', '--fmr-txt', '--fmr-ok-suave', T],
  ['Texto de un aviso de atención', '--fmr-txt', '--fmr-aviso-suave', T],
  ['Texto de un aviso de error', '--fmr-txt', '--fmr-error-suave', T],
  ['Texto de un evento o aviso informativo', '--fmr-txt', '--fmr-info-suave', T],
  ['Detalle de un evento (secundario sobre info)', '--fmr-txt-2', '--fmr-info-suave', T],
  ['Oración que suena en «Escuchar»', '--fmr-txt', '--fmr-resalte', T],
  ['Opción elegida en el panel (normal: naranja suave)', '--fmr-txt', '--fmr-naranja-suave', T],
  ['Menú: ítem', '--fmr-nav-txt', '--fmr-nav-fondo', T],
  ['Menú: rótulo y detalle', '--fmr-nav-txt-2', '--fmr-nav-fondo', T],
  ['Menú: ítem actual y «Accesibilidad»', '--fmr-nav-txt-fuerte', '--fmr-nav-fondo', T],
  ['Parada actual y contador (noche sobre sol)', '--fmr-noche', '--fmr-sol', T],
  ['Mensaje propio y cabecera del aula (blanco sobre lago)', '#FFFFFF', '--fmr-lago', T],
  ['Día elegido y opción activa (blanco sobre noche)', '#FFFFFF', '--fmr-noche', T],
  ['Velocidad elegida en «Escuchar» (blanco sobre info)', '#FFFFFF', '--fmr-info', T],
  ['Borde de tarjeta sobre el fondo', '--fmr-linea', '--fmr-fondo', B],
  ['Borde de renglón o divisor sobre una tarjeta', '--fmr-linea', '--fmr-sup', B],
  ['Borde de un pozo', '--fmr-linea', '--fmr-hundido', B],
  ['Borde de un campo', '--fmr-linea-fuerte', '--fmr-sup', B],
  ['Borde de un botón secundario', '--fmr-linea-boton', '--fmr-sup', B],
  ['Borde de la opción elegida', '--fmr-brasa', '--fmr-sup', B],
  ['Pestaña actual (trazo de acento)', '--fmr-acento', '--fmr-fondo', B],
  ['Viñeta de una lista (acento sobre tarjeta)', '--fmr-acento', '--fmr-sup', B],
  ['Barra de avance sobre su riel', '--fmr-pino', '--fmr-hundido-2', B],
  ['Borde del menú y de sus piezas', '--fmr-nav-txt-2', '--fmr-nav-fondo', B],
  ['Aro de foco sobre claro', '#0B1D2B', '#FFFFFF', B],
  ['Aro de foco sobre el menú (sol sobre lago)', '--fmr-sol', '--fmr-nav-fondo', B],
];
const filas = PARES.map(([uso, a, b, piso]) => ({ uso, piso, normal: razon(resolver(base, a), resolver(base, b)), alto: razon(resolver(alto, a), resolver(alto, b)), colores: `${resolver(alto, a)} sobre ${resolver(alto, b)}`, coloresNormal: `${resolver(base, a)} sobre ${resolver(base, b)}` }));
const f = (n) => n.toFixed(2).replace('.', ',');
const fallas = filas.filter((x) => x.alto < x.piso);
if (process.argv.includes('--md')) {
  console.log('| Uso | Con contraste alto | Contraste | Piso | De fábrica |'); console.log('| --- | --- | ---: | ---: | ---: |');
  for (const x of filas) console.log(`| ${x.uso} | \`${x.colores}\` | ${f(x.alto)}:1 | ${x.piso}:1 | ${f(x.normal)}:1 |`);
} else for (const x of filas) console.log(`${x.alto < x.piso ? 'FALLA' : 'ok   '} ${f(x.alto).padStart(6)}:1 (piso ${x.piso}, de fábrica ${f(x.normal)})  ${x.uso}  [${x.colores}]`);
const textos = filas.filter((x) => x.piso === T), bordes = filas.filter((x) => x.piso === B);
console.error(`\n${filas.length} pares: ${textos.length} de texto (mínimo ${f(Math.min(...textos.map((x) => x.alto)))}:1) y ${bordes.length} de bordes y piezas (mínimo ${f(Math.min(...bordes.map((x) => x.alto)))}:1). Fallas con contraste alto: ${fallas.length}.`);
console.error(`De fábrica: ${filas.filter((x) => x.piso === T && x.normal < 4.5).length} pares de texto por debajo de 4,5:1 y ${filas.filter((x) => x.piso === B && x.normal < 3).length} de bordes y piezas por debajo de 3:1.`);
if (fallas.length) process.exitCode = 1;
