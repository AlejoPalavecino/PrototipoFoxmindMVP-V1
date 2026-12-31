'use client';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { openDialog } from '../dialog-focus';
import { FoxmindIcon } from '../FoxmindIcon';
import { rediseñoFoxy, type RediseñoFoxyKey } from './assets';
import { useAnfitrionAvisos } from './Avisos';
import type { IconKey } from '../foxmind-assets';
import { FichaIcono, type TonoIcono } from './ficha-icono';
import { buscarPorLetra, moverIndice } from './teclado';

type PropsCapa = { titulo: string; sub?: string; children: ReactNode; pie?: ReactNode; onClose: () => void;
  /** En `false`, un clic en el fondo no la cierra: para un formulario que se puede perder a medio editar. */
  cerrarAfuera?: boolean };
type PropsDialogo = PropsCapa & { /** Más ancho, para formularios con dos columnas, como la ventana de una herramienta. */ ancho?: boolean;
  /** El más grande (1080 × 760): para leer un resultado en grande o ver las hojas de un PDF. */ muy?: boolean;
  /** Clase propia de la ventana (tamaño o forma): suma a la base, no la reemplaza. */ clase?: string;
  /** Una decisión corta: centrada, con una escena de Foxy arriba. */ alerta?: RediseñoFoxyKey };

/** Panel lateral: para trabajar sin perder de vista la pantalla de atrás. */
export function Panel({ clase, ...props }: PropsCapa & { /** Clase propia: suma a la base. */ clase?: string }) {
  return <Capa {...props} clase={clase ? `fmr-panel ${clase}` : 'fmr-panel'} cerrar="Cerrar panel" />;
}
/** Diálogo centrado: para una decisión o un formulario corto. */
export function Dialogo({ ancho, muy, clase, alerta, ...props }: PropsDialogo) {
  const tamano = muy ? 'fmr-dialogo-muy' : ancho && 'fmr-dialogo-ancho';
  return <Capa {...props} clase={['fmr-dialogo', tamano, alerta && 'fmr-dialogo-alerta', clase].filter(Boolean).join(' ')} foxy={alerta} cerrar="Cerrar" />;
}

/** Capa modal sobre el diálogo nativo: el navegador atrapa el foco, cierra con Escape y `openDialog` devuelve el foco. */
function Capa({ titulo, sub, children, pie, onClose, clase, cerrar, foxy, cerrarAfuera = true }: PropsCapa & { clase: string; cerrar: string; foxy?: RediseñoFoxyKey }) {
  const escena = foxy && rediseñoFoxy[foxy];
  const ref = useRef<HTMLDialogElement>(null), tituloId = useId(), recibirAvisos = useAnfitrionAvisos();
  useEffect(() => openDialog(ref.current!), []);
  useEffect(() => recibirAvisos?.(ref.current!), [recibirAvisos]);
  return (
    <dialog ref={ref} className={clase} aria-labelledby={tituloId}
      onCancel={event => { if (event.target !== event.currentTarget) return; event.preventDefault(); onClose(); }}
      onMouseDown={event => { if (cerrarAfuera && event.target === event.currentTarget) onClose(); }}>
      <div className="fmr-capa-caja">
        <header>
          <div>{escena && <img src={escena.src} width={escena.width} height={escena.height} alt="" />}<h2 id={tituloId}>{titulo}</h2>{sub && <p>{sub}</p>}</div>
          <button type="button" className="fmr-icono" aria-label={cerrar} onClick={onClose}><FoxmindIcon name="close" /></button>
        </header>
        <div className="fmr-capa-cuerpo">{children}</div>
        {pie && <footer>{pie}</footer>}
      </div>
    </dialog>
  );
}

/** Cierra una capa propia cuando se hace clic fuera de ella. */
function useCierreExterno(abierto: boolean, cerrar: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const mirar = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node)) cerrar(); };
    document.addEventListener('mousedown', mirar);
    return () => document.removeEventListener('mousedown', mirar);
  }, [abierto, cerrar]);
  return ref;
}

/** `grupo` junta las opciones seguidas que lo comparten bajo un título, como las herramientas del chat. */
export type MenuItem = {
  id: string; label: string; desc?: string; peligro?: boolean; grupo?: string; onSelect: () => void;
  /** Ficha con ícono y color antes del texto (las herramientas del chat). */
  icono?: IconKey; tono?: TonoIcono;
};

