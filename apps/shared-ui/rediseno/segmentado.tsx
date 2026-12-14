import type { ReactNode } from 'react';

export type OpcionSegmentada<T extends string | number> = {
  valor: T;
  /** Lo que se ve dentro del botón. */
  contenido: ReactNode;
  disabled?: boolean;
  /** Atributos extra del botón (por ejemplo `data-*`). */
  atributos?: Readonly<Record<`data-${string}`, string>>;
};

/**
 * Grupo de botones donde se elige uno: cada botón lleva `aria-pressed` y el elegido es el de `valor`. Se maneja con Tab,
 * Espacio y Enter, como los botones comunes. La clase la pone quien lo usa, porque cada pantalla dibuja su selector; con
 * `como="nav"` el grupo es una región de navegación con la misma etiqueta.
 */
export function Segmentado<T extends string | number>({ etiqueta, clase, opciones, valor, onElegir, como = 'div', disabled = false }: {
  etiqueta: string;
  clase?: string;
  opciones: readonly OpcionSegmentada<T>[];
  valor: T;
  onElegir: (valor: T) => void;
  como?: 'div' | 'nav';
  disabled?: boolean;
}) {
  const botones = opciones.map(opcion => <button key={opcion.valor} type="button" disabled={disabled || (opcion.disabled ?? false)}
    aria-pressed={opcion.valor === valor} onClick={() => onElegir(opcion.valor)} {...opcion.atributos}>{opcion.contenido}</button>);
  return como === 'nav'
    ? <nav className={clase} aria-label={etiqueta}>{botones}</nav>
    : <div className={clase} role="group" aria-label={etiqueta}>{botones}</div>;
}
