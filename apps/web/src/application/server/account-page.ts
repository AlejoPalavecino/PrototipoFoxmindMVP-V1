import type { GetServerSidePropsContext } from 'next';
import { safeDestination, aulaDesdeVieja } from '../navigation/destinations';
import { aulaHref, rutaAula } from '../navigation/aula-rutas.ts';
/** Account documents are always private and uncached, including anonymous token pages. */
export async function accountPageProps({ res }: GetServerSidePropsContext) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  return { props: {} };
}

/** Recuperar la contraseña es un diálogo de iniciar sesión: la dirección vieja lleva ahí y conserva sólo un destino permitido. */
export async function forgotPasswordRedirect({ res, query }: Pick<GetServerSidePropsContext, 'res' | 'query'>) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const next = safeDestination(query.next);
  return { redirect: { destination: `/sign-in?recuperar=1${next ? `&next=${encodeURIComponent(next)}` : ''}`, permanent: false } };
}

type Pedido = Pick<GetServerSidePropsContext, 'res' | 'resolvedUrl'>;
const privada = (res: Pedido['res']) => { res.setHeader('Cache-Control', 'no-store'); res.setHeader('Referrer-Policy', 'no-referrer'); };
const redirigir = (destination: string) => ({ redirect: { destination, permanent: false } });

/** Las direcciones viejas de un aula (`/mis-aulas?aula=`, también las de correos ya enviados) llevan a la pestaña nueva. */
export async function misAulasProps({ res, resolvedUrl }: Pedido) {
  privada(res);
  const nueva = aulaDesdeVieja(resolvedUrl);
  return nueva ? redirigir(nueva) : { props: {} };
}

/** `/aulas/<id>/<pestaña>`: una pestaña o una consulta que no se admiten caen en el plan; un id inválido, en la colección. */
export async function aulaPageProps({ res, resolvedUrl }: Pedido) {
  privada(res);
  // `/aulas/<id>/actividades?actividad=<actividad>` (la redirección de la 5a) pasa a la dirección propia de la actividad.
  const ruta = rutaAula(resolvedUrl);
  if (ruta?.tab === 'activities' && !ruta.actividad && /^actividad=[^&]+$/.test(ruta.consulta)) {
    const nueva = aulaDesdeVieja(ruta.vieja);
    if (nueva) return redirigir(nueva);
  }
  if (safeDestination(resolvedUrl) === resolvedUrl) return { props: {} };
  const [, id, nombre = 'plan'] = /^\/aulas\/([^/?#]+)(?:\/([^/?#]+))?/.exec(resolvedUrl) ?? [];
  if (!id || !rutaAula(`/aulas/${id}`)) return redirigir('/mis-aulas');
  return redirigir(aulaHref(id, rutaAula(`/aulas/${id}/${nombre}`)?.tab));
}
