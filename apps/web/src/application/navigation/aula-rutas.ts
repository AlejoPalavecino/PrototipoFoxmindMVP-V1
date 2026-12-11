/**
 * Dirección de cada pestaña del aula (corte 5, AU-16): `/aulas/<id>/<pestaña>`.
 * La pestaña interna (`wall`, `library`…) se escribe en castellano en la dirección.
 * `vieja` es la misma aula con la forma `/mis-aulas?aula=`, que siguen leyendo los validadores de destino.
 * La ficha de un estudiante (parte 5f.3) es una página dentro de Estudiantes: `/aulas/<id>/estudiantes/<estudiante>`.
 * Cada actividad (corte 7, AT-1) tiene la suya dentro de Actividades: `/aulas/<id>/actividades/<actividad>`; su forma
 * vieja es `/mis-aulas?aula=<id>&actividad=<actividad>`.
 */
import { volverFoxyDe } from './foxy-rutas.ts';

const NOMBRES = {
  plan: 'plan', wall: 'muro', library: 'biblioteca', activities: 'actividades',
  progress: 'progreso', members: 'estudiantes', history: 'historial', settings: 'ajustes',
} as const;
export type PestanaAula = keyof typeof NOMBRES;

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const pestanaDe = (nombre: string) => (Object.keys(NOMBRES) as PestanaAula[]).find(key => NOMBRES[key] === nombre);
const esPestana = (value: string): value is PestanaAula => Object.hasOwn(NOMBRES, value);

/** `detalle` es el estudiante de la ficha (`members`) o la actividad abierta (`activities`); en otra pestaña se ignora. */
export function aulaHref(id: string, tab = 'plan', consulta = '', detalle?: string): string {
  const nombre = NOMBRES[esPestana(tab) ? tab : 'plan'];
  const ficha = (tab === 'members' || tab === 'activities') && detalle ? `/${encodeURIComponent(detalle)}` : '';
  return `/aulas/${encodeURIComponent(id)}/${nombre}${ficha}${consulta ? `?${consulta}` : ''}`;
}

export type RutaAula = { id: string; tab: PestanaAula; consulta: string; vieja: string; estudiante?: string; actividad?: string };

export function rutaAula(path: string): RutaAula | null {
  if (path.length > 400 || path.includes('#')) return null;
  const [camino, ...resto] = path.split('?');
  const consulta = resto.join('?');
  const match = /^\/aulas\/([^/]+)(?:\/([^/]+)(?:\/([^/]+))?)?$/.exec(camino);
  if (!match || !uuid.test(match[1])) return null;
  const tab = match[2] === undefined ? 'plan' : pestanaDe(match[2]);
  if (!tab || (match[3] !== undefined && ((tab !== 'members' && tab !== 'activities') || !uuid.test(match[3])))) return null;
  const actividad = tab === 'activities' ? match[3] : undefined;
  // La actividad no lleva consulta, salvo el origen «Volver a Foxy» (`volver=`), que sólo vale en esa forma exacta.
  if (actividad && consulta && !volverFoxyDe(consulta)) return null;
  const extra = actividad ? `actividad=${actividad}${consulta ? `&${consulta}` : ''}` : consulta;
  const ruta = { id: match[1], tab, consulta, vieja: `/mis-aulas?aula=${match[1]}${extra ? `&${extra}` : ''}` };
  if (match[3] === undefined) return ruta;
  return actividad ? { ...ruta, actividad } : { ...ruta, estudiante: match[3] };
}