/**
 * Menú de acciones. Se dibuja junto a su botón, no en `body`: así conserva las variables y el foco de la capa.
 * Con `clase`, el botón muestra su texto (por ejemplo, «Herramientas») en lugar de ser sólo un ícono.
 */
export function Menu({ label, items, children, clase }: { label: string; items: readonly MenuItem[]; children: ReactNode; clase?: string }) {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null), lista = useRef<HTMLDivElement>(null);
  const raiz = useCierreExterno(abierto, () => setAbierto(false));
  const enfocar = (indice: number) => lista.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')[indice]?.focus();
  useEffect(() => { if (abierto) lista.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus(); }, [abierto]);
  const cerrar = () => { setAbierto(false); boton.current?.focus(); };
  function alTeclear(event: KeyboardEvent<HTMLDivElement>) {
    const actual = [...event.currentTarget.querySelectorAll('[role="menuitem"]')].indexOf(document.activeElement as Element);
    if (event.key === 'Escape') { event.stopPropagation(); return cerrar(); }
    if (event.key === 'Tab') return setAbierto(false);
    const destino = moverIndice(actual, items.length, event.key) ?? (event.key.length === 1 ? buscarPorLetra(items.map(item => item.label), event.key, actual) : null);
    if (destino === null) return;
    event.preventDefault();
    enfocar(destino);
  }
  return (
    <div className="fmr-menu" ref={raiz}>
      <button ref={boton} type="button" className={clase ?? 'fmr-icono'} aria-haspopup="menu" aria-expanded={abierto} aria-label={clase ? undefined : label} onClick={() => setAbierto(!abierto)}
        onKeyDown={event => { if (event.key === 'ArrowDown' && !abierto) { event.preventDefault(); setAbierto(true); } }}>{children}</button>
      {abierto && (
        <div ref={lista} className="fmr-menu-lista" role="menu" aria-label={label} onKeyDown={alTeclear}>
          {gruposMenu(items).map(({ grupo, items: opciones }) => {
            const botones = opciones.map(item => (
              <button key={item.id} type="button" role="menuitem" tabIndex={-1}
                className={[item.peligro && 'fmr-peligro', item.icono && 'fmr-menu-con-ficha'].filter(Boolean).join(' ') || undefined} onClick={() => { cerrar(); item.onSelect(); }}>
                {item.icono ? <><FichaIcono icono={item.icono} tono={item.tono} /><span><strong>{item.label}</strong>{item.desc && <small>{item.desc}</small>}</span></>
                  : <><strong>{item.label}</strong>{item.desc && <small>{item.desc}</small>}</>}
              </button>
            ));
            return grupo ? <div key={`g-${opciones[0].id}`} role="group" aria-label={grupo}><span className="fmr-menu-grupo" aria-hidden="true">{grupo}</span>{botones}</div> : botones;
          })}
        </div>
      )}
    </div>
  );
}

/** Corta las opciones en tramos seguidos con el mismo grupo. Sin grupo, un solo tramo sin título. */
export function gruposMenu(items: readonly MenuItem[]) {
  const tramos: { grupo?: string; items: MenuItem[] }[] = [];
  for (const item of items) {
    const ultimo = tramos.at(-1);
    if (ultimo && ultimo.grupo === item.grupo) ultimo.items.push(item); else tramos.push({ grupo: item.grupo, items: [item] });
  }
  return tramos;
}

export type EstadoDesplegable = { abierto: boolean; activo: number };
/** Qué hace una tecla en el desplegable. `null`: no es del desplegable. `elegir`: confirma esa opción. `seguir`: no frena la tecla. */
export function teclaDesplegable(estado: EstadoDesplegable, tecla: string, etiquetas: readonly string[]): (EstadoDesplegable & { elegir?: number; seguir?: boolean }) | null {
  if (!estado.abierto) return ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(tecla) ? { ...estado, abierto: true } : null;
  if (tecla === 'Escape') return { ...estado, abierto: false };
  if (tecla === 'Tab') return { ...estado, abierto: false, seguir: true };
  if (tecla === 'Enter' || tecla === ' ') return { ...estado, abierto: false, elegir: estado.activo };
  const destino = moverIndice(estado.activo, etiquetas.length, tecla, { ciclico: false }) ?? (tecla.length === 1 ? buscarPorLetra(etiquetas, tecla, estado.activo) : null);
  return destino === null ? null : { abierto: true, activo: destino };
}

