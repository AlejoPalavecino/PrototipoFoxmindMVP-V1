import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/router';
import { usaRediseno } from './rediseno-routes';

export function ApplicationShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    const focusHeading = () => requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('main h1');
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    });
    router.events.on('routeChangeComplete', focusHeading);
    return () => router.events.off('routeChangeComplete', focusHeading);
  }, [router.events]);
  // Una pantalla migrada vive fuera del tema anterior: sus reglas, ancladas en #foxmind-product, no la alcanzan.
  if (usaRediseno(router.pathname)) return <div className="fmr">{children}</div>;
  return <div id="foxmind-product" className="fm3d-theme">{children}</div>;
}
