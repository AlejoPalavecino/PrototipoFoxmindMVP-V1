import type { GetServerSidePropsContext } from 'next';
import { safeDestination } from '../navigation/destinations';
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
