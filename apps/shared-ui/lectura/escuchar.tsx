'use client';
import { createContext, useContext, useEffect, useId, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { ACCESSIBILITY_PREFERENCES, type AccessibilityPreferences } from '../../../src/core/domain/identity/accessibility-preferences.ts';
import { Boton } from '../rediseno/formulario';
import { crearLector, LECTOR_QUIETO } from './lector.ts';
import { leerPagina } from './pagina.ts';
import { mostrarOracion } from './resaltado.ts';
import { CLAVE_VOZ } from './voces.ts';

type Velocidad = AccessibilityPreferences['readingSpeed'];
/** De la más lenta a la más rápida; el catálogo empieza por la de fábrica. */
export const VELOCIDADES = [...ACCESSIBILITY_PREFERENCES.readingSpeed].sort((a, b) => Number(a) - Number(b));
export const nombreVelocidad = (velocidad: string) => velocidad.replace('.', ',');

/** Una sola por pestaña. Las funciones tocan el navegador recién cuando se usan, así el módulo se puede leer en el servidor. */
export const lector = crearLector({
  sintesis: () => typeof window !== 'undefined' && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis ?? null : null,
  frase: texto => new SpeechSynthesisUtterance(texto),
  mostrar: mostrarOracion,
  vozGuardada: () => { try { return window.localStorage.getItem(CLAVE_VOZ); } catch { return null; } },
  guardarVoz: id => { try { window.localStorage.setItem(CLAVE_VOZ, id); } catch { /* Sin almacenamiento, vale mientras dure la página. */ } },
});
export const useLector = () => useSyncExternalStore(lector.suscribir, lector.leer, () => LECTOR_QUIETO);

const Contexto = createContext<{ velocidad: Velocidad; onVelocidad: (velocidad: Velocidad) => void }>({ velocidad: '1', onVelocidad: () => {} });
/** En la raíz de la aplicación: la velocidad es de la cuenta, y la misma en el panel y en cada reproductor. */
export function ProveedorLectura({ velocidad, onVelocidad, children }: { velocidad: Velocidad; onVelocidad: (velocidad: Velocidad) => void; children: ReactNode }) {
  useEffect(() => lector.velocidad(Number(velocidad)), [velocidad]);
  useEffect(() => {
    const cortar = () => lector.detener();
    window.addEventListener('pagehide', cortar);
    return () => { window.removeEventListener('pagehide', cortar); cortar(); };
  }, []);
  return <Contexto value={useMemo(() => ({ velocidad, onVelocidad }), [velocidad, onVelocidad])}>{children}</Contexto>;
}

const trazos = {
  escuchar: 'M11 5 6 9H3v6h3l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13', pausar: 'M8 5v14M16 5v14', seguir: 'M7 4.5v15l12-7.5-12-7.5Z', detener: 'M6 6h12v12H6Z',
};
function Icono({ de }: { de: keyof typeof trazos }) {
  return <svg className="fmr-svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false"><path d={trazos[de]} /></svg>;
}

/**
 * «Escuchar»: lee en voz alta lo marcado con `data-leer` dentro del `data-lectura` más cercano. Mientras suena pasa a ser un
 * reproductor. No anuncia nada al empezar ni en cada oración: taparía la voz. Sin una voz en español instalada no aparece.
 */
export function Escuchar({ que }: { /** Qué lee, para distinguirlo de otro en la misma pantalla: «la consigna». */ que?: string }) {
  const id = useId(), raiz = useRef<HTMLSpanElement>(null), primero = useRef<HTMLButtonElement>(null);
  const { quien, fase, indice, total, voz, fallo } = useLector(), { velocidad, onVelocidad } = useContext(Contexto);
  useEffect(() => () => lector.detener(id), [id]);
  if (!voz) return null;
  const mia = quien === id;
  const empezar = () => {
    const lugar = raiz.current?.closest('[data-lectura]');
    // El primer botón es siempre el mismo elemento: si el foco estaba en otro control del reproductor, vuelve acá.
    if (lugar) lector.empezar(id, leerPagina(lugar), () => { if (raiz.current?.contains(document.activeElement)) primero.current?.focus({ preventScroll: true }); });
  };
  const [icono, texto, accion] = !mia ? ['escuchar', 'Escuchar', empezar] as const
    : fase === 'pausada' ? ['seguir', 'Seguir', lector.seguir] as const : ['pausar', 'Pausar', lector.pausar] as const;
  return <span ref={raiz} className="fmr-voz" data-no-leer="" data-activa={mia || undefined} role={mia ? 'group' : undefined} aria-label={mia ? 'Lectura en voz alta' : undefined}>
    <Boton ref={primero} tamano="ch" variante="plano" aria-label={!mia && que ? `Escuchar ${que}` : undefined} onClick={accion}><Icono de={icono} />{texto}</Boton>
    {mia && <>
      <Boton tamano="ch" variante="plano" onClick={() => lector.detener()}><Icono de="detener" />Detener</Boton>
      <span className="fmr-voz-vel" role="radiogroup" aria-label="Velocidad"><span aria-hidden="true">Velocidad</span>{VELOCIDADES.map(valor => <label key={valor}>
        <input type="radio" name={`${id}-velocidad`} value={valor} checked={velocidad === valor} onChange={() => onVelocidad(valor)} aria-label={nombreVelocidad(valor)} />
        <span aria-hidden="true">{nombreVelocidad(valor)}×</span></label>)}</span>
      <span className="fmr-voz-va">Oración {indice + 1} de {total}</span>
    </>}
    <span className="fmr-voz-fallo" role="status">{fallo === id ? 'No pudimos leerlo con la voz de tu dispositivo.' : ''}</span>
  </span>;
}

/** «Escuchar» arriba de un texto largo; mientras lee, acompaña arriba para poder pausar. `children` es lo que lee. */
export function BarraEscuchar({ que }: { que?: string }) { return <div className="fmr-voz-barra"><Escuchar que={que} /></div>; }
export function ConEscuchar({ que, children, className }: { que?: string; children: ReactNode; className?: string }) {
  return <div className={className} data-lectura=""><BarraEscuchar que={que} /><div data-leer="">{children}</div></div>;
}
