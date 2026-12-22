'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type SetStateAction } from 'react';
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

/** Un aviso igual al nuevo (mismo tipo y texto, sin acción ni `alCerrar`) se reemplaza: dos iguales apilados no dicen nada más. */
const repetido = (otro: AvisoDatos, aviso: AvisoDatos) => !otro.accion && !otro.alCerrar
  && (otro.tipo ?? 'ok') === (aviso.tipo ?? 'ok') && otro.titulo === aviso.titulo && (otro.texto ?? '') === (aviso.texto ?? '');
/** El aviso nuevo va arriba, reemplaza a uno igual y los que no entran se descartan. */
export const conAviso = (cola: readonly AvisoDatos[], aviso: AvisoDatos): AvisoDatos[] =>
  [aviso, ...cola.filter(otro => !repetido(otro, aviso))].slice(0, MAX_AVISOS);
export const sinAviso = (cola: readonly AvisoDatos[], id: string) => (cola.some(aviso => aviso.id === id) ? cola.filter(aviso => aviso.id !== id) : cola);

/** Lo que dura la salida: el aviso sigue en la cola, sin rol ni foco, hasta que termina de deslizarse. */
export const MS_SALIDA = 200;
type AvisoEnCola = AvisoDatos & { saliendo?: boolean };
/** Cerrar un aviso: con la acción («Deshacer») o sin ella, lo que dispara `alCerrar`. */
type Cerrar = (aviso: AvisoDatos, accion?: () => void) => void;

/**
 * Un aviso. Se cierra solo, salvo mientras el puntero o el foco están encima: si no, «Deshacer» no se alcanza con teclado.
 * La barra de abajo muestra el tiempo que le queda. Cuando se cierra sale deslizando; el proveedor lo quita al terminar.
 */
