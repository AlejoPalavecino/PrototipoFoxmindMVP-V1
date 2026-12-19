import type { InputHTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { rediseñoFoxy, type RediseñoFoxyKey } from './assets';
import { moverIndice } from './teclado';
import { FoxmindIcon } from '../FoxmindIcon';
import type { IconKey } from '../foxmind-assets';

/** Casilla u opción dibujada sobre un control nativo: el teclado y el lector de pantalla son los del navegador. */
export function Marca({ radio = false, children, ...input }: { radio?: boolean; children: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return (
    <label className={radio ? 'fmr-marca fmr-marca-radio' : 'fmr-marca'}>
      <input {...input} type={radio ? 'radio' : 'checkbox'} />
      <span className="fmr-marca-caja" aria-hidden="true">{!radio && <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}</span>
      <span>{children}</span>
    </label>
  );
}

export type Pestana = { id: string; label: ReactNode };

/**
 * Pestañas con activación automática: las flechas, Inicio y Fin mueven el foco y eligen. Sólo la activa recibe el Tab.
 * Por defecto van subrayadas, como las secciones de la maqueta; `selector` las dibuja como píldora (Mes/Semana/Día).
 */
export function Pestanas({ id, label, tabs, value, onChange, selector }: {
  id: string; label: string; tabs: readonly Pestana[]; value: string; onChange: (id: string) => void; selector?: boolean;
}) {
  function alTeclear(event: KeyboardEvent<HTMLDivElement>) {
    const destino = moverIndice(tabs.findIndex(tab => tab.id === value), tabs.length, event.key);
    if (destino === null) return;
    event.preventDefault();
    onChange(tabs[destino].id);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[destino]?.focus();
  }
  return (
    <div className={selector ? 'fmr-pestanas fmr-selector' : 'fmr-pestanas'} role="tablist" aria-label={label} onKeyDown={alTeclear}>
      {tabs.map(tab => (
        <button key={tab.id} type="button" role="tab" id={`${id}-tab-${tab.id}`} aria-controls={`${id}-panel-${tab.id}`}
          aria-selected={tab.id === value} tabIndex={tab.id === value ? 0 : -1} onClick={() => onChange(tab.id)}>{tab.label}</button>
      ))}
    </div>
  );
}

export function PanelPestana({ id, tab, value, children }: { id: string; tab: string; value: string; children: ReactNode }) {
  if (tab !== value) return null;
  return <div role="tabpanel" id={`${id}-panel-${tab}`} aria-labelledby={`${id}-tab-${tab}`} tabIndex={0}>{children}</div>;
}

/** Lista o sección sin contenido: dice qué falta y, si corresponde, ofrece la acción para empezar. */
export function EstadoVacio({ foxy, titulo, children, accion }: { foxy: RediseñoFoxyKey; titulo: string; children?: ReactNode; accion?: ReactNode }) {
  const imagen = rediseñoFoxy[foxy];
  return (
    <div className="fmr-estado">
      <img src={imagen.src} width={imagen.width} height={imagen.height} alt="" />
      <div><h3>{titulo}</h3>{children && <p>{children}</p>}{accion}</div>
    </div>
  );
}

export function EstadoCarga({ texto, filas = 3 }: { texto: string; filas?: number }) {
  return (
    <div className="fmr-carga" role="status">
      <span className="fmr-solo-lector">{texto}</span>
      {Array.from({ length: filas }, (_, fila) => <i key={fila} aria-hidden="true" />)}
    </div>
  );
}

/** Error que ocupa el lugar del contenido. «Reintentar» aparece sólo si reintentar puede servir. */
export function EstadoError({ titulo, children, onReintentar }: { titulo: string; children?: ReactNode; onReintentar?: () => void }) {
  return (
    <div className="fmr-estado fmr-estado-error" role="alert">
      <div><h3>{titulo}</h3>{children && <p>{children}</p>}{onReintentar && <button type="button" className="fmr-enlace" onClick={onReintentar}>Reintentar</button>}</div>
    </div>
  );
}

/** Estados que el diseño original no dibuja (AT-23): plazo cerrado, reentrega, sólo consulta, aula archivada y sin entrega. */
export type EstadoVistaClave = 'cerrado' | 'reentrega' | 'consulta' | 'archivada' | 'sin-entrega';
const iconoEstado: Record<EstadoVistaClave, IconKey> = { cerrado: 'clock', reentrega: 'refresh', consulta: 'lock', archivada: 'lock', 'sin-entrega': 'clock' };

/** Un estado con icono y texto, para leer de un vistazo qué se puede (o no) hacer. «span» sirve dentro de una línea, sin anunciarse. */
export function EstadoVista({ estado, como = 'p', children }: { estado: EstadoVistaClave; como?: 'p' | 'span'; children: ReactNode }) {
  const Elemento = como;
  return <Elemento className="fmr-situacion" data-estado={estado} role={como === 'p' ? 'status' : undefined}><FoxmindIcon name={iconoEstado[estado]} />{children}</Elemento>;
}
