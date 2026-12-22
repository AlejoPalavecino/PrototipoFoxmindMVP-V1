import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Boton, claseBoton, PaginaSesion, useAvisosSiHay } from '../../../shared-ui/rediseno/index.ts';
import type { Classroom } from '../../../../src/core/contracts/classrooms.ts';
import type { HomeTarget } from '../../../../src/core/domain/home/home.ts';
import { createAccountClient, type AccountUser } from '../features/identity/index.ts';
import { createWebClassroomClient } from '../application/clients/classroom-client.ts';
import { createWebAgendaClient } from '../application/clients/agenda-client.ts';
import { createWebHomeClient } from '../application/clients/home-client.ts';
import { createTeacherSupportClient } from '../application/transport/teacher-support-client.ts';
import { ArmazonRediseno } from '../application/navigation/armazon-rediseno.tsx';
import { authHref, aulaDesdeVieja, classroomHomeHref } from '../application/navigation/destinations';
import { aulaHref } from '../application/navigation/aula-rutas.ts';
import { dejarPedido, type PedidoColeccion } from '../application/navigation/pedido-coleccion.ts';
import { InicioDocente, InicioEstudiante } from '../features/home/index.ts';
import { SemaforoDocente, TeacherSupportDialog } from '../features/teacher-support/index.ts';
import { createClassroomCollectionOperations } from '../features/classrooms/index.ts';
import { grantActivityResponse } from '../features/participation/index.ts';

const account = createAccountClient();
type Aulas = { de: string; teach: Classroom[]; study: Classroom[] };
// Lo que Inicio deja a Mis aulas (`PedidoColeccion`) sin la cuenta ni el destino, que agrega `pedirA`.
type Pedido = PedidoColeccion extends infer P ? P extends unknown ? Omit<P, 'userId' | 'destino'> : never : never;

/**
 * Inicio con el menú del rediseño (corte 4). Ya no vive dentro de la colección de aulas: crear un aula, unirse con
 * código y abrir las actividades llevan a Mis aulas con un pedido de una sola vez. El docente ve el Inicio del
 * rediseño (4c.3) y el estudiante, el suyo (4d.2). La ficha, el selector de aula y los avisos son del rediseño: la
 * pantalla ya no usa el tema anterior.
 */
/** Un fallo con sesión emerge como aviso (no desplaza el contenido) y, al cerrarse, deja el estado limpio. */
function AvisoDeInicio({ texto, alCerrar }: { texto: string; alCerrar: () => void }) {
  const avisar = useAvisosSiHay();
  const cerrar = useRef(alCerrar);
  cerrar.current = alCerrar;
  useEffect(() => { if (texto) avisar?.({ titulo: texto, tipo: 'error', alCerrar: () => cerrar.current() }); }, [avisar, texto]);
  return null;
}

