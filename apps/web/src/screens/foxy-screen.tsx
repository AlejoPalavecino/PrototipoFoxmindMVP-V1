import Head from 'next/head';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Boton, claseBoton, iniciales, PaginaSesion } from '../../../shared-ui/rediseno/index.ts';
import { createAccountClient, type AccountSession } from '../features/identity/index.ts';
import { authHref } from '../application/navigation/destinations';
import { getDocumentEntryPath, isFoxyDocument } from '../application/navigation/foxy-document-boundary';
import { createFoxyNavigationBridge } from '../application/navigation/foxy-navigation-bridge';
import { foxyHref, rutaFoxy } from '../application/navigation/foxy-rutas.ts';
import { ArmazonRediseno } from '../application/navigation/armazon-rediseno.tsx';
import { FoxyWorkspaceSession } from '../application/workflows/foxy-workspace/FoxyWorkspaceSession';

const account = createAccountClient();
/** Al volver de iniciar sesión, la misma conversación: `authHref` sólo acepta una dirección de Foxy válida. */
const aqui = () => (typeof window !== 'undefined' && typeof window.location.pathname === 'string' ? window.location.pathname : '/foxy-ai');
type Binding = { navigate: (href: string) => void; shouldBlock: () => boolean };
export function FoxyScreen() {
  const router = useRouter(), [session, setSession] = useState<AccountSession>(), [error, setError] = useState('');
  const [retry, setRetry] = useState(0), [boundary, setBoundary] = useState<'checking' | 'ready' | 'unavailable'>('checking');
  const root = useRef<HTMLDivElement>(null), bridge = useRef<ReturnType<typeof createFoxyNavigationBridge> | null>(null), binding = useRef<Binding | null>(null);
  const departed = useRef(false), [saliendo, setSaliendo] = useState(false);
  const register = useCallback((value: Binding | null) => { binding.current = value; }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const entry = getDocumentEntryPath(window.document);
    const native = createFoxyNavigationBridge({ window, shouldBlock: () => binding.current?.shouldBlock() ?? false,
      hidePresentation: () => { departed.current = true; if (root.current) root.current.hidden = true; binding.current = null; setSession(undefined); },
      onError: () => { binding.current = null; setSession(undefined); setBoundary('unavailable'); setError('No pudimos abrir Foxy AI.'); } });
    bridge.current = native; native.install();
    if (!entry) setBoundary('unavailable');
    else if (!isFoxyDocument(window.document)) { setBoundary('checking'); native.replace(foxyHref(typeof window.location.pathname === 'string' ? rutaFoxy(window.location.pathname)?.chat : null)); }
    else setBoundary('ready');
    return () => { binding.current = null; bridge.current = null; native.dispose(); };
  }, []);
  useEffect(() => { if (boundary === 'unavailable' && root.current) root.current.hidden = false; }, [boundary]);
  useEffect(() => {
    if (!router.isReady || boundary !== 'ready' || departed.current) return;
    let active = true;
    setSession(undefined); setError('');
    void (async () => {
      try {
        const current = await account.session();
        if (!active || departed.current) return;
        if (!current.authenticated) { bridge.current?.replace(authHref('sign-in', aqui())); return; }
        if (!current.user.emailVerified) { bridge.current?.replace(authHref('verify-email', aqui())); return; }
        if (current.user.accountRole !== 'teacher') { setError('Foxy AI está disponible para docentes.'); return; }
        setSession(current);
      } catch { if (active && !departed.current) setError('No pudimos comprobar tu sesión. Intentá nuevamente.'); }
    })();
    return () => { active = false; };
  }, [router.isReady, retry, boundary]);
  async function cerrarSesion() {
    if (saliendo) return;
    setSaliendo(true); setError('');
    try {
      await account.mutate('/auth/logout');
      binding.current = null; setSession(undefined);
      bridge.current?.replace(authHref('sign-in', aqui()));
    } catch { setError('No pudimos cerrar tu sesión. Intentá nuevamente.'); } finally { setSaliendo(false); }
  }
  const reintentar = boundary === 'unavailable' ? () => window.location.reload() : () => setRetry(value => value + 1);
  // Antes de abrir la conversación, la misma página de espera y error que el resto. Los enlaces son del documento: Foxy vive en el suyo.
  const contenido = session?.authenticated && boundary === 'ready' && !error ? <div className="fmr-foxy-isla">
    <main id="foxy-main" className="fmr-foxy-principal" tabIndex={-1}>
      <FoxyWorkspaceSession key={session.user.id} subjectId={session.user.id} onRegister={register}
        identity={{ avatarKey: session.user.avatarKey, initials: iniciales(session.user.firstName, session.user.lastName) }}
        onNavigate={href => bridge.current?.navigate(href)} onIdentityRequired={code => { binding.current = null; setSession(undefined);
          bridge.current?.replace(authHref(code === 'EMAIL_VERIFICATION_REQUIRED' ? 'verify-email' : 'sign-in', aqui())); }} />
    </main>
  </div> : <PaginaSesion principalId="foxy-main" error={boundary === 'unavailable' ? error || 'No pudimos abrir Foxy AI.' : error}
    onReintentar={<Boton variante="primario" onClick={reintentar}>Volver a intentar</Boton>}
    ingresar={error || boundary === 'unavailable' ? <a className={claseBoton({ variante: 'plano' })} href="/inicio">Ir a Inicio</a>
      : <a className={claseBoton({ variante: 'plano' })} href={authHref('sign-in', '/foxy-ai')}>Iniciar sesión</a>} />;
  return <div ref={root}>
    <Head><title>Foxy AI · FoxMind</title><meta name="description" content="Tu espacio docente Foxy AI." /></Head>
    {session?.authenticated && boundary === 'ready' ? <ArmazonRediseno key={session.user.id} user={session.user} actual="/foxy-ai" principalId="foxy-main"
      onCerrarSesion={() => void cerrarSesion()} cerrando={saliendo} onNavigate={href => { if (href !== '/foxy-ai') binding.current?.navigate(href); }}>{contenido}</ArmazonRediseno>
      : contenido}
  </div>;
}
