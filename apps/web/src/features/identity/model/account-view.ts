export type AccountView = 'sign-in' | 'register' | 'verify-email' | 'recover-password' | 'cancel-account-deletion' | 'profile';
/** Views that redeem a one-time proof opened from an email fragment. */
export const proofViews: readonly AccountView[] = ['verify-email', 'recover-password', 'cancel-account-deletion'];
export type AccountEntryView = Exclude<AccountView, 'profile'>;
export const accountContent: Record<AccountView, { title: string; description: string }> = {
  'sign-in': { title: 'Volvé a tu espacio', description: 'Ingresá con el correo de tu cuenta.' },
  register: { title: 'Creá tu cuenta', description: 'Te va a llevar menos de un minuto.' },
  'verify-email': { title: 'Verificá tu correo', description: 'La verificación habilita el acceso a tus aulas.' },
  'recover-password': { title: 'Nueva contraseña', description: 'Restablecé tu acceso con el enlace que recibiste por correo. Vence a los 15 minutos y se usa una sola vez.' },
  'cancel-account-deletion': { title: 'Cancelar la eliminación', description: 'Usá el enlace que recibiste por correo para conservar tu cuenta.' },
  profile: { title: 'Mi perfil', description: 'Tus datos, tu saldo de IA y la seguridad de tu cuenta, en un solo lugar.' },
};

/** Qué hacer primero, según el rol, con el correo ya verificado. */
const primerPaso = {
  teacher: 'Lo primero es armar un aula: le ponés nombre y cargás tu programa.',
  student: 'Si tu docente te pasó un código, usalo para entrar a su aula. También podés empezar por una carpeta de estudio propia.',
} as const;
/**
 * Título y texto de la bienvenida, una sola vez, como la maqueta. Quien confirma sin sesión abierta la inicia después: la
 * regla vigente lo lleva a Inicio, que le ofrece los mismos primeros pasos, o al destino que había pedido.
 */
export function welcomeContent(user: { firstName: string; accountRole: 'teacher' | 'student' } | undefined, next: string | null) {
  if (user) return { title: `Tu cuenta está lista, ${user.firstName}`, description: primerPaso[user.accountRole] };
  return { title: 'Tu cuenta está lista', description: next && next !== '/inicio' ? 'Iniciá sesión para seguir con lo que ibas a hacer.'
    : 'Iniciá sesión: en Inicio te mostramos por dónde empezar.' };
}

/** Columna de Foxy de cada pantalla de acceso: la escena y su mensaje. `welcome` es la verificación ya confirmada. */
export const accountSide: Record<AccountEntryView | 'welcome', { foxy: 'celu' | 'pensando' | 'puf' | 'sillon' | 'warm'; lema: string; texto: string }> = {
  'sign-in': { foxy: 'sillon', lema: 'Tus aulas y tu estudio te están esperando.', texto: 'Entrá para seguir donde dejaste.' },
  register: { foxy: 'warm', lema: 'Un lugar para enseñar y otro para estudiar.', texto: 'Las aulas las arma cada docente. Las carpetas de estudio son de cada estudiante, y privadas.' },
  'verify-email': { foxy: 'celu', lema: 'Un paso más y ya entrás.', texto: 'Confirmamos tu correo para que nadie más pueda usar tu cuenta.' },
  welcome: { foxy: 'puf', lema: 'Ya sos parte de FoxMind.', texto: 'Podés empezar ahora o volver cuando quieras: tu cuenta queda guardada.' },
  'recover-password': { foxy: 'pensando', lema: 'Elegí una contraseña nueva y seguimos.', texto: 'Cuando la cambies, las sesiones abiertas se cierran.' },
  'cancel-account-deletion': { foxy: 'sillon', lema: 'Tu cuenta te sigue esperando.', texto: 'Si cancelás el pedido, todo queda como estaba.' },
};
