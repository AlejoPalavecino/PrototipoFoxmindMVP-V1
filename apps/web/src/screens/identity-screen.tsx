import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AccountError, createAccountClient, invalidAccountField, type AccountSession, type AccountUser } from '../features/identity/index';
import { authHref, safeDestination } from '../application/navigation/destinations';
import { dejarPedido } from '../application/navigation/pedido-coleccion.ts';
import { createWebClassroomClient } from '../application/clients/classroom-client.ts';
import { createClassroomCollectionOperations } from '../features/classrooms/index.ts';
import { FoxmindIcon } from '../../../shared-ui/index.ts';
import { AccesoAccesibilidad, TarjetaAccesibilidad } from '../application/accesibilidad/panel.tsx';
import { ArmazonRediseno, useSaldoArmazon } from '../application/navigation/armazon-rediseno.tsx';
import { aiCapabilityLabel } from '../application/navigation/ai-quota-labels.ts';
import { useSaldoCompartido } from '../application/navigation/saldo-compartido.ts';
declare global { interface Window { __foxmindTakeToken?: () => string | null } }
import { accountContent as content, proofViews, welcomeContent, type AccountView } from '../features/identity/index';
import { Boton, ConfirmacionComoAviso, claseBoton, rediseñoFoxy } from '../../../shared-ui/rediseno/index';
export type { AccountView } from '../features/identity/index';
const client = createAccountClient();

import { ACCESS_NOTICE, AccessFrame, AccountFlowForms, type AccountMessage } from '../features/identity/index';
import { AccountProfile, AccountSettings, SaldoPerfil } from '../features/identity/index';

/** El saldo que ya sigue el menú (D-P7): se lee dentro del armazón, sin otra suscripción. */
/** El resumen del saldo; «Ver en qué lo usé» abre el mismo panel que el menú. */
function SaldoDelArmazon() {
  const compartido = useSaldoCompartido();
  return <SaldoPerfil estado={useSaldoArmazon()} nombreHerramienta={aiCapabilityLabel} onVerDetalle={compartido?.ver} />;
}

