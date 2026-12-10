// Rutas que ya adoptaron el rediseño (docs/verification/rediseno-migracion-mapa.md). Cada corte suma las suyas;
// cuando estén todas, el armazón deja de elegir y este archivo se retira.
const MIGRADAS: ReadonlySet<string> = new Set([
  '/', '/sign-in', '/register', '/verify-email', '/recover-password', '/cancel-account-deletion',
  '/notificaciones', '/inicio', '/agenda', '/mis-aulas', '/carpetas-de-estudio', '/carpetas-de-estudio/[id]', '/aulas/[id]/[[...seccion]]', '/foxy-ai/[[...conversacion]]', '/profile',
]);

/** `pathname` es la ruta de página de Next (por ejemplo `/mis-aulas/[classroomId]`), no la dirección visitada. */
export const usaRediseno = (pathname: string) => MIGRADAS.has(pathname);
