import type { Classroom } from '../../../../../src/core/contracts/classrooms.ts';
import type { AulaMenu, ItemMenu } from '../../../../shared-ui/rediseno/menu.tsx';
import { aulaHref } from './aula-rutas.ts';

type Rol = 'teacher' | 'student';

/** Ítems del menú por rol (REQ-003). Sin Ayuda (AR-1); Notificaciones lleva el contador de no leídas (AR-4). */
export function itemsMenu(rol: Rol, sinLeer: number): ItemMenu[] {
  return [
    { href: '/inicio', label: 'Inicio', icono: 'home' },
    { href: '/mis-aulas', label: 'Mis aulas', icono: 'layers' },
    ...(rol === 'student' ? [{ href: '/carpetas-de-estudio', label: 'Mi estudio', icono: 'folder' } as const] : []),
    { href: '/agenda', label: 'Agenda', icono: 'calendar' },
    ...(rol === 'teacher' ? [{ href: '/foxy-ai', label: 'Foxy AI', icono: 'foxy' } as const] : []),
    { href: '/notificaciones', label: 'Notificaciones', icono: 'bell', ...(sinLeer > 0 ? { cuenta: sinLeer } : {}) },
  ];
}

/** Todas las aulas activas, sin tope: la lista se desplaza (AR-2). */
export function aulasMenu(aulas: readonly Pick<Classroom, 'id' | 'name' | 'division' | 'coverKey' | 'archived'>[]): AulaMenu[] {
  return aulas.filter(aula => !aula.archived)
    .map(aula => ({ id: aula.id, href: aulaHref(aula.id), nombre: aula.name, grupo: aula.division, portada: aula.coverKey }));
}

/** Destinos «Ir a» de la búsqueda: los mismos del menú más Mi perfil. */
export const destinosMenu = (rol: Rol) => [...itemsMenu(rol, 0).map(({ href, label }) => ({ href, label })), { href: '/profile', label: 'Mi perfil' }];
