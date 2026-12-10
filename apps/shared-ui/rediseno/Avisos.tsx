'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FoxmindIcon } from '../FoxmindIcon';

export type AvisoDatos = {
  id: string;
  titulo: string;
  texto?: string;
  tipo?: 'ok' | 'info' | 'error';
  /** Por ejemplo «Deshacer»: ejecuta y cierra el aviso. */
  accion?: { label: string; fn: () => void };
  /** Se cerró sin usar la acción (por tiempo o con la cruz): por ejemplo, confirmar lo que «Deshacer» podía revertir. */
  alCerrar?: () => void;
  ms?: number;
};
export const MAX_AVISOS = 3;
const MS_AVISO = 5200;
const MS_AL_VOLVER = 1800;

/** El aviso nuevo va arriba y los que no entran se descartan. */
export const conAviso = (cola: readonly AvisoDatos[], aviso: AvisoDatos): AvisoDatos[] => [aviso, ...cola].slice(0, MAX_AVISOS);
export const sinAviso = (cola: readonly AvisoDatos[], id: string) => (cola.some(aviso => aviso.id === id) ? cola.filter(aviso => aviso.id !== id) : cola);

/** Un aviso. Se cierra solo, salvo mientras el puntero o el foco están encima: si no, «Deshacer» no se alcanza con teclado. */
export function Aviso({ aviso, onCerrar }: { aviso: AvisoDatos; onCerrar: (id: string) => void }) {
  const reloj = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hecho = useRef(false);
  const cerrar = useCallback(() => {
    if (!hecho.current) { hecho.current = true; aviso.alCerrar?.(); }
    onCerrar(aviso.id);
  }, [aviso, onCerrar]);
  const esperar = useCallback((ms: number) => { clearTimeout(reloj.current); reloj.current = setTimeout(cerrar, ms); }, [cerrar]);
  const pausar = () => clearTimeout(reloj.current);
  useEffect(() => { esperar(aviso.ms ?? MS_AVISO); return () => clearTimeout(reloj.current); }, [aviso.ms, esperar]);
  const tipo = aviso.tipo ?? 'ok';
  return (
    <div className={`fmr-aviso fmr-aviso-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}
      onMouseEnter={pausar} onMouseLeave={event => { if (!event.currentTarget.contains(document.activeElement)) esperar(MS_AL_VOLVER); }} onFocus={pausar}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) esperar(MS_AL_VOLVER); }}>
      <span className="fmr-aviso-sello" aria-hidden="true"><FoxmindIcon name={tipo === 'error' ? 'warning' : tipo === 'info' ? 'help' : 'check'} /></span>
      <div>
        <strong>{aviso.titulo}</strong>
        {aviso.texto && <p>{aviso.texto}</p>}
        {aviso.accion && <button type="button" className="fmr-aviso-accion" onClick={() => { hecho.current = true; aviso.accion!.fn(); cerrar(); }}>{aviso.accion.label}</button>}
      </div>
      <button type="button" className="fmr-aviso-cerrar" aria-label="Cerrar aviso" onClick={cerrar}><FoxmindIcon name="close" /></button>
    </div>
  );
}

const Contexto = createContext<((aviso: Omit<AvisoDatos, 'id'>) => void) | null>(null);
const Anfitrion = createContext<((capa: HTMLElement) => () => void) | null>(null);

/**
 * Un diálogo modal deja inerte todo lo que está fuera de él: un aviso dibujado afuera no se podría tocar.
 * La capa modal abierta se registra acá y los avisos se dibujan dentro de la última.
 */
export function useAnfitrionAvisos() { return useContext(Anfitrion); }

/** Muestra los avisos sobre el contenido, sin desplazarlo. Va dentro del elemento `.fmr`: fuera de él no hay variables ni foco. */
export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [cola, setCola] = useState<readonly AvisoDatos[]>([]);
  const [capas, setCapas] = useState<readonly HTMLElement[]>([]);
  const serie = useRef(0);
  const registrar = useCallback((capa: HTMLElement) => {
    setCapas(actual => [...actual, capa]);
    return () => setCapas(actual => actual.filter(otra => otra !== capa));
  }, []);
  const avisar = useCallback((aviso: Omit<AvisoDatos, 'id'>) => setCola(actual => conAviso(actual, { ...aviso, id: `aviso-${++serie.current}` })), []);
  const cerrar = useCallback((id: string) => setCola(actual => sinAviso(actual, id)), []);
  const lista = useMemo(() => cola.map(aviso => <Aviso key={aviso.id} aviso={aviso} onCerrar={cerrar} />), [cola, cerrar]);
  const region = <div className="fmr-avisos" role="region" aria-label="Avisos">{lista}</div>;
  return (
    <Contexto.Provider value={avisar}>
      <Anfitrion.Provider value={registrar}>{children}</Anfitrion.Provider>
      {capas.length ? createPortal(region, capas[capas.length - 1]) : region}
    </Contexto.Provider>
  );
}

/** Como useAvisos, pero sin proveedor devuelve null en vez de fallar (pantallas que también se usan sueltas). */
export function useAvisosSiHay() { return useContext(Contexto); }

export function useAvisos() {
  const avisar = useContext(Contexto);
  if (!avisar) throw new Error('useAvisos necesita un ProveedorAvisos');
  return avisar;
}
