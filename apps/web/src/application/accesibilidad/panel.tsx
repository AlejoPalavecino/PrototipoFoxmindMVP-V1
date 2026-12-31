import { useEffect, useSyncExternalStore } from 'react';
import { useRouter } from 'next/router';
import { BotonAccesibilidad, PanelAccesibilidad, claseBoton, resumenAccesibilidad } from '../../../../shared-ui/rediseno/index.ts';
import type { AccessibilityPreferences } from '../../../../../src/core/domain/identity/accessibility-preferences.ts';
import { MORE_CONTRAST_QUERY } from '../server/accessibility-script.ts';
import { preferencias, usePreferencias } from './usar-preferencias.ts';

// El panel se dibuja una sola vez, en la raíz; lo abre cualquiera de sus accesos.
let abierto = false;
const oyentes = new Set<() => void>();
const suscribir = (oyente: () => void) => { oyentes.add(oyente); return () => { oyentes.delete(oyente); }; };
function abrir(valor: boolean) {
  if (abierto === valor) return;
  abierto = valor;
  // Con el panel al costado, la pantalla se corre para que se vea lo que cambia (panel-accesibilidad.css).
  if (valor) document.documentElement.dataset.fmrPanel = 'accesibilidad'; else delete document.documentElement.dataset.fmrPanel;
  for (const oyente of oyentes) oyente();
}
const useAbierto = () => useSyncExternalStore(suscribir, () => abierto, () => false);
const pide = (consulta: string) => window.matchMedia?.(consulta).matches ?? false;

export function AccesoAccesibilidad({ lugar }: { lugar: 'menu' | 'barra' | 'esquina' }) {
  return <BotonAccesibilidad lugar={lugar} abierto={useAbierto()} onAbrir={() => abrir(true)} />;
}

/** En Mi perfil: qué tiene elegido y cómo cambiarlo. */
export function TarjetaAccesibilidad() {
  const elegido = resumenAccesibilidad(usePreferencias().preferencias), expandido = useAbierto();
  return <section className="fmr-pf-tarjeta" aria-labelledby="acc-perfil-titulo">
    <h2 id="acc-perfil-titulo">Accesibilidad</h2>
    <div className="fmr-pf-renglon">
      <span><strong>Cómo ves FoxMind</strong>
        <small>{elegido.length ? elegido.join(' · ') : 'Los valores de fábrica: tamaño, contraste, fuente, espaciado y movimiento.'}</small></span>
      <button type="button" className={claseBoton({ tamano: 'ch' })} aria-haspopup="dialog" aria-expanded={expandido}
        onClick={() => abrir(true)}>Cambiar accesibilidad</button>
    </div>
  </section>;
}

/** En la raíz de la aplicación. Al cerrarlo se guarda lo pendiente sin esperar la pausa. */
export function PanelDeAccesibilidad() {
  const visible = useAbierto(), estado = usePreferencias(), { events } = useRouter();
  useEffect(() => {
    const cerrar = () => abrir(false);
    events.on('routeChangeStart', cerrar);
    return () => events.off('routeChangeStart', cerrar);
  }, [events]);
  useEffect(() => { if (visible) return () => preferencias.guardarAhora(); }, [visible]);
  if (!visible) return null;
  return <PanelAccesibilidad {...estado} sistema={{ contraste: pide(MORE_CONTRAST_QUERY), movimiento: pide('(prefers-reduced-motion: reduce)') }}
    onElegir={(clave, valor) => preferencias.elegir(clave, valor as AccessibilityPreferences[typeof clave])}
    onRestablecer={() => preferencias.restablecer()} onClose={() => abrir(false)} />;
}
