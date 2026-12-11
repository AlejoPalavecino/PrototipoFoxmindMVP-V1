import { useEffect, useEffectEvent, useRef } from 'react';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { NotificationTarget } from '../../../../../../src/core/contracts/notifications.ts';

export function useClassroomNavigation(tab: string, room: Detail | null, wallTarget: NotificationTarget | null | undefined,
  rosterLoaded: boolean, memberCount: number) {
  const tabs = useRef<HTMLElement>(null);
  // La tabla de Estudiantes con el rediseño (5f.3) ocupa el lugar del plantel del docente.
  const tabla = useRef<HTMLDivElement>(null);
  const rosterRevealPending = useRef(true);
  const teacher = room?.role === 'teacher';
  useEffect(() => {
    const nav = tabs.current;
    if (!nav) return;
    const reveal = () => {
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!active) return;
      const bounds = nav.getBoundingClientRect(), selected = active.getBoundingClientRect();
      if (selected.left < bounds.left) nav.scrollLeft += Math.floor(selected.left - bounds.left);
      else if (selected.right > bounds.right) nav.scrollLeft += Math.ceil(selected.right - bounds.right);
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [tab, room?.id, room?.role, wallTarget]);
  useEffect(() => { rosterRevealPending.current = true; }, [tab]);
  useEffect(() => {
    if (!teacher || tab !== 'members' || !rosterLoaded || !rosterRevealPending.current) return;
    rosterRevealPending.current = false;
    // Keep the heading and tabs stable when entering from the top of the classroom.
    if (window.scrollY <= 1) return;
    const button = tabla.current?.querySelector<HTMLButtonElement>('[data-open-summary]');
    if (!button) return;
    const bounds = button.getBoundingClientRect();
    if (bounds.top < 140 || bounds.bottom > window.innerHeight - 100) {
      button.scrollIntoView({ block: 'center', inline: 'nearest' });
    }
  }, [tab, teacher, rosterLoaded, memberCount]);
  return { tabs, tabla };
}

/**
 * La pestaña del aula y su dirección (`/aulas/<id>/<pestaña>`) se siguen: si la dirección cambia (atrás, adelante) el aula
 * la toma, y cada cambio de pestaña se avisa para escribirla. Una pestaña que el estudiante no tiene cae en el plan
 * y se avisa con `reemplazar`, para no dejar en el historial una dirección que vuelve a redirigir.
 *
 * Seguir sólo el valor de `seccion` no alcanza para Atrás y Adelante. Next dibuja cada navegación como una transición, y
 * si el historial se mueve mientras otra está pendiente, cancela las dos. De Muro a Biblioteca y enseguida atrás, el aula
 * puede no llegar a ver Biblioteca y recibir otra vez Muro: el valor no cambió y la pestaña quedaba en Biblioteca.
 * `historial` es la pestaña de la dirección real después de cada `popstate`, con un contador que cambia en cada uno.
 */
export function usePestanaEnDireccion(tab: string, setTab: (tab: string) => void, estudiante: boolean,
  seccion: string | undefined, avisar: ((tab: string, reemplazar: boolean) => void) | undefined,
  historial?: { tab?: string; visit: number }) {
  const reemplazar = useRef(false);
  const seguir = useEffectEvent(() => { if (seccion && seccion !== tab) setTab(seccion); });
  useEffect(() => { seguir(); }, [seccion]);
  const volver = useEffectEvent(() => { if (historial?.tab && historial.tab !== tab) setTab(historial.tab); });
  useEffect(() => { if (historial?.visit) volver(); }, [historial?.visit]);
  const avisarCambio = useEffectEvent(() => { avisar?.(tab, reemplazar.current); reemplazar.current = false; });
  useEffect(() => { avisarCambio(); }, [tab]);
  const corregir = useEffectEvent(() => { reemplazar.current = true; setTab('plan'); });
  useEffect(() => { if (estudiante && (tab === 'history' || tab === 'settings')) corregir(); }, [estudiante, tab]);
}
