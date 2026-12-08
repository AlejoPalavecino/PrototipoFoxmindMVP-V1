import Head from 'next/head';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import surface from '../application/shell/styles/classrooms-surface.module.css';
import { Notice } from '../../../shared-ui/feedback';
import type { Classroom } from '../../../../src/core/contracts/classrooms.ts';
import type { HomeTarget } from '../../../../src/core/domain/home/home.ts';
import { createAccountClient, type AccountUser } from '../features/identity/index.ts';
import { createWebClassroomClient } from '../application/clients/classroom-client.ts';
import { createWebAgendaClient } from '../application/clients/agenda-client.ts';
import { createWebHomeClient } from '../application/clients/home-client.ts';
import { createTeacherSupportClient } from '../application/transport/teacher-support-client.ts';
import { ArmazonRediseno } from '../application/navigation/armazon-rediseno.tsx';
import { authHref, classroomHomeHref } from '../application/navigation/destinations';
import { dejarPedido, type PedidoColeccion } from '../application/navigation/pedido-coleccion.ts';
import { Home } from '../features/home/index.ts';
import { TeacherSupportWidget } from '../features/teacher-support/index.ts';
import { classroomExperienceStyles as experience, createClassroomCollectionOperations } from '../features/classrooms/index.ts';
import { grantActivityResponse } from '../features/participation/index.ts';

const account = createAccountClient();
type Aulas = { de: string; teach: Classroom[]; study: Classroom[] };
// Lo que Inicio deja a Mis aulas (`PedidoColeccion`) sin la cuenta ni el destino, que agrega `pedirA`.
type Pedido = PedidoColeccion extends infer P ? P extends unknown ? Omit<P, 'userId' | 'destino'> : never : never;

/**
 * Inicio con el menú del rediseño (corte 4). Ya no vive dentro de la colección de aulas: crear un aula, unirse con
 * código y abrir las actividades llevan a Mis aulas con un pedido de una sola vez. El contenido conserva el tema
 * anterior hasta las partes de cada rol.
 */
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

  // Las aulas sólo dibujan la muestra de «Tus aulas»: si fallan, Inicio sigue con sus módulos.
  useEffect(() => {
    if (!user) return;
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
    ir(classroomHomeHref(target));
  };

  const contenido = <div id="foxmind-product" className="fm3d-theme">
    <div className={`p5-app fm3-classrooms ${surface.scope} ${experience.application} entry-home`}>
      <main id="home-main" className="p5-main" tabIndex={-1}>
        {error ? <Notice error>{error} <button onClick={() => { setError(''); if (!user) setRetry(value => value + 1); }}>{user ? 'Cerrar aviso' : 'Reintentar'}</button></Notice> : null}
        {user ? <Home key={user.id} accountRole={user.accountRole as 'teacher' | 'student'} displayName={`${user.firstName} ${user.lastName}`} subjectId={user.id}
          homeClient={home} agendaClient={agenda} api={api} busy={busy}
          teacherSupport={user.accountRole === 'teacher' ? <TeacherSupportWidget key={user.id} client={support} /> : undefined}
          data={{ teach: aulas?.de === user.id ? aulas.teach : [], study: aulas?.de === user.id ? aulas.study : [], drafts: [], invitations: [] }}
          onAction={abrir} onCreate={() => void crearAula()} onJoin={() => pedirA('/mis-aulas', { kind: 'join' })}
          onClassrooms={() => ir('/mis-aulas')} onAgenda={() => ir('/agenda')}
          onOpenActivities={id => pedirA(`/mis-aulas?aula=${encodeURIComponent(id)}`, { kind: 'activities', classroomId: id })} />
          : !error ? <Notice>Comprobando tu sesión…</Notice> : null}
      </main>
    </div>
  </div>;
  return <>
    <Head><title>Inicio · FoxMind</title><meta name="description" content="Tus próximos pasos en FoxMind." /></Head>
    {user ? <ArmazonRediseno key={user.id} user={user} actual="/inicio" principalId="home-main"
      onCerrarSesion={() => void logout()} cerrando={busy}>{contenido}</ArmazonRediseno> : contenido}
  </>;
}
