'use client';
import { useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { FoxmindIcon } from '../FoxmindIcon';

type AspectoBoton = { variante?: 'primario' | 'oscuro' | 'peligro' | 'plano'; tamano?: 'ch' | 'gr'; ancho?: boolean };

/** Clases del botón, para que un enlace de navegación se vea igual que un botón sin dejar de ser un enlace. */
export function claseBoton({ variante, tamano, ancho }: AspectoBoton = {}) {
  return ['fmr-btn', variante && `fmr-btn-${variante}`, tamano && `fmr-btn-${tamano}`, ancho && 'fmr-btn-ancho'].filter(Boolean).join(' ');
}

/** Botón del rediseño. Es `type="button"` salvo que se pida otra cosa; `ocupado` lo bloquea y lo anuncia. */
export function Boton({ variante, tamano, ancho, ocupado = false, type = 'button', disabled, className, children, ...resto }: AspectoBoton & {
  ocupado?: boolean; children: ReactNode; ref?: Ref<HTMLButtonElement>;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const clase = claseBoton({ variante, tamano, ancho });
  return <button {...resto} type={type} className={className ? `${clase} ${className}` : clase} disabled={disabled || ocupado} aria-busy={ocupado || undefined}>{children}</button>;
}

/** Campo de texto con su etiqueta, su ayuda y su error enlazados. Con `password`, suma el botón para mostrarla. */
export function Campo({ id, label, ayuda, error, anunciar = false, password = false, type = 'text', ...input }: {
  id: string; label: string; ayuda?: ReactNode; error?: string; password?: boolean;
  /** El error se dice en el momento. Hace falta cuando aparece y el foco no va al campo. */ anunciar?: boolean;
  /** React 19 lo pasa como una prop más: llega al campo junto con el resto. */
  ref?: Ref<HTMLInputElement>;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>) {
  const [visible, setVisible] = useState(false);
  // Un error que se muestra fuera del campo (el aviso de acceso) lo marca con `aria-invalid` y lo nombra con `aria-describedby`.
  const { 'aria-describedby': externa, 'aria-invalid': invalido, ...resto } = input;
  const descripcion = [ayuda && `${id}-ayuda`, error && `${id}-error`, externa].filter(Boolean).join(' ') || undefined;
  const control = <input {...resto} id={id} className="fmr-entrada" type={password ? (visible ? 'text' : 'password') : type}
    data-password-field={password || undefined} aria-invalid={error || invalido === true || invalido === 'true' ? true : undefined} aria-describedby={descripcion} />;
  return (
    <div className="fmr-campo">
      <label htmlFor={id}>{label}</label>
      {password ? (
        <div className="fmr-con-boton">
          {control}
          <button type="button" className="fmr-icono" aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`} aria-pressed={visible} aria-controls={id}
            onClick={() => setVisible(actual => !actual)}><FoxmindIcon name={visible ? 'eye-off' : 'eye'} /></button>
        </div>
      ) : control}
      {ayuda && <p className="fmr-ayuda" id={`${id}-ayuda`}>{ayuda}</p>}
      {error && <p className="fmr-falla" id={`${id}-error`} role={anunciar ? 'alert' : undefined}>{error}</p>}
    </div>
  );
}

/** Interruptor: una casilla nativa dibujada como llave, para algo que se prende o se apaga. Toda la fila responde. */
export function Interruptor({ titulo, desc, ...input }: { titulo: ReactNode; desc?: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'className'>) {
  return <label className="fmr-inter"><span><strong>{titulo}</strong>{desc && <small>{desc}</small>}</span>
    <input {...input} type="checkbox" role="switch" /><span className="fmr-inter-llave" aria-hidden="true" /></label>;
}

/** El tilde que aparece en la tarjeta elegida, como la maqueta (`.opcion-ok`). */
export function TildeOpcion() {
  return <span className="fmr-opcion-ok" aria-hidden="true"><FoxmindIcon name="check" /></span>;
}

export type TarjetaOpcion = { value: string; titulo: string; desc?: string; icono?: ReactNode };

/**
 * Elección entre pocas opciones grandes (por ejemplo el rol). Son opciones nativas: flechas, Espacio y lector de pantalla funcionan solos.
 * Cada opción se llama por su título y lleva la descripción aparte, para que el nombre sea corto. Sin `value` elegido no marca ninguna.
 */
export function TarjetasOpcion({ id, name, label, options, value, onChange, disabled, ayuda, error }: {
  id?: string; name: string; label: string; options: readonly TarjetaOpcion[]; value: string; onChange: (value: string) => void; disabled?: boolean; ayuda?: ReactNode;
  /** Falta elegir o no vale: marca el grupo y lo une al texto. */
  error?: string;
}) {
  const propio = useId(), base = id ?? propio;
  const descripcion = [ayuda && `${base}-ayuda`, error && `${base}-error`].filter(Boolean).join(' ') || undefined;
  // `aria-invalid` vale en un grupo de opciones, no en un grupo a secas: el rol sólo cambia mientras hay un error.
  return (
    <fieldset className="fmr-tarjetas" disabled={disabled} role={error ? 'radiogroup' : undefined} aria-invalid={error ? true : undefined} aria-describedby={descripcion}>
      <legend>{label}</legend>
      <div>
        {options.map(option => (
          <label key={option.value} className="fmr-opcion">
            <input type="radio" id={`${base}-${option.value}`} aria-label={option.titulo} aria-describedby={option.desc ? `${base}-${option.value}-desc` : undefined}
              name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.icono && <span className="fmr-opcion-ic" aria-hidden="true">{option.icono}</span>}
            <span><strong>{option.titulo}</strong>{option.desc && <small id={`${base}-${option.value}-desc`}>{option.desc}</small>}</span>
            <TildeOpcion />
          </label>
        ))}
      </div>
      {ayuda && <p className="fmr-ayuda" id={`${base}-ayuda`}>{ayuda}</p>}
      {error && <p className="fmr-falla" id={`${base}-error`} role="alert">{error}</p>}
    </fieldset>
  );
}
