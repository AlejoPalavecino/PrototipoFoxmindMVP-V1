import Head from 'next/head';
import Link from 'next/link';
import { claseBoton, PaginaSuelta } from '../../../shared-ui/rediseno/index.ts';

export function NoEncontradaScreen() {
  return <>
    <Head><title>No encontramos esta página · FoxMind</title></Head>
    <PaginaSuelta foxy="libros" titulo="No encontramos esta página" acciones={<Link className={claseBoton({ variante: 'primario' })} href="/inicio">Ir a Inicio</Link>}>
      Puede que el enlace esté incompleto o que la página ya no exista.
    </PaginaSuelta>
  </>;
}

/** Un enlace común, no `Link`: después de una falla conviene volver a cargar todo. */
export function FallaScreen() {
  return <>
    <Head><title>Algo falló · FoxMind</title></Head>
    <PaginaSuelta foxy="puf" titulo="Algo falló de nuestro lado" acciones={<a className={claseBoton({ variante: 'primario' })} href="/inicio">Volver a Inicio</a>}>
      Probá de nuevo en un momento. Lo que ya habías guardado sigue estando.
    </PaginaSuelta>
  </>;
}
