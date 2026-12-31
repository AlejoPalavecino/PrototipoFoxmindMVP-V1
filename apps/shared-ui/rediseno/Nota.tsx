import type { ReactNode, Ref } from 'react';

export type TonoNota = 'info' | 'ok' | 'aviso' | 'error' | 'neutro';

/**
 * Aviso en línea del rediseño (no es el toast: ése es `Aviso`). El error se anuncia como alerta y el resto como estado;
 * `rol` permite conservar el rol de un sitio que ya tenía otro, o quitarlo con `null`.
 */
export function Nota({ tono = 'info', titulo, children, className, como = 'p', rol, ref, tabIndex, id }: {
  tono?: TonoNota;
  titulo?: ReactNode;
  children?: ReactNode;
  className?: string;
  como?: 'p' | 'div';
  /** Para unirlo con `aria-describedby` al campo que explica. */
  id?: string;
  rol?: 'alert' | 'status' | 'note' | null;
  /** Para llevar el foco al aviso (con `tabIndex={-1}`) cuando aparece un error. */
  ref?: Ref<HTMLElement>;
  tabIndex?: number;
}) {
  const Elemento = como;
  const rolFinal = rol === undefined ? (tono === 'error' ? 'alert' : 'status') : rol ?? undefined;
  return (
    <Elemento className={className ? `fmr-nota ${className}` : 'fmr-nota'} data-tono={tono} role={rolFinal} id={id} ref={ref as Ref<never>} tabIndex={tabIndex}>
      {titulo ? <strong>{titulo}</strong> : null}
      {children}
    </Elemento>
  );
}
