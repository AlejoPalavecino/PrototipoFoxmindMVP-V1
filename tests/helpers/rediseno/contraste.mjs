// Contraste de la capa, tema por tema (odd/tasks/accesibilidad.md, TASK-005). Un tema es un bloque de tokens.css que pisa
// variables de color cuando la persona elige un contraste, o cuando el sistema pide más contraste. Cada tema se mide entero:
// las variables de fábrica más las que pisa.

const sinComentarios = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
const declaraciones = cuerpo => Object.fromEntries([...cuerpo.matchAll(/(--fmr-[\w-]+)\s*:\s*([^;]+);/g)].map(([, nombre, valor]) => [nombre, valor.trim()]));

/** El tema de fábrica y cada tema de contraste declarado: nombre, mínimo para el texto y variables ya combinadas. */
export function temasDeContraste(css) {
  const plano = sinComentarios(css);
  const fabrica = declaraciones(plano.match(/(?:^|\n)\.fmr \{([\s\S]*?)\n\}/)[1]);
  const temas = [{ nombre: 'fábrica', texto: 4.5, variables: fabrica }];
  // Elegido por la persona: .fmr:is([data-fm-contrast="high"] *) { … }
  for (const [, selector, cuerpo] of plano.matchAll(/([^{}]*\[data-fm-contrast="[\w-]+"\][^{}]*)\{([^{}]*)\}/g)) {
    const propias = declaraciones(cuerpo);
    if (!Object.keys(propias).length) continue;
    const valor = selector.match(/\[data-fm-contrast="([\w-]+)"\]/)[1];
    temas.push({ nombre: `contraste ${valor}`, texto: valor === 'high' ? 7 : 4.5, variables: { ...fabrica, ...propias } });
  }
  // Pedido por el sistema: @media (prefers-contrast: more) { … }
  for (const [, medio] of plano.matchAll(/@media[^{]*prefers-contrast:\s*more[^{]*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g))
    for (const [, selector, cuerpo] of medio.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const propias = declaraciones(cuerpo);
      if (!Object.keys(propias).length || /data-fm-contrast="/.test(selector) && !/:not\(/.test(selector)) continue;
      temas.push({ nombre: 'el sistema pide más contraste', texto: 7, variables: { ...fabrica, ...propias } });
    }
  return temas;
}

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contraste = (a, b) => { const [alto, bajo] = [luminancia(a), luminancia(b)].sort((x, y) => y - x); return (alto + 0.05) / (bajo + 0.05); };

// Texto sobre su fondo. El mínimo lo pone el tema: 4,5:1, o 7:1 con contraste alto.
const SUPERFICIES = ['--fmr-sup', '--fmr-crema'];
const TEXTOS = ['--fmr-txt', '--fmr-txt-2', '--fmr-txt-3', '--fmr-brasa', '--fmr-ok', '--fmr-aviso', '--fmr-error', '--fmr-info', '--fmr-pino', '--fmr-lago', '--fmr-noche'];
const TEXTO_SOBRE_COLOR = [['--fmr-txt', '--fmr-resalte'], ['--fmr-txt-sobre', '--fmr-brasa'], ['--fmr-crema', '--fmr-lago'], ['--fmr-nav-txt', '--fmr-lago'], ['--fmr-nav-icono', '--fmr-lago'], ['--fmr-nav-buscar', '--fmr-lago']];
// Lo que no es texto se distingue con 3:1 en cualquier tema (WCAG 1.4.11): bordes de controles y aro de foco.
const NO_TEXTO = [
  ...['--fmr-sup', '--fmr-crema', '--fmr-hundido', '--fmr-hundido-2'].map(fondo => ['--fmr-linea-fuerte', fondo]),
  ...['--fmr-sup', '--fmr-crema', '--fmr-hundido'].map(fondo => ['--fmr-foco-color', fondo]),
  ['--fmr-foco-color-oscuro', '--fmr-lago'],
];

const SUAVES = ['--fmr-hundido', '--fmr-naranja-suave', '--fmr-ok-suave', '--fmr-error-suave', '--fmr-info-suave', '--fmr-aviso-suave'];

/** Los pares de un tema que no llegan a su mínimo. Una variable que no termina en un color se informa: no se puede medir. */
export function fallasDeContraste({ nombre, texto, variables }) {
  const color = variable => {
    let valor = variables[variable];
    for (let paso = 0; paso < 8 && valor; paso++) {
      const otra = valor.match(/^var\((--fmr-[\w-]+)\)$/);
      if (!otra) break;
      valor = variables[otra[1]];
    }
    return /^#[0-9a-f]{6}$/i.test(valor ?? '') ? valor : null;
  };
  // Con contraste alto, el texto también llega sobre los fondos suaves y los bordes de las tarjetas se distinguen.
  const suaves = texto >= 7 ? [...SUAVES.flatMap(fondo => ['--fmr-txt', '--fmr-txt-2', '--fmr-txt-3', '--fmr-brasa'].map(tinta => [tinta, fondo, texto])),
    ...['--fmr-linea', '--fmr-linea-boton'].flatMap(tinta => [...SUPERFICIES, '--fmr-hundido'].map(fondo => [tinta, fondo, 3]))]
    // De fábrica, los textos comunes también caen sobre tarjetas hundidas y fondos suaves.
    : [...SUAVES, '--fmr-hundido-2'].flatMap(fondo => ['--fmr-txt', '--fmr-txt-2', '--fmr-txt-3'].map(tinta => [tinta, fondo, texto]));
  const pares = [...suaves, ...SUPERFICIES.flatMap(fondo => TEXTOS.map(tinta => [tinta, fondo, texto])), ...TEXTO_SOBRE_COLOR.map(par => [...par, texto]), ...NO_TEXTO.map(par => [...par, 3])];
  return pares.flatMap(([tinta, fondo, minimo]) => {
    const [a, b] = [color(tinta), color(fondo)];
    if (!a || !b) return [`${nombre}: ${a ? fondo : tinta} no es un color de seis cifras`];
    const medido = contraste(a, b);
    return medido >= minimo ? [] : [`${nombre}: ${tinta} sobre ${fondo} da ${medido.toFixed(2)}:1 y necesita ${minimo}:1`];
  });
}