export function AccountScreen({ view, accountDeletion = false }: { view: AccountView; accountDeletion?: boolean }) {
  const router = useRouter();
  const [session, setSession] = useState<AccountSession>();
  const [profile, setProfile] = useState<AccountUser>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<AccountMessage>();
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(0);
  const [hasToken, setHasToken] = useState(false);
  const token = useRef<string | null>(null);
  const tokenView = useRef<AccountView | null>(null);
  const status = useRef<HTMLDivElement>(null);
  // Lo que se edita del nombre, antes de guardarlo.
  const [names, setNames] = useState({ firstName: '', lastName: '' });
  // Mi perfil (corte 13b): el diálogo de eliminación muestra la respuesta adentro, y un pedido aceptado deja una página propia.
  const [deletion, setDeletion] = useState<'closed' | 'open' | 'requested'>('closed');
  const deletionOpen = deletion === 'open', deleted = deletion === 'requested';
  const leaving = useRef(false);
  const waitSeconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  const locked = busy || waitSeconds > 0 || loading;
  const user = session?.authenticated ? session.user : undefined;
  const verified = Boolean(user?.emailVerified);
  const [classroomNext, setClassroomNext] = useState<string | null>(null);
  useEffect(() => {
    if (!router.isReady) return;
    const requested = safeDestination(router.query.next);
    // The remembered value is only a bounded local classroom path, never proof
    // or identity. It survives reopening a verification email in this tab.
    try {
      if (requested) {
        sessionStorage.setItem('foxmind-classroom-next', JSON.stringify({ path: requested, expires: Date.now() + 30 * 60_000 }));
        setClassroomNext(requested);
      } else if (view === 'verify-email') {
        const saved = JSON.parse(sessionStorage.getItem('foxmind-classroom-next') ?? 'null');
        setClassroomNext(saved && saved.expires > Date.now() ? safeDestination(saved.path) : null);
      } else setClassroomNext(null);
    } catch { setClassroomNext(requested); }
  }, [router.isReady, router.query.next, view]);
  const nextAccountHref = (target: 'sign-in' | 'verify-email' | 'register') => authHref(target, classroomNext ?? (view === 'profile' ? '/profile' : null));
  const report = useCallback((error: unknown) => {
    const safe = error instanceof AccountError ? error : new AccountError('SERVICE_UNAVAILABLE', 503);
    setMessage({ error: true, text: safe.message });
    if (safe.code === 'AUTH_REQUIRED') { setSession({ authenticated: false }); setProfile(undefined); }
    if (safe.code === 'EMAIL_VERIFICATION_REQUIRED') {
      setProfile(undefined);
      setSession(current => current?.authenticated ? { authenticated: true, user: { ...current.user, emailVerified: false } } : current);
    }
    if (safe.retryAfter) { const current = Date.now(); setNow(current); setDeadline(current + safe.retryAfter * 1000); }
  }, []);
  const load = useCallback(async () => {
    setLoading(true);
    setMessage(undefined);
    try {
      const current = await client.session();
      setSession(current);
      if (view === 'profile' && current.authenticated && current.user.emailVerified) {
        const data = await client.read<AccountUser>('/account');
        setProfile(data); setNames({ firstName: data.firstName, lastName: data.lastName });
      } else setProfile(undefined);
    } catch (error) { report(error); }
    finally { setLoading(false); }
  }, [view, report]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    // Cooldowns and notices belong to the current form, not a subsequent route.
    setDeadline(0); setNow(Date.now()); setMessage(undefined);
    if (!proofViews.includes(view)) {
      token.current = null; tokenView.current = null; setHasToken(false);
    } else if (tokenView.current !== view) {
      // A proof opened for verification must never be offered as a recovery proof.
      token.current = window.__foxmindTakeToken?.() ?? null;
      tokenView.current = view;
      setHasToken(Boolean(token.current));
    }
  }, [view]);
  useEffect(() => {
    const receiveProof = () => {
      if (!proofViews.includes(view) || window.location.pathname !== `/${view}`) return;
      token.current = window.__foxmindTakeToken?.() ?? null;
      tokenView.current = view;
      setHasToken(Boolean(token.current)); setMessage(undefined);
    };
    window.addEventListener('foxmind:account-proof', receiveProof);
    return () => window.removeEventListener('foxmind:account-proof', receiveProof);
  }, [view]);
  useEffect(() => { if (message) status.current?.focus(); }, [message]);
  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadline]);
  async function action(path: string, fields: Record<string, string>, success: string, method = 'POST') {
    if (busy || loading || (waitSeconds > 0 && path !== '/auth/logout')) return;
    const invalid = invalidAccountField(fields);
    if (invalid) { setMessage({ error: true, text: invalid.text, field: invalid.field }); return; }
    setBusy(true); setMessage(undefined);
    try {
      const response = await client.mutate<AccountUser & { deleteAfter?: string }>(path, fields, method);
      if (response.session) setSession(response.session);
      setMessage({ error: false, text: success });
      if (path === '/account/deletion') {
        // The API closed every session and cleared the cookie; the account is blocked until the date it returned.
        setSession({ authenticated: false }); setProfile(undefined); setDeletion('requested');
        const date = response.result.deleteAfter ? new Date(response.result.deleteAfter).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
        setMessage({ error: false, text: `Pediste eliminar tu cuenta${date ? `. Se eliminará el ${date}` : ''}. Te enviamos un correo con un enlace para cancelar el pedido.` });
      }
      if (path === '/auth/login') {
        const next = response.session ?? await client.session();
        setSession(next);
        if (next.authenticated) {
          if (next.user.emailVerified && classroomNext) { try { sessionStorage.removeItem('foxmind-classroom-next'); } catch {} }
          await router.push(next.user.emailVerified ? classroomNext ?? '/inicio' : nextAccountHref('verify-email'));
        }
      } else if (path === '/auth/logout') {
        setSession({ authenticated: false }); setProfile(undefined);
        await router.push('/sign-in');
      } else if (path === '/account') {
        setProfile(response.result);
        setNames({ firstName: response.result.firstName, lastName: response.result.lastName });
      } else if (path.endsWith('/confirm') || path.endsWith('/cancel')) {
        token.current = null; setHasToken(false);
        if (path.includes('password-recovery')) setSession({ authenticated: false });
      }
      if (path === '/auth/register' || path === '/auth/password-recovery/request' || path.endsWith('/resend')) {
        const current = Date.now(); setNow(current); setDeadline(current + 60_000);
      }
    } catch (error) { report(error); }
    finally { setBusy(false); }
  }
  function submit(path: string, success: string, method = 'POST') {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = Object.fromEntries([...new FormData(form)].filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
      if (path === '/account/password' || path === '/auth/password-recovery/confirm') {
        if (!data.confirmPassword || data.newPassword !== data.confirmPassword) {
          setMessage({ error: true, text: 'Las contraseñas nuevas deben coincidir.', field: 'confirmPassword' }); return;
        }
        delete data.confirmPassword;
      }
      if (path === '/auth/register' && data.accountRole !== 'teacher' && data.accountRole !== 'student') {
        setMessage({ error: true, text: 'Elegí docente o estudiante para tu cuenta.' }); return;
      }
      if (path === '/account/deletion' && data.confirmation !== 'ELIMINAR') {
        setMessage({ error: true, text: 'Escribí ELIMINAR, en mayúsculas, para confirmar.' }); return;
      }
      if (path.endsWith('/confirm') || path.endsWith('/cancel')) {
        if (!token.current) { setMessage({ error: true, text: 'Abrí el enlace original del correo para continuar.' }); return; }
        data.token = token.current;
      }
      void action(path, data, success, method).then(() => {
        // Remove password values from the visible form after each request.
        form.querySelectorAll<HTMLInputElement>('input[data-password-field]').forEach(input => { input.value = ''; });
      });
    };
  }
  // Mi perfil sólo se ve con la cuenta verificada: sin sesión lleva a iniciarla y vuelve; sin verificar, a verificar el correo,
  // sin destino guardado, como el aviso anterior.
  // Después de pedir la eliminación o de cerrar la sesión desde acá, la pantalla no redirige: ya muestra o hace lo que corresponde.
  useEffect(() => {
    if (view !== 'profile' || loading || deleted || leaving.current || !session) return;
    if (!session.authenticated) void router.replace(authHref('sign-in', '/profile'));
    else if (!session.user.emailVerified) void router.replace('/verify-email');
  }, [view, loading, deleted, session, router]);
  const entry = view !== 'profile';
  // Bienvenida: crear la primera aula o entrar con un código llevan a Mis aulas con el mismo pedido de una vez que deja Inicio.
  async function firstStep(step: 'classroom' | 'code') {
    if (!user || busy) return;
    if (step === 'code') { dejarPedido({ kind: 'join', userId: user.id, destino: '/mis-aulas' }); await router.push('/mis-aulas'); return; }
    setBusy(true); setMessage(undefined);
    try {
      const draft = await createClassroomCollectionOperations(createWebClassroomClient(fetch)).createDraft();
      dejarPedido({ kind: 'draft', draft, userId: user.id, destino: '/mis-aulas' });
      await router.push('/mis-aulas');
    } catch (error) { setMessage({ error: true, text: (error as Error).message || 'No pudimos crear el aula. Probá de nuevo.' }); }
    finally { setBusy(false); }
  }
  const leave = () => { leaving.current = view === 'profile'; void action('/auth/logout', {}, 'Cerraste tu sesión.'); };
  const signOut = entry ? <Boton variante="plano" disabled={busy || loading} onClick={leave}>Cerrar sesión</Boton>
    : <button type="button" className={claseBoton({ tamano: 'ch' })} disabled={busy || loading} onClick={leave}><FoxmindIcon name="logout" />Cerrar sesión</button>;
  // A registration accepted by the server is announced inside the third stop, not twice,
  // and its resend cooldown has nothing to retry on that screen.
  const registered = view === 'register' && Boolean(message && !message.error);
  const notice = message && !registered
    ? <div ref={status} id={entry ? ACCESS_NOTICE : undefined} tabIndex={-1} role={message.error ? 'alert' : 'status'}
      className={entry ? `fmr-acceso-nota ${message.error ? 'fmr-acceso-nota-error' : 'fmr-acceso-nota-ok'}` : `fmr-pf-nota${message.error ? ' fmr-pf-nota-error' : ''}`}>{message.text}</div> : null;
  const answer = <>
    {notice}
    {waitSeconds > 0 && !registered ? <p className={entry ? 'fmr-acceso-espera' : 'fmr-pf-tenue'} role="status">Vas a poder volver a intentar en {waitSeconds} segundos.</p> : null}
  </>;
  // Con el correo ya verificado, la pantalla es la bienvenida. Sin sesión se sabe por la confirmación recién aceptada.
  const confirmed = Boolean(session && !user && message && !message.error && !hasToken);
  const welcome = view === 'verify-email' && (verified || confirmed);
  const texts = welcome ? welcomeContent(user, classroomNext) : content[view];
  const head = <Head><title>{`${welcome ? 'Tu cuenta está lista' : texts.title} · FoxMind`}</title><meta name="description" content="Accedé a tu cuenta FoxMind." /></Head>;
  if (view === 'profile') return <>{head}{profileScreen()}</>;
  // En iniciar sesión la respuesta la ubica el formulario: arriba de él o dentro de la recuperación, la que esté a la vista.
  const signIn = view === 'sign-in';
  const flow = <>
    {loading ? <p role="status" className="fmr-acceso-espera">Cargando tu cuenta…</p> : null}
    {signIn ? null : answer}
    {!loading && !session ? <div className="fmr-acceso-pila"><p>No se pudo comprobar tu sesión.</p>
      <Boton variante="primario" disabled={busy || waitSeconds > 0} onClick={() => void load()}>Volver a intentar</Boton></div> : null}
    <AccountFlowForms view={view} session={session} user={user} verified={verified} classroomNext={classroomNext} nextAccountHref={nextAccountHref}
      locked={locked} busy={busy} hasToken={hasToken} submit={submit} message={message} signOut={signOut} load={load} action={action}
      recovering={signIn && router.query.recuperar === '1'} recoveryStatus={signIn ? answer : undefined}
      onRecovering={() => { setMessage(undefined); setDeadline(0); }} onFirstStep={step => void firstStep(step)} />
  </>;
  return <>
    {head}
    <a className="skip-link" href="#main">Saltar al contenido</a>
    <AccessFrame view={view} welcome={welcome} title={texts.title} description={texts.description} busy={loading || busy}
      accesibilidad={<AccesoAccesibilidad lugar="esquina" />}>{flow}</AccessFrame>
  </>;

  /** Mi perfil y lo que era Configuración, en una sola pantalla dentro del armazón (PE-3). */
  function profileScreen() {
    if (deleted) return <main id="main" className="fmr-pf-adios">
      <img src={rediseñoFoxy.sillon.src} width={rediseñoFoxy.sillon.width} height={rediseñoFoxy.sillon.height} alt="" />
      <h1>Pediste eliminar tu cuenta</h1>
      {notice}
      <Link className={claseBoton({ variante: 'primario' })} href="/sign-in">Ir a iniciar sesión</Link>
    </main>;
    const ready = verified && profile && !loading;
    const screen = <main id="profile-main" className="fmr-pf-pantalla" tabIndex={-1} aria-busy={loading || busy}>
      <header className="fmr-pf-cab"><h1>Mi perfil</h1><p>{content.profile.description}</p></header>
      {deletionOpen ? null : message && !message.error
        ? <ConfirmacionComoAviso texto={message.text} onMostrado={() => setMessage(undefined)}>{answer}</ConfirmacionComoAviso> : answer}
      {loading ? <p role="status" className="fmr-pf-tenue">Cargando tu cuenta…</p> : null}
      {!loading && !session ? <div className="fmr-pf-error"><p>No se pudo comprobar tu sesión.</p>
        <button type="button" className={claseBoton({ tamano: 'ch' })} disabled={busy || waitSeconds > 0} onClick={() => void load()}>Volver a intentar</button></div> : null}
      {!loading && verified && !profile ? <div className="fmr-pf-error"><p>No pudimos cargar tus datos.</p>
        <button type="button" className={claseBoton({ tamano: 'ch' })} disabled={locked} onClick={() => void load()}>Volver a intentar</button></div> : null}
      {ready ? <>
        <AccountProfile profile={profile} firstName={names.firstName} lastName={names.lastName} locked={locked} busy={busy}
          onFirstName={firstName => setNames(current => ({ ...current, firstName }))} onLastName={lastName => setNames(current => ({ ...current, lastName }))} submit={submit} />
        <SaldoDelArmazon />
        <TarjetaAccesibilidad />
        <AccountSettings user={user!} locked={locked} busy={busy} submit={submit} signOut={signOut} accountDeletion={accountDeletion}
          deletionOpen={deletionOpen} onDeletionOpen={open => { setDeletion(open ? 'open' : 'closed'); setMessage(undefined); }} aviso={deletionOpen ? answer : undefined} />
      </> : null}
    </main>;
    if (!user || !verified) return screen;
    // El menú muestra el nombre y el avatar guardados, también los que se acaban de guardar acá.
    const shown = profile ? { ...user, firstName: profile.firstName, lastName: profile.lastName, avatarKey: profile.avatarKey } : user;
    return <ArmazonRediseno key={user.id} user={shown} actual="/profile" principalId="profile-main" onCerrarSesion={leave} cerrando={busy}>{screen}</ArmazonRediseno>;
  }
}