export function Aviso({ aviso, onCerrar }: { aviso: AvisoEnCola; onCerrar: Cerrar }) {
  const reloj = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Cada espera nueva reinicia la barra con su duración; en pausa queda quieta. */
  const [cuenta, setCuenta] = useState({ vuelta: 0, ms: aviso.ms ?? MS_AVISO, pausa: false });
  const saliendo = !!aviso.saliendo;
  const cerrar = useCallback(() => onCerrar(aviso), [aviso, onCerrar]);
  const programar = useCallback((ms: number) => {
    clearTimeout(reloj.current);
    if (!saliendo) reloj.current = setTimeout(cerrar, ms);
  }, [cerrar, saliendo]);
  /** Al volver el puntero o el foco: otra espera, más corta, y la barra arranca de nuevo. */
  const esperar = (ms: number) => { programar(ms); setCuenta(actual => ({ vuelta: actual.vuelta + 1, ms, pausa: false })); };
  const pausar = () => { clearTimeout(reloj.current); setCuenta(actual => (actual.pausa ? actual : { ...actual, pausa: true })); };
  useEffect(() => { programar(aviso.ms ?? MS_AVISO); return () => clearTimeout(reloj.current); }, [aviso.ms, programar]);
  const tipo = aviso.tipo ?? 'ok';
  return (
    <div className={`fmr-aviso fmr-aviso-${tipo}${saliendo ? ' fmr-aviso-sale' : ''}`} role={saliendo ? undefined : tipo === 'error' ? 'alert' : 'status'}
      aria-hidden={saliendo || undefined} inert={saliendo || undefined}
      onMouseEnter={pausar} onMouseLeave={event => { if (!event.currentTarget.contains(document.activeElement)) esperar(MS_AL_VOLVER); }} onFocus={pausar}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) esperar(MS_AL_VOLVER); }}>
      <span className="fmr-aviso-sello" aria-hidden="true"><FoxmindIcon name={tipo === 'error' ? 'warning' : tipo === 'info' ? 'help' : 'check'} /></span>
      <div>
        <strong>{aviso.titulo}</strong>
        {aviso.texto && <p>{aviso.texto}</p>}
        {aviso.accion && <button type="button" className="fmr-aviso-accion" onClick={() => onCerrar(aviso, aviso.accion!.fn)}>{aviso.accion.label}</button>}
      </div>
      <button type="button" className="fmr-aviso-cerrar" aria-label="Cerrar aviso" onClick={cerrar}><FoxmindIcon name="close" /></button>
      <i key={cuenta.vuelta} className="fmr-aviso-reloj" aria-hidden="true" data-pausa={cuenta.pausa || saliendo ? '' : undefined} style={{ animationDuration: `${cuenta.ms}ms` }} />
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
  const [cola, setCola] = useState<readonly AvisoEnCola[]>([]);
  const [capas, setCapas] = useState<readonly HTMLElement[]>([]);
  const serie = useRef(0);
  /**
   * Los avisos ya resueltos y sus salidas en curso. Viven acá y no en cada aviso: al abrirse un diálogo los avisos se
   * vuelven a montar dentro de él, y un estado propio se perdería (la acción o `alCerrar` podrían correr dos veces).
   */
  const resueltos = useRef(new Set<string>());
  const salidas = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => () => { for (const salida of salidas.current.values()) clearTimeout(salida); }, []);
  const registrar = useCallback((capa: HTMLElement) => {
    setCapas(actual => [...actual, capa]);
    return () => setCapas(actual => actual.filter(otra => otra !== capa));
  }, []);
  const avisar = useCallback((aviso: Omit<AvisoDatos, 'id'>) => setCola(actual => conAviso(actual, { ...aviso, id: `aviso-${++serie.current}` })), []);
  const cerrar = useCallback<Cerrar>((aviso, accion) => {
    if (resueltos.current.has(aviso.id)) return;
    resueltos.current.add(aviso.id);
    if (accion) accion(); else aviso.alCerrar?.();
    setCola(actual => actual.map(otro => (otro.id === aviso.id ? { ...otro, saliendo: true } : otro)));
    salidas.current.set(aviso.id, setTimeout(() => {
      salidas.current.delete(aviso.id); resueltos.current.delete(aviso.id);
      setCola(actual => sinAviso(actual, aviso.id));
    }, MS_SALIDA));
  }, []);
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

/**
 * La confirmación de una acción («Cambios guardados»). Dentro del armazón se muestra como aviso emergente, arriba a la
 * derecha, y la página no se mueve. Sin proveedor (pruebas o pantallas sueltas) queda como texto en la página.
 * Devuelve el texto para la página (vacío si salió como aviso) y el setter, con la misma firma que el de useState.
 */
export function useConfirmacion(tipo: AvisoDatos['tipo'] = 'ok') {
  const avisar = useContext(Contexto);
  const [texto, setTexto] = useState('');
  const confirmar = useCallback((siguiente: SetStateAction<string>) => {
    if (avisar && typeof siguiente === 'string') {
      if (siguiente) avisar({ tipo, titulo: siguiente });
      setTexto('');
      return;
    }
    setTexto(siguiente);
  }, [avisar, tipo]);
  return [avisar ? '' : texto, confirmar] as const;
}

/**
 * Para pantallas cuyo estado vive por encima del armazón: puesto dentro de él, convierte una confirmación en aviso
 * emergente y avisa que ya la mostró. Sin proveedor dibuja `children`, la confirmación en la página.
 */
export function ConfirmacionComoAviso({ texto, tipo = 'ok', onMostrado, children }: { texto?: string; tipo?: AvisoDatos['tipo']; onMostrado: () => void; children?: ReactNode }) {
  const avisar = useContext(Contexto);
  const mostrado = useRef(onMostrado);
  useEffect(() => { mostrado.current = onMostrado; });
  useEffect(() => {
    if (!avisar || !texto) return;
    avisar({ tipo, titulo: texto });
    mostrado.current();
  }, [avisar, texto, tipo]);
  return avisar ? null : <>{children}</>;
}