export type Opcion = { value: string; label: string; sub?: string };

/**
 * Desplegable propio (no el control nativo). El foco se queda en el botón y la opción activa se anuncia con aria-activedescendant.
 * `botonId` deja que un `<label htmlFor>` visible lo nombre; `invalido` y `describedBy` marcan un error del campo.
 */
export function Desplegable({ id, label, name, options, value, onChange, botonId, disabled, invalido, describedBy, compacto, ancho, icono }: {
  id: string; label: string; name?: string; options: readonly Opcion[]; value: string; onChange: (value: string) => void;
  botonId?: string; disabled?: boolean; invalido?: boolean; describedBy?: string;
  /** Píldora baja, para filtrar una lista. `icono` va antes del texto (por ejemplo, el embudo). */ compacto?: boolean; icono?: ReactNode;
  /** Ocupa todo el ancho, como un campo de formulario. */ ancho?: boolean;
}) {
  const elegido = Math.max(0, options.findIndex(option => option.value === value));
  const [estado, setEstado] = useState<EstadoDesplegable>({ abierto: false, activo: elegido });
  const [arriba, setArriba] = useState(false);
  const raiz = useCierreExterno(estado.abierto, () => setEstado(actual => ({ ...actual, abierto: false })));
  const abrir = () => {
    const caja = raiz.current!.getBoundingClientRect(); // si abajo no entra y arriba hay más lugar, se abre hacia arriba
    setArriba(innerHeight - caja.bottom < Math.min(280, options.length * 44 + 12) && caja.top > innerHeight - caja.bottom);
    setEstado({ abierto: true, activo: elegido });
  };
  function alTeclear(event: KeyboardEvent<HTMLButtonElement>) {
    const siguiente = teclaDesplegable(estado, event.key, options.map(option => option.label));
    if (!siguiente) return;
    if (!siguiente.seguir) event.preventDefault();
    if (event.key === 'Escape') event.stopPropagation(); // no cierra también el panel o el diálogo que lo contiene
    if (!estado.abierto) return abrir();
    setEstado({ abierto: siguiente.abierto, activo: siguiente.activo });
    if (siguiente.elegir !== undefined) onChange(options[siguiente.elegir].value);
  }
  useEffect(() => { if (estado.abierto) document.getElementById(`${id}-op-${estado.activo}`)?.scrollIntoView({ block: 'nearest' }); }, [estado, id]);
  return (
    <div className={['fmr-sel', compacto && 'fmr-sel-compacto', ancho && 'fmr-sel-ancho'].filter(Boolean).join(' ')} ref={raiz}>
      {name && <input type="hidden" name={name} value={options[elegido].value} />}
      <button type="button" id={botonId} disabled={disabled} aria-invalid={invalido || undefined} aria-describedby={describedBy}
        role="combobox" aria-haspopup="listbox" aria-expanded={estado.abierto} aria-controls={`${id}-lista`} aria-label={label}
        aria-activedescendant={estado.abierto ? `${id}-op-${estado.activo}` : undefined} onClick={() => (estado.abierto ? setEstado({ ...estado, abierto: false }) : abrir())} onKeyDown={alTeclear}
        onKeyUp={event => { if (event.key === ' ') event.preventDefault(); /* si no, al soltar Espacio el botón recibe un clic y deshace lo que hizo la tecla */ }}>
        {icono}<span>{options[elegido].label}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {estado.abierto && (
        <ul id={`${id}-lista`} className={arriba ? 'fmr-sel-lista fmr-sel-arriba' : 'fmr-sel-lista'} role="listbox" aria-label={label}>
          {options.map((option, indice) => (
            <li key={option.value} id={`${id}-op-${indice}`} role="option" aria-selected={indice === elegido} className={indice === estado.activo ? 'fmr-sel-op fmr-activa' : 'fmr-sel-op'}
              onMouseEnter={() => setEstado({ abierto: true, activo: indice })} onMouseDown={event => event.preventDefault()}
              onClick={() => { setEstado({ abierto: false, activo: indice }); onChange(option.value); }}>
              <span>{option.label}</span>{option.sub && <small>{option.sub}</small>}<FoxmindIcon name="check" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
