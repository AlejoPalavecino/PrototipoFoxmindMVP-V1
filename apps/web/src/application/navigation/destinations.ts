import { parseHomeTarget } from '../../../../../src/core/domain/home/target.ts';
import { type HomeTarget } from '../../../../../src/core/domain/home/home.ts';
import { homeClassroomTab } from '../workflows/classroom-workspace/classroom-home-target.ts';
import { aulaHref, rutaAula } from './aula-rutas.ts';
import { rutaFoxy, volverFoxyConsulta, volverFoxyDe } from './foxy-rutas.ts';

const invitationId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
type ClassroomHomeTarget = Exclude<HomeTarget, { kind: 'private-event' | 'study-folder' }>;

export function classroomHomeHref({ classroomId, kind, ...fields }: ClassroomHomeTarget): string {
  return `/mis-aulas?${new URLSearchParams({ aula: classroomId, destino: kind, ...fields })}`;
}

/** La actividad abierta desde Foxy: lleva en la dirección la conversación a la que vuelve «Volver a Foxy». */
export function actividadDesdeFoxyHref(classroomId: string, activityId: string, chat?: string | null): string {
  return `${classroomHomeHref({ kind: 'activity', classroomId, activityId })}&${volverFoxyConsulta(chat)}`;
}

/** El origen de Foxy (`/foxy-ai` o `/foxy-ai/<conversación>`) de una dirección de actividad ya válida; `null` si no lo lleva. */
export function origenFoxy(value: string): string | null {
  const consulta = /[?&](volver=[^&?#]*)$/.exec(value)?.[1];
  return consulta ? volverFoxyDe(consulta) : null;
}

/** Separa el origen de Foxy del final de una dirección; un `volver=` que no sea válido deja la dirección entera, para que se rechace. */
function sinOrigenFoxy(value: string): string {
  return origenFoxy(value) ? value.replace(/&volver=[^&?#]*$/, '') : value;
}

export function classroomHomeDestination(value: string): ClassroomHomeTarget | null {
  if (!value.startsWith('/mis-aulas?aula=') || value.length > 350) return null;
  const conOrigen = sinOrigenFoxy(value);
  if (conOrigen !== value) {
    const target = classroomHomeDestination(conOrigen);
    return target?.kind === 'activity' ? target : null;
  }
  const { aula, destino, ...fields } = Object.fromEntries(new URLSearchParams(value.slice('/mis-aulas?'.length)));
  if (!destino) return null;
  try {
    const target = parseHomeTarget({ ...fields, kind: destino, classroomId: aula });
    return target.kind !== 'private-event' && target.kind !== 'study-folder' && classroomHomeHref(target) === value ? target : null;
  } catch { return null; }
}

/** Only these literal local product destinations can cross an account flow. */
export function safeDestination(value: string | string[] | undefined): string | null {
  if (typeof value !== 'string' || value.length > 350) return null;
  if (value.startsWith('/aulas/')) {
    const ruta = rutaAula(value);
    return ruta && safeDestination(ruta.vieja) === ruta.vieja ? value : null;
  }
  if (value === '/mis-aulas' || value === '/inicio' || value === '/agenda' || value === '/profile' || value === '/foxy-ai' || value === '/notificaciones') return value;
  // Configuración pasó a ser parte de Mi perfil (PE-3): un destino viejo, como el de un enlace ya enviado, sigue llevando ahí.
  if (value === '/settings') return '/profile';
  if (value.startsWith('/foxy-ai/')) return rutaFoxy(value)?.chat && value === `/foxy-ai/${rutaFoxy(value)!.chat}` ? value : null;
  if(value==='/carpetas-de-estudio')return value;
  const study=/^\/carpetas-de-estudio\/([^/?#]+)$/u.exec(value);
  if(study&&invitationId.test(study[1]))return value;
  const target = /^\/mis-aulas\?aula=([^&?#]+)(?:&actividad=([^&?#]+)(&volver=[^&?#]+)?)?$/.exec(value);
  if (target && invitationId.test(target[1]) && (!target[2] || invitationId.test(target[2])) && (!target[3] || origenFoxy(value))) return value;
  if (classroomHomeDestination(value)) return value;
  const notification = /^\/mis-aulas\?notificacion=([^&?#]+)$/.exec(value);
  if (notification && invitationId.test(notification[1])) return value;
  const match = /^\/mis-aulas\?invitacion=([^&?#]+)$/.exec(value);
  return match && invitationId.test(match[1]) ? `/mis-aulas?invitacion=${match[1]}` : null;
}
/** La dirección vieja de un aula (`/mis-aulas?aula=`) en la nueva, con la pestaña de su destino y el resto de la consulta. */
export function aulaDesdeVieja(value: string): string | null {
  if (!value.startsWith('/mis-aulas?aula=') || safeDestination(value) !== value) return null;
  const params = new URLSearchParams(value.slice('/mis-aulas?'.length));
  const id = params.get('aula')!;
  const consulta = value.slice(`/mis-aulas?aula=${id}`.length).replace(/^&/, '');
  const actividad = params.get('actividad');
  if (actividad) return aulaHref(id, 'activities', origenFoxy(value) ? /volver=[^&]*$/.exec(value)![0] : '', actividad);
  return aulaHref(id, homeClassroomTab(classroomHomeDestination(value)), consulta);
}
export function authHref(view: 'sign-in' | 'verify-email' | 'register', destination: string | null): string {
  const safe = safeDestination(destination ?? undefined);
  return `/${view}${safe ? `?next=${encodeURIComponent(safe)}` : ''}`;
}
