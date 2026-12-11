import type { GetServerSidePropsContext } from 'next';
/** Configuración pasó a ser parte de Mi perfil (PE-3, corte 13b): la dirección vieja, también la de enlaces ya enviados, lleva ahí. */
export async function getServerSideProps({ res }: Pick<GetServerSidePropsContext, 'res'>) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  return { redirect: { destination: '/profile', permanent: false } };
}
export default function Settings() { return null; }
