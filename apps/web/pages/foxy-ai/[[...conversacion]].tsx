// El segmento no se llama `chat`: Next mezcla los parámetros de la ruta con la consulta y taparía el `?chat=` viejo que hay que redirigir.
export { FoxyScreen as default } from '../../src/screens/foxy-screen';
export { foxyPageProps as getServerSideProps } from '../../src/application/server/account-page';
