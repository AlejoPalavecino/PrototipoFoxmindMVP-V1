/**
 * Dirección de cada pestaña del aula (corte 5, AU-16): `/aulas/<id>/<pestaña>`.
 * La pestaña interna (`wall`, `library`…) se escribe en castellano en la dirección.
 * `vieja` es la misma aula con la forma `/mis-aulas?aula=`, que siguen leyendo los validadores de destino.
 * La ficha de un estudiante (parte 5f.3) es una página dentro de Estudiantes: `/aulas/<id>/estudiantes/<estudiante>`.
 */
const NOMBRES = {
  plan: 'plan', wall: 'muro', library: 'biblioteca', activities: 'actividades',
  progress: 'progreso', members: 'estudiantes', history: 'historial', settings: 'ajustes',
} as const;
export type PestanaAula = keyof typeof NOMBRES;

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const pestanaDe = (nombre: string) => (Object.keys(NOMBRES) as PestanaAula[]).find(key => NOMBRES[key] === nombre);
const esPestana = (value: string): value is PestanaAula => Object.hasOwn(NOMBRES, value);

export function aulaHref(id: string, tab = 'plan', consulta = '', estudiante?: string): string {
  const nombre = NOMBRES[esPestana(tab) ? tab : 'plan'];
  const ficha = tab === 'members' && estudiante ? `/${encodeURIComponent(estudiante)}` : '';
  return `/aulas/${encodeURIComponent(id)}/${nombre}${ficha}${consulta ? `?${consulta}` : ''}`;
}

export function rutaAula(path: string): { id: string; tab: PestanaAula; consulta: string; vieja: string; estudiante?: string } | null {
  if (path.length > 400 || path.includes('#')) return null;
  const [camino, ...resto] = path.split('?');
  const consulta = resto.join('?');
  const match = /^\/aulas\/([^/]+)(?:\/([^/]+)(?:\/([^/]+))?)?$/.exec(camino);
  if (!match || !uuid.test(match[1])) return null;
  const tab = match[2] === undefined ? 'plan' : pestanaDe(match[2]);
  if (!tab || (match[3] !== undefined && (tab !== 'members' || !uuid.test(match[3])))) return null;
  const ruta = { id: match[1], tab, consulta, vieja: `/mis-aulas?aula=${match[1]}${consulta ? `&${consulta}` : ''}` };
  return match[3] === undefined ? ruta : { ...ruta, estudiante: match[3] };
}
