import { useMemo, useSyncExternalStore } from 'react';
import { EVENT_COLORS, EVENT_KINDS, type EventColor, type EventKind } from '../../../../src/core/domain/agenda/index.ts';

/**
 * «Cambiar colores» (corte 12, parte 12c, AG-5): el color de cada tipo de evento y del cierre de actividad, guardado en el
 * navegador y sin API. Vale para los eventos sin color propio, en Agenda, en sus diálogos y en «Hoy» de Inicio. Sin
 * almacenamiento, la elección dura lo que dura la pestaña. Se guarda sólo lo que difiere de los colores originales.
 */
export type TipoAgenda = EventKind | 'DEADLINE';
export type ColoresTipo = Readonly<Record<TipoAgenda, EventColor>>;

/** Los colores de `FM.EV_TIPOS` en la maqueta (`design/foxmind-rediseno/js/shell.js`). */
export const COLORES_ORIGINALES: ColoresTipo = Object.freeze({
  CLASS: 'BLUE', MEETING: 'PURPLE', ACTIVITY: 'GREEN', EVALUATION: 'RED', STUDY: 'PINK', REMINDER: 'YELLOW', OTHER: 'GRAPHITE', DEADLINE: 'ORANGE',
});
export const TIPOS_AGENDA: readonly TipoAgenda[] = [...EVENT_KINDS, 'DEADLINE'];

const CLAVE = 'foxmind.agenda.coloresPorTipo', EVENTO = 'foxmind:agenda-colores';
let enMemoria = '', sinAlmacenamiento = false;

function leer(): string {
  if (sinAlmacenamiento) return enMemoria;
  try { return window.localStorage.getItem(CLAVE) ?? ''; } catch { return enMemoria; }
}

/** Lee lo guardado sin confiar en él: un tipo o un color desconocido se ignora y queda el original. */
export function coloresDe(guardado: string): ColoresTipo {
  let valor: unknown = null;
  try { valor = guardado ? JSON.parse(guardado) : null; } catch { valor = null; }
  const elegidos = valor !== null && typeof valor === 'object' && !Array.isArray(valor) ? valor as Record<string, unknown> : {};
  const colores = { ...COLORES_ORIGINALES } as Record<TipoAgenda, EventColor>;
  for (const tipo of TIPOS_AGENDA) {
    const color = Object.hasOwn(elegidos, tipo) ? elegidos[tipo] : undefined;
    if (EVENT_COLORS.some(opcion => opcion === color)) colores[tipo] = color as EventColor;
  }
  return colores;
}

export const colorCambiado = (colores: ColoresTipo, tipo: TipoAgenda) => colores[tipo] !== COLORES_ORIGINALES[tipo];

/** Guarda la elección completa; `null` vuelve a los originales. Devuelve `false` si el navegador no la guardó. */
export function guardarColoresTipo(colores: ColoresTipo | null): boolean {
  const distintos = colores ? Object.fromEntries(TIPOS_AGENDA.filter(tipo => colorCambiado(colores, tipo)).map(tipo => [tipo, colores[tipo]])) : {};
  const texto = Object.keys(distintos).length ? JSON.stringify(distintos) : '';
  enMemoria = texto;
  try {
    if (texto) window.localStorage.setItem(CLAVE, texto); else window.localStorage.removeItem(CLAVE);
    sinAlmacenamiento = false;
  } catch { sinAlmacenamiento = true; }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO));
  return !sinAlmacenamiento;
}

function suscribir(aviso: () => void) {
  if (typeof window === 'undefined') return () => {};
  const alGuardar = (event: Event) => { const clave = (event as StorageEvent).key; if (clave === null || clave === undefined || clave === CLAVE) aviso(); };
  window.addEventListener(EVENTO, aviso);
  window.addEventListener('storage', alGuardar);
  return () => { window.removeEventListener(EVENTO, aviso); window.removeEventListener('storage', alGuardar); };
}

/** En el servidor y en el primer dibujo, los originales; después, lo guardado. Otra pestaña que cambia los colores se ve acá. */
export function useColoresTipo(): ColoresTipo {
  const guardado = useSyncExternalStore(suscribir, leer, () => '');
  return useMemo(() => coloresDe(guardado), [guardado]);
}
