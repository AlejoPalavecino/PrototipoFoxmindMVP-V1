import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AgendaRediseno } from '../features/agenda/index.ts';
import { Boton, claseBoton } from '../../../shared-ui/rediseno/index.ts';
import { ArmazonRediseno } from '../application/navigation/armazon-rediseno.tsx';
import { createAccountClient, type AccountSession } from '../features/identity/index.ts';
import { createWebAgendaClient } from '../application/clients/agenda-client.ts';
import { authHref } from '../application/navigation/destinations';
import { aulaHref } from '../application/navigation/aula-rutas.ts';
import { parseAgendaEventTarget, parseAgendaViewTarget } from '../application/navigation/agenda-target.ts';

const account = createAccountClient();
function useAgendaSession() {
  const router = useRouter();
  const [session, setSession] = useState<AccountSession>(),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const requireAccount = useCallback(
    (code: string) => {
      setSession(undefined);
      void router.replace(authHref(code === 'EMAIL_VERIFICATION_REQUIRED' ? 'verify-email' : 'sign-in', '/agenda'));
    },
    [router],
  );
  const load = useCallback(async () => {
    setError('');
    try {
      const current = await account.session();
      if (!current.authenticated) {
        requireAccount('AUTH_REQUIRED');
        return;
      }
      if (!current.user.emailVerified) {
        requireAccount('EMAIL_VERIFICATION_REQUIRED');
        return;
      }
      setSession(current);
    } catch (failure) {
      setError((failure as Error).message);
    }
  }, [requireAccount]);
  useEffect(() => {
    if (router.isReady) void load();
  }, [load, router.isReady]);
  const logout = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await account.mutate('/auth/logout');
      requireAccount('AUTH_REQUIRED');
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { session, error, busy, load, logout, requireAccount };
}
export function AgendaScreen() {
  const router = useRouter(),
    identity = useAgendaSession();
  const api = useMemo(() => createWebAgendaClient(fetch, identity.requireAccount), [identity.requireAccount]);
  const requestedEvent = parseAgendaEventTarget(router.query);
  const requestedView = parseAgendaViewTarget(router.query);
  const session = identity.session?.authenticated ? identity.session : null;
  const enlaceInvalido = router.isReady && Object.keys(router.query).length > 0 && !requestedEvent && !requestedView;
  // Corte 12: la agenda vive en el armazón del rediseño, como Notificaciones e Inicio.
  return <>
    <Head>
      <title>Agenda · FoxMind</title>
      <meta name="description" content="Tu calendario privado y los próximos plazos de tus aulas." />
    </Head>
    {session ? <ArmazonRediseno key={session.user.id} user={session.user} actual="/agenda" principalId="agenda"
      onCerrarSesion={() => void identity.logout()} cerrando={identity.busy}>
      <AgendaRediseno
        key={session.user.id}
        api={api}
        requestedEvent={requestedEvent}
        requestedView={requestedView}
        role={session.user.accountRole}
        avisos={<>
          {identity.error ? <p className="fmr-ag-aviso" data-tipo="error" role="alert">{identity.error}</p> : null}
          {enlaceInvalido ? <p className="fmr-ag-aviso" data-tipo="error" role="alert">El enlace de Agenda no es válido. Podés consultar tu calendario.</p> : null}
        </>}
        onCreateLinkConsumed={() => {
          void router.replace('/agenda', undefined, { shallow: true });
        }}
        onEventSelected={target => {
          if (target)
            void router.push({ pathname: '/agenda', query: { event: target.eventId, date: target.date } }, undefined, { shallow: true });
          else if (router.query.event) void router.push('/agenda', undefined, { shallow: true });
        }}
        onOpen={target => {
          void router.push(aulaHref(target.classroomId, 'activities', '', target.activityId ?? undefined));
        }}
      />
    </ArmazonRediseno> : <main id="agenda" className="fmr-ag fmr-ag-sesion">
      {identity.error ? <p className="fmr-ag-aviso" data-tipo="error" role="alert">
        {identity.error} <Boton tamano="ch" onClick={() => void identity.load()}>Volver a intentar</Boton>
      </p> : <p className="fmr-ag-nota" role="status">Comprobando tu sesión…</p>}
      <Link className={claseBoton({ variante: 'plano' })} href={authHref('sign-in', '/agenda')}>Iniciar sesión</Link>
    </main>}
  </>;
}
