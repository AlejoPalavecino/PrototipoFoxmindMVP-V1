import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClassroomsApp, type CollectionDeparture } from '../application/workflows/classroom-collection/ClassroomsApp.tsx';
import { Boton, claseBoton, Nota, PaginaSesion, PaginaSuelta } from '../../../shared-ui/rediseno/index.ts';
import { createAccountClient, type AccountUser } from '../features/identity/index.ts';
import { createWebClassroomClient } from '../application/clients/classroom-client.ts';
import { authHref, safeDestination, classroomHomeDestination, origenFoxy } from '../application/navigation/destinations';
import { rutaFoxy, volverFoxyConsulta } from '../application/navigation/foxy-rutas.ts';
import { VolverFoxyContext } from '../application/navigation/volver-foxy.tsx';
import { aulaHref, rutaAula } from '../application/navigation/aula-rutas.ts';
import { createWebAgendaClient } from '../application/clients/agenda-client';
import { useAgendaTarget } from '../application/navigation/use-agenda-target.ts';
import { verPedido } from '../application/navigation/pedido-coleccion.ts';

const account = createAccountClient();
let departureNotice: { userId: string; message: string; feedback?: CollectionDeparture } | undefined;

export function ClassroomsScreen() {
  const router = useRouter();
  const [user, setUser] = useState<AccountUser>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [navigationNotice, setNavigationNotice] = useState('');
  const [navigationFeedback, setNavigationFeedback] = useState<CollectionDeparture>();
  const sessionRequest = useRef<AbortController | null>(null);
  const signingOut = useRef(false);
  const destination = safeDestination(router.asPath) ?? '/mis-aulas';
  // En `/aulas/<id>/<pestaña>` los validadores de destino leen la misma aula con la forma vieja.
  const ruta = rutaAula(destination);
  const vieja = ruta?.vieja ?? destination;
  const currentDestination = useRef(destination);
  currentDestination.current = destination;
  // Estable entre pestañas: si cambiara, los clientes se rehacen y el aula se vuelve a pedir.
  const currentRouter = useRef(router);
  currentRouter.current = router;
  const requireAccount = useCallback((code: string) => {
    sessionRequest.current?.abort();
    setUser(undefined);
    void currentRouter.current.replace(authHref(code === 'EMAIL_VERIFICATION_REQUIRED' ? 'verify-email' : 'sign-in', currentDestination.current));
  }, []);
  const api = useMemo(() => createWebClassroomClient(fetch, requireAccount), [requireAccount]);
  const agendaApi = useMemo(() => createWebAgendaClient(fetch, requireAccount), [requireAccount]);
  // «Volver a Foxy»: el origen llega en la dirección y se recuerda mientras la actividad siga abierta en esta aula.
  const origenUrl = origenFoxy(destination);
  const origenRecordado = useRef<{ aula: string; foxy: string } | null>(null);
  const aulaActual = ruta?.id ?? new URLSearchParams(vieja.split('?')[1]).get('aula');
  if (origenUrl && aulaActual) origenRecordado.current = { aula: aulaActual, foxy: origenUrl };
  else if (origenRecordado.current?.aula !== aulaActual) origenRecordado.current = null;
  const volverFoxy = origenRecordado.current?.foxy ?? null;
  const homeTarget = useMemo(() => classroomHomeDestination(vieja), [vieja]);
  // Las actividades que se abren adentro del aula ya están autorizadas: su dirección no se vuelve a comprobar (7b).
  const adentro = useRef(new Set<string>());
  const sinComprobar = ruta?.actividad && adentro.current.has(ruta.actividad) ? `/mis-aulas?${new URLSearchParams({ aula: ruta.id })}` : vieja;
  const target = useAgendaTarget(agendaApi, homeTarget ? '/mis-aulas' : sinComprobar, user?.id);
  // Cambiar de pestaña no vuelve a montar el aula: la dirección cambia en modo superficial y deja atrás el destino de entrada.
  // Atrás y Adelante: Next dibuja cada navegación como una transición de React, y si el historial se mueve
  // mientras otra está pendiente, cancela las dos. El aula puede no llegar a ver la pestaña intermedia y recibir otra vez
  // la de antes, sin enterarse de la vuelta. El `popstate` del navegador sí llega siempre: con él, el aula toma la
  // pestaña de la dirección real.
  const [vuelta, setVuelta] = useState<{ tab?: string; visit: number }>({ visit: 0 });
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const volver = () => setVuelta(anterior => ({ tab: rutaAula(window.location.pathname + window.location.search)?.tab, visit: anterior.visit + 1 }));
    window.addEventListener('popstate', volver);
    return () => window.removeEventListener('popstate', volver);
  }, []);
  const cambiarPestana = (tab: string, reemplazar: boolean) => {
    if (!ruta) return;
    // La actividad abierta (AT-1) se conserva mientras se siga en Actividades.
    const misma = tab === ruta.tab;
    const href = aulaHref(ruta.id, tab, misma ? ruta.consulta : '', misma ? ruta.actividad : undefined);
    // La dirección real, no `router.asPath`, que puede quedar atrás mientras Next termina una navegación.
    if (href === window.location.pathname + window.location.search) return;
    const opciones = { shallow: true, scroll: false };
    void (reemplazar ? router.replace(href, undefined, opciones) : router.push(href, undefined, opciones));
  };
  // La ficha de un estudiante es una dirección propia dentro de Estudiantes (5f.3); volver deja la tabla.
  const cambiarFicha = (estudiante: string | null) => {
    if (!ruta) return;
    void router.push(aulaHref(ruta.id, 'members', '', estudiante ?? undefined), undefined, { shallow: true, scroll: false });
  };
  // La actividad abierta es una dirección propia dentro de Actividades (7b); cerrarla vuelve a la lista.
  const cambiarActividad = (actividad: string | null) => {
    if (!ruta || ruta.tab !== 'activities') return;
    for (const id of [ruta.actividad, actividad]) if (id) adentro.current.add(id);
    if (!actividad) origenRecordado.current = null;
    const origen = actividad && volverFoxy ? volverFoxyConsulta(rutaFoxy(volverFoxy)?.chat) : '';
    const href = aulaHref(ruta.id, 'activities', origen, actividad ?? undefined);
    if (href !== router.asPath) void router.push(href, undefined, { shallow: true, scroll: false });
  };
  const load = useCallback(async () => {
    if (signingOut.current) return;
    sessionRequest.current?.abort();
    const controller = new AbortController(), { signal } = controller;
    sessionRequest.current = controller;
    setError('');
    try {
      const current = await account.session(signal);
      if (signal.aborted) return;
      if (!current.authenticated) { requireAccount('AUTH_REQUIRED'); return; }
      if (!current.user.emailVerified) { requireAccount('EMAIL_VERIFICATION_REQUIRED'); return; }
      if (current.user.accountRole !== 'teacher' && current.user.accountRole !== 'student') { setError('No pudimos comprobar el rol de tu cuenta. Vuelve a iniciar sesion o intenta de nuevo.'); return; }
      setUser(current.user);
    } catch (failure) { if (!signal.aborted) setError((failure as Error).message); }
    finally { if (sessionRequest.current === controller) sessionRequest.current = null; }
  }, [requireAccount]);
  useEffect(() => {
    if (router.isReady) void load();
    return () => sessionRequest.current?.abort();
  }, [load, router.isReady]);
  useEffect(() => {
    if (!user?.id || router.asPath !== '/mis-aulas') {
      setNavigationNotice(''); setNavigationFeedback(undefined);
      return;
    }
    setNavigationNotice(departureNotice?.userId === user.id ? departureNotice.message : '');
    setNavigationFeedback(departureNotice?.userId === user.id ? departureNotice.feedback : undefined);
    departureNotice = undefined;
  }, [router.asPath, user?.id]);

  async function logout() {
    if (signingOut.current) return;
    signingOut.current = true;
    sessionRequest.current?.abort();
    setBusy(true); setError('');
    try { await account.mutate('/auth/logout'); requireAccount('AUTH_REQUIRED'); }
    catch (failure) { setError((failure as Error).message); }
    finally { signingOut.current = false; setBusy(false); }
  }
  const invitation = destination.startsWith('/mis-aulas?invitacion=') ? destination.slice(destination.indexOf('=') + 1) : undefined;
  const volverAgenda = <Link className={claseBoton()} href="/agenda">Volver a Agenda</Link>;
  return <>
    <Head><title>Mis aulas · FoxMind</title><meta name="description" content="Tus aulas, borradores e invitaciones de FoxMind." /></Head>
    {user ? <>
      {error ? <Nota tono="error">{error}</Nota> : null}
      {target.requested && !target.target ? (target.error
        ? <PaginaSuelta foxy="puf" titulo="No pudimos abrir la actividad" acciones={<>
            <Boton variante="primario" onClick={target.reload}>Volver a intentar</Boton>{volverAgenda}</>}><span role="alert">{target.error}</span></PaginaSuelta>
        : <PaginaSuelta foxy="pensando" titulo="Abriendo la actividad" acciones={volverAgenda}><span role="status">Comprobando tu acceso…</span></PaginaSuelta>) :
      <VolverFoxyContext.Provider value={volverFoxy}><ClassroomsApp key={`${user.id}:${ruta ? ruta.id : destination}`} accountRole={user.accountRole} api={api}
        requestedInvitation={invitation} requestedTarget={target.target}
        onEnterClassroom={(id, tab) => router.push(aulaHref(id, tab))}
        requestedSection={ruta?.tab} historySection={vuelta} onSectionChange={cambiarPestana}
        requestedStudent={ruta?.estudiante} onStudentChange={ruta ? cambiarFicha : undefined}
        requestedActivity={ruta?.actividad} onActivityChange={ruta ? cambiarActividad : undefined}
        rediseno={{ user, onCerrarSesion: () => void logout(), cerrando: busy }}
        onResolveInvitation={invitation ? async message => {
          if (currentDestination.current !== destination) return false;
          const pending = { userId: user.id, message, feedback: {kind:'success' as const, collectionState:'active' as const} };
          departureNotice = pending;
          let navigated = false;
          try { navigated = await router.replace('/mis-aulas'); return navigated; }
          finally { if (!navigated && departureNotice === pending) departureNotice = undefined; }
        } : undefined}
        requestedHomeTarget={homeTarget ?? undefined} requestedIntent={verPedido(user.id, destination)}
        requestedNotification={destination.startsWith('/mis-aulas?notificacion=') ? destination.split('=')[1] : undefined}
        navigationNotice={navigationNotice} navigationFeedback={navigationFeedback} onNavigate={(presentation, message, feedback) => {
          const pending = message ? { userId: user.id, message, feedback } : undefined;
          departureNotice = pending;
          void router.push(presentation === 'home' ? '/inicio' : presentation === 'agenda' ? '/agenda' : '/mis-aulas')
            .then(navigated => { if (!navigated && departureNotice === pending) departureNotice = undefined; })
            .catch(() => { if (departureNotice === pending) departureNotice = undefined; });
        }} /></VolverFoxyContext.Provider>}
    </> : <PaginaSesion error={error} onReintentar={<Boton variante="primario" onClick={() => void load()}>Volver a intentar</Boton>}
      ingresar={<Link className={claseBoton({ variante: 'plano' })} href={authHref('sign-in', destination)}>Iniciar sesión</Link>} />}
  </>;
}
