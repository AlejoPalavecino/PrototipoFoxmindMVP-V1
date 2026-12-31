import { useCallback, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/router';
import { PanelDeAccesibilidad } from '../accesibilidad/panel.tsx';
import { preferencias, usePreferencias, useSincronizarPreferencias } from '../accesibilidad/usar-preferencias.ts';
import { lector, ProveedorLectura } from '../../../../shared-ui/lectura/escuchar';
import type { AccessibilityPreferences } from '../../../../../src/core/domain/identity/accessibility-preferences.ts';

export function ApplicationShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  useSincronizarPreferencias();
  useEffect(() => {
    const focusHeading = () => requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('main h1');
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    });
    router.events.on('routeChangeComplete', focusHeading);
    return () => router.events.off('routeChangeComplete', focusHeading);
  }, [router.events]);
  useEffect(() => {
    // La voz es de lo que se está viendo: se corta al cambiar de pantalla.
    const callar = () => lector.detener();
    router.events.on('routeChangeStart', callar);
    return () => router.events.off('routeChangeStart', callar);
  }, [router.events]);
  const { readingSpeed } = usePreferencias().preferencias;
  const elegirVelocidad = useCallback((velocidad: AccessibilityPreferences['readingSpeed']) => preferencias.elegir('readingSpeed', velocidad), []);
  // Todas las páginas usan el rediseño (corte 16): sus reglas viven bajo .fmr. Lo que todavía dibuja el tema
  // anterior lo envuelve la propia pantalla en su isla, como Foxy y la carpeta de Mi estudio.
  return <div className="fmr"><ProveedorLectura velocidad={readingSpeed} onVelocidad={elegirVelocidad}>{children}<PanelDeAccesibilidad /></ProveedorLectura></div>;
}
