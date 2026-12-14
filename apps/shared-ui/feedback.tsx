'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { openDialog } from './dialog-focus';
import { FoxmindIcon } from './FoxmindIcon';
import { Nota } from './rediseno/Nota';

/** Envoltorio de `Nota`: error -> tono error (alerta); el resto -> tono aviso, el color cálido del aviso heredado. */
export function Notice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return <Nota como="div" tono={error ? 'error' : 'aviso'}>{children}</Nota>;
}
export function Dialog({
  title,
  children,
  onClose,
  className = '',
  label,
  labeledClose,
  captureEscape = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
  label?: string;
  labeledClose?: boolean;
  captureEscape?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    titleId = useId();
  useEffect(() => {
    return openDialog(ref.current!);
  }, []);
  return (
    <dialog
      className={`fmr-h-dialog ${className}`}
      ref={ref}
      aria-labelledby={titleId}
      aria-label={label}
      onKeyDown={captureEscape ? event => {
        if (event.key !== 'Escape' || event.target instanceof Element && event.target.closest('dialog') !== event.currentTarget) return;
        // A managed dialog can show a second step without leaving the native top layer.
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) onClose();
      } : undefined}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          aria-label="Cerrar diálogo"
          className={labeledClose ? 'fmr-h-close fm-dialog-close-label' : 'fmr-h-close'}
          onClick={onClose}
        >
          <FoxmindIcon name="close" />
          {labeledClose && <span>Cerrar</span>}
        </button>
      </header>
      <div className="brujula-dialog-body">{children}</div>
    </dialog>
  );
}
