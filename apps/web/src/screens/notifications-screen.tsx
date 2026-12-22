import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Boton, ConfirmacionComoAviso, claseBoton, Nota, PaginaSesion } from '../../../shared-ui/rediseno/index.ts';
import { createWebClassroomClient } from '../application/clients/classroom-client.ts';
import { createWebAgendaClient } from '../application/clients/agenda-client.ts';
import { ArmazonRediseno } from '../application/navigation/armazon-rediseno.tsx';
import { authHref } from '../application/navigation/destinations';
import { createAccountClient, type AccountSession } from '../features/identity/index.ts';
import { Notifications } from '../features/notifications/index.ts';
import { NotificationReview, type ReviewTarget } from '../application/workflows/notification-review/NotificationReview.tsx';

const account = createAccountClient();
type OpenReview = { target: ReviewTarget; ownerId: string; trigger?: HTMLElement };
export function NotificationsScreen() {
  const router = useRouter();
  const [session, setSession] = useState<AccountSession>();
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [retry, setRetry] = useState(0);
  const [review, setReview] = useState<OpenReview | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState('');
  const sessionRequest = useRef<AbortController | null>(null);
  const main = useRef<HTMLElement>(null);
  const reviewRef = useRef<OpenReview | null>(null);
  const restore = useRef<{ trigger?: HTMLElement } | null>(null);

  const requireAccount = useCallback((code: string) => {
    sessionRequest.current?.abort();
    reviewRef.current = null;
    restore.current = null;
    setReview(null);
    setStatus('');
    setSession(undefined);
    void router.replace(authHref(code === 'EMAIL_VERIFICATION_REQUIRED' ? 'verify-email' : 'sign-in', '/notificaciones'));
  }, [router]);
  const api = useMemo(() => createWebClassroomClient(fetch, requireAccount), [requireAccount]);
  const agenda = useMemo(() => createWebAgendaClient(fetch, requireAccount), [requireAccount]);

  useEffect(() => {
    if (review || !restore.current) return;
    const { trigger } = restore.current;
    restore.current = null;
    const activeFilter = main.current?.querySelector<HTMLButtonElement>('.fmr-nt-lectura button[aria-pressed="true"]');
    if (trigger?.isConnected && !trigger.matches(':disabled')) trigger.focus({ preventScroll: true });
    else (activeFilter ?? main.current)?.focus({ preventScroll: true });
  }, [review]);

  function closeReview(expected: OpenReview, reload = false, message?: string) {
    if (reviewRef.current !== expected) return;
    reviewRef.current = null;
    // A confirmed write or revoked access can remove the originating row on refresh.
    restore.current = reload ? {} : { trigger: expected.trigger };
    if (reload) setRefresh(value => value + 1);
    if (message) setStatus(message);
    setReview(null);
  }

  useEffect(() => {
    if (!router.isReady) return;
    const controller = new AbortController();
    sessionRequest.current = controller;
    setError('');
    void account.session(controller.signal).then(current => {
      if (controller.signal.aborted) return;
      if (!current.authenticated) { requireAccount('AUTH_REQUIRED'); return; }
      if (!current.user.emailVerified) { requireAccount('EMAIL_VERIFICATION_REQUIRED'); return; }
      setSession(current);
    }).catch(failure => {
      if (!controller.signal.aborted) setError((failure as Error).message);
    });
    return () => controller.abort();
  }, [router.isReady, requireAccount, retry]);

  async function logout() {
    if (busy) return;
    setBusy(true);
    setError('');
    sessionRequest.current?.abort();
    try {
      await account.mutate('/auth/logout');
      requireAccount('AUTH_REQUIRED');
    } catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }

  // Corte 13: el contenido también es del rediseño; el detalle y el editor de Agenda se abren encima, sin capa propia.
  const contenido = <main id="notifications-main" className="fmr-nt-pantalla" ref={main} tabIndex={-1}>
    {error ? <Nota tono="error">{error} <Boton tamano="ch" onClick={() => setRetry(value => value + 1)}>Reintentar</Boton></Nota> : null}
    {session?.authenticated ? <>
      {status ? <ConfirmacionComoAviso texto={status} onMostrado={() => setStatus('')}><p className="fmr-nt-hecho" role="status">{status}</p></ConfirmacionComoAviso> : null}
      <Notifications key={session.user.id} api={api} refresh={refresh} presentation="center"
        role={session.user.accountRole} onNavigate={href => void router.push(href)}
        onReviewProjected={(target, trigger) => {
          const next = { target, trigger, ownerId: session.user.id };
          reviewRef.current = next;
          setStatus('');
          setReview(next);
        }}
        onSelect={id => void router.push(`/mis-aulas?notificacion=${encodeURIComponent(id)}`)} />
      {review?.ownerId === session.user.id ? <NotificationReview key={`notification-review:${session.user.id}`} target={review.target} api={api} agenda={agenda}
        onClose={reload => closeReview(review, reload)} onChanged={message => closeReview(review, true, message)} /> : null}
    </> : null}
  </main>;
  return <>
    <Head><title>Notificaciones · FoxMind</title></Head>
    {session?.authenticated ? <ArmazonRediseno key={session.user.id} user={session.user} actual="/notificaciones" principalId="notifications-main"
      onCerrarSesion={() => void logout()} cerrando={busy}>{contenido}</ArmazonRediseno>
      : <PaginaSesion principalId="notifications-main" error={error} onReintentar={<Boton variante="primario" onClick={() => setRetry(value => value + 1)}>Volver a intentar</Boton>}
        ingresar={<Link className={claseBoton({ variante: 'plano' })} href={authHref('sign-in', '/notificaciones')}>Iniciar sesión</Link>} />}
  </>;
}
