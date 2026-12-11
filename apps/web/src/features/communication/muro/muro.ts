import type { WallContent, WallData, WallPost, WallRepliesPage } from '../../../../../../src/core/contracts/communication.ts';

/**
 * Funciones puras del muro con el rediseño (odd/tasks/rediseno-aulas.md, parte 5e.3).
 * La fijada (AU-7) encabeza la lista y no se repite; cada mensaje dice si lo escribió el docente y a quién responde.
 */

/** La publicación fijada primero; el resto en el orden del muro, sin repetirla. */
export function publicacionesDelMuro(data: WallData): WallPost[] {
  if (!data.pinned) return data.posts;
  const fijada = data.posts.find(post => post.id === data.pinned?.id) ?? data.pinned;
  return [fijada, ...data.posts.filter(post => post.id !== fijada.id)];
}

/** Suma la página siguiente sin repetir publicaciones (la fijada ya puede estar arriba). */
export function sumarPagina(actual: WallData, pagina: WallData): WallData {
  const vistas = new Set(actual.posts.map(post => post.id));
  if (actual.pinned) vistas.add(actual.pinned.id);
  return { ...pagina, pinned: actual.pinned, posts: [...actual.posts, ...pagina.posts.filter(post => !vistas.has(post.id))] };
}

/** Suma respuestas anteriores o siguientes a un hilo. */
export function sumarRespuestas(data: WallData, postId: string, pagina: WallRepliesPage, sentido: 'next' | 'previous'): WallData {
  const cambiar = (post: WallPost): WallPost => post.id !== postId ? post : {
    ...post,
    replies: sentido === 'next' ? [...post.replies, ...pagina.replies] : [...pagina.replies, ...post.replies],
    repliesNextCursor: sentido === 'next' ? pagina.nextCursor : post.repliesNextCursor,
    repliesPreviousCursor: sentido === 'previous' ? pagina.previousCursor : post.repliesPreviousCursor,
  };
  return { ...data, revision: pagina.revision, posts: data.posts.map(cambiar), pinned: data.pinned ? cambiar(data.pinned) : null };
}

export const primerNombre = (nombre: string) => nombre.trim().split(/\s+/u)[0] ?? nombre;
export const textoRespuestas = (cantidad: number) => `${cantidad} ${cantidad === 1 ? 'respuesta' : 'respuestas'}`;

/** Cuándo se escribió: relativo en el día, «Ayer, HH:MM» y después día y mes. */
export function cuandoMuro(iso: string, ahora = new Date()): string {
  const fecha = new Date(iso), minutos = Math.floor((ahora.getTime() - fecha.getTime()) / 60000);
  if (minutos < 1) return 'Recién';
  if (minutos < 60) return `Hace ${minutos} min`;
  const dia = (valor: Date) => new Date(valor.getFullYear(), valor.getMonth(), valor.getDate()).getTime();
  const dias = Math.round((dia(ahora) - dia(fecha)) / 86400000);
  const hora = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }).format(fecha);
  if (dias === 0) return `Hace ${Math.floor(minutos / 60)} h`;
  if (dias === 1) return `Ayer, ${hora}`;
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' }).format(fecha).replaceAll('.', '');
}

/** Color del avatar: el docente siempre el mismo; cada estudiante uno de tres, fijo por su nombre. */
export function colorAvatar(contenido: Pick<WallContent, 'authorName' | 'authorRole'>): 1 | 2 | 3 | 4 {
  if (contenido.authorRole === 'teacher') return 4;
  return ((([...contenido.authorName].reduce((suma, letra) => suma + (letra.codePointAt(0) ?? 0), 0)) % 3) + 1) as 1 | 2 | 3;
}

/** Lo que dice el campo de publicar, según el rol. */
export function textosComposer(rol: 'teacher' | 'student') {
  return rol === 'teacher'
    ? { placeholder: 'Escribile a tu grupo…', alcance: 'Lo ve toda el aula.', listo: 'Aviso publicado en el aula.' }
    : { placeholder: 'Hacé una consulta o compartí algo con tu grupo…', alcance: 'Lo ven tu docente y tu grupo.', listo: 'Consulta publicada en el aula.' };
}
