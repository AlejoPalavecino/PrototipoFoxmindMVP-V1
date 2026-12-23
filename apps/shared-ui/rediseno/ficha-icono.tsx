import { FoxmindIcon } from '../FoxmindIcon';
import type { IconKey } from '../foxmind-assets';

/** Los colores de una ficha: fondo suave y trazo con contraste, todos de la marca. */
export type TonoIcono = 'brasa' | 'lago' | 'pino' | 'sol' | 'corteza' | 'cielo';

/** Cuadrito de color con un ícono: identifica una herramienta en el menú y en la bienvenida. Es decorativo; el nombre va al lado. */
export function FichaIcono({ icono, tono = 'brasa' }: { icono: IconKey; tono?: TonoIcono }) {
  return <span className="fmr-ficha-ic" data-tono={tono} aria-hidden="true"><FoxmindIcon name={icono} /></span>;
}