export function InicioScreen() {
  const router = useRouter();
  const [user, setUser] = useState<AccountUser>();
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [retry, setRetry] = useState(0);
  const [aulas, setAulas] = useState<Aulas | null>(null);
  const sessionRequest = useRef<AbortController | null>(null);

  const requireAccount = useCallback((code: string) => {
    sessionRequest.current?.abort();
    setUser(undefined);
    void router.replace(authHref(code === 'EMAIL_VERIFICATION_REQUIRED' ? 'verify-email' : 'sign-in', '/inicio'));
  }, [router]);
  const api = useMemo(() => createWebClassroomClient(fetch, requireAccount), [requireAccount]);
  const agenda = useMemo(() => createWebAgendaClient(fetch, requireAccount), [requireAccount]);
  const home = useMemo(() => createWebHomeClient(fetch, requireAccount), [requireAccount]);
  const support = useMemo(() => createTeacherSupportClient(api), [api]);
  const operations = useMemo(() => createClassroomCollectionOperations(api), [api]);

  useEffect(() => {
    if (!router.isReady) return;
    const controller = new AbortController();
    sessionRequest.current = controller;
    void account.session(controller.signal).then(current => {
      if (controller.signal.aborted) return;
      if (!current.authenticated) { requireAccount('AUTH_REQUIRED'); return; }
      if (!current.user.emailVerified) { requireAccount('EMAIL_VERIFICATION_REQUIRED'); return; }
      if (current.user.accountRole !== 'teacher' && current.user.accountRole !== 'student') { setError('No pudimos comprobar el rol de tu cuenta.'); return; }
      setError('');
      setUser(current.user);
    }).catch(failure => { if (!controller.signal.aborted) setError((failure as Error).message); });
    return () => controller.abort();
  }, [router.isReady, requireAccount, retry]);

  // Las aulas sólo dan la cantidad de estudiantes de «Tus aulas» del docente: si fallan, Inicio sigue con sus módulos.
  useEffect(() => {
    if (user?.accountRole !== 'teacher') return;
    const controller = new AbortController();
    void api.call<{ teach: Classroom[]; study: Classroom[] }>('', undefined, undefined, controller.signal)
      .then(valor => { if (!controller.signal.aborted) setAulas({ de: user.id, teach: valor.teach ?? [], study: valor.study ?? [] }); })
      .catch(() => { /* Sin la lista, las tarjetas usan lo que trae /home. */ });
    return () => controller.abort();
  }, [api, user]);

  async function logout() {
    if (busy) return;
    setBusy(true); setError('');
    sessionRequest.current?.abort();
    try { await account.mutate('/auth/logout'); requireAccount('AUTH_REQUIRED'); }
    catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }

  const ir = (href: string) => { void router.push(href); };
  const pedirA = (destino: string, pedido: Pedido) => {
    if (user) dejarPedido({ ...pedido, userId: user.id, destino } as PedidoColeccion);
    ir(destino);
  };
  async function crearAula() {
    if (busy) return;
    setBusy(true); setError('');
    try { pedirA('/mis-aulas', { kind: 'draft', draft: await operations.createDraft() }); }
    catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }
  const abrir = (target: HomeTarget) => {
    if (target.kind === 'private-event') { ir(`/agenda?event=${encodeURIComponent(target.eventId)}&date=${encodeURIComponent(target.date)}`); return; }
    if (target.kind === 'study-folder') { ir(`/carpetas-de-estudio/${encodeURIComponent(target.folderId)}`); return; }
    if (target.kind === 'activity' && target.mode === 'respond') grantActivityResponse(target.classroomId, target.activityId);
    const vieja = classroomHomeHref(target);
    ir(aulaDesdeVieja(vieja) ?? vieja);
  };

  const docente = user?.accountRole === 'teacher' ? user : undefined;
  const estudiantes = Object.fromEntries((aulas?.de === user?.id ? aulas?.teach ?? [] : []).map(aula => [aula.id, aula.studentCount]));

  const principal = (hijos: ReactNode) => <main id="home-main" className="fmr-inicio-principal" tabIndex={-1}>
    <AvisoDeInicio texto={error} alCerrar={() => setError('')} />{hijos}
  </main>;
  const contenido = docente ? principal(<InicioDocente key={docente.id} displayName={`${docente.firstName} ${docente.lastName}`} subjectId={docente.id}
    homeClient={home} agendaClient={agenda} ocupado={busy} estudiantes={estudiantes}
    semaforo={<SemaforoDocente key={docente.id} client={support} renderFicha={(alumno, cerrar, revalidar) =>
      <TeacherSupportDialog student={alumno} client={support} onClose={cerrar} onRevoked={revalidar} />} />}
    onAction={abrir} onCreate={() => void crearAula()} onClassrooms={() => ir('/mis-aulas')} onAgenda={() => ir('/agenda')} />)
    : user ? principal(<InicioEstudiante key={user.id} displayName={`${user.firstName} ${user.lastName}`} subjectId={user.id}
      homeClient={home} agendaClient={agenda} ocupado={busy} onAction={abrir} onJoin={() => pedirA('/mis-aulas', { kind: 'join' })}
      onClassrooms={() => ir('/mis-aulas')} onAgenda={() => ir('/agenda')}
      onOpenActivities={id => ir(aulaHref(id, 'activities'))} />)
      : <PaginaSesion principalId="home-main" error={error} onReintentar={<Boton variante="primario" onClick={() => { setError(''); setRetry(value => value + 1); }}>Volver a intentar</Boton>}
        ingresar={<Link className={claseBoton({ variante: 'plano' })} href={authHref('sign-in', '/inicio')}>Iniciar sesión</Link>} />;
  return <>
    <Head><title>Inicio · FoxMind</title><meta name="description" content="Tus próximos pasos en FoxMind." /></Head>
    {user ? <ArmazonRediseno key={user.id} user={user} actual="/inicio" principalId="home-main"
      onCerrarSesion={() => void logout()} cerrando={busy}>{contenido}</ArmazonRediseno> : contenido}
  </>;
}
