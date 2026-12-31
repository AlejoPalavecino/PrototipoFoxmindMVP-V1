// Los colores del producto se declaran en tokens.css y las hojas los usan por su variable (odd/tasks/accesibilidad.md).
// Una prueba que necesita el color, por ejemplo para medir contraste, lo lee desde acá.
import { readFileSync } from 'node:fs';

const tokens = readFileSync('apps/shared-ui/rediseno/tokens.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const raiz = tokens.match(/\.fmr \{([\s\S]*?)\n\}/)[1];
const declaradas = new Map([...raiz.matchAll(/(--fmr-[\w-]+):\s*([^;]+);/g)].map(([, nombre, valor]) => [nombre, valor.trim()]));

/** El valor final de una variable de la capa, siguiendo las que apuntan a otra. Falla si no está declarada. */
export function valorDeVariable(nombre) {
  let valor = declaradas.get(nombre);
  for (let paso = 0; paso < 8 && valor !== undefined; paso++) {
    const otra = valor.match(/^var\((--fmr-[\w-]+)\)$/);
    if (!otra) return valor;
    valor = declaradas.get(otra[1]);
  }
  throw new Error(`${nombre} no está declarada en tokens.css`);
}
