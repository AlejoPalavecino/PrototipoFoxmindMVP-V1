import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/router';
import { PanelDeAccesibilidad } from '../accesibilidad/panel.tsx';
import { useSincronizarPreferencias } from '../accesibilidad/usar-preferencias.ts';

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
  // Todas las páginas usan el rediseño (corte 16): sus reglas viven bajo .fmr. Lo que todavía dibuja el tema
  // anterior lo envuelve la propia pantalla en su isla, como Foxy y la carpeta de Mi estudio.
  return <div className="fmr">{children}<PanelDeAccesibilidad /></div>;
}
