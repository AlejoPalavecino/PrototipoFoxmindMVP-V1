import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import type { AccountSession, AccountUser } from '../api/account-client';
import type { AccountView } from '../model/account-view';
import { accessFieldError, type AccountMessage, type AccountSubmit } from '../model/form-types';
import { VerificationGuidance } from '../../../../../shared-ui/VerificationGuidance';
import { Boton, Campo, claseBoton, rediseñoFoxy } from '../../../../../shared-ui/rediseno/index';
import { FoxmindIcon } from '../../../../../shared-ui/index';
import { RegisterForm } from './register-form';
import { forgetRecoveryParam, RecoveryDialog } from './recovery-dialog';

interface FlowProps {
  view: AccountView; session?: AccountSession; user?: AccountUser; verified: boolean; classroomNext: string | null;
  nextAccountHref: (target: 'sign-in' | 'register' | 'verify-email') => string;
  locked: boolean; busy: boolean; hasToken: boolean; submit: AccountSubmit;
  message?: AccountMessage; signOut: ReactNode; load: () => Promise<void>;
  action: (path: string, fields: Record<string, string>, success: string, method?: string) => Promise<void>;
  /** Sólo en iniciar sesión: abre la recuperación al cargar, avisa al abrirla o cerrarla y recibe la respuesta para mostrarla. */
  recovering?: boolean; onRecovering?: (open: boolean) => void; recoveryStatus?: ReactNode;
  /** Sólo en la bienvenida: crear la primera aula o entrar con un código, que arma la pantalla porque llevan a Mis aulas con un pedido. */
  onFirstStep?: (step: FirstStep) => void;
}
type FirstStep = 'classroom' | 'code';
/** Qué hacer primero, según el rol, después de verificar el correo. */
const WELCOME = {
  teacher: 'Lo primero es armar un aula: le ponés nombre y cargás tu programa.',
  student: 'Si tu docente te pasó un código, usalo para entrar a su aula. También podés empezar por una carpeta de estudio propia.',
} as const;
const PASSWORD_HELP = 'Entre 16 y 128 caracteres. Podés usar espacios y cualquier idioma.';
const principal = claseBoton({ variante: 'primario', tamano: 'gr', ancho: true });
const Enlace = ({ href, children }: { href: string; children: ReactNode }) => <Link className="fmr-enlace" href={href}>{children}</Link>;
const Enviar = ({ busy, locked, children }: { busy: boolean; locked?: boolean; children: ReactNode }) =>
  <Boton type="submit" variante="primario" tamano="gr" ancho ocupado={busy} disabled={locked}>{children}</Boton>;
const Correo = ({ autoComplete, message }: { autoComplete: string; message?: AccountMessage }) =>
  <Campo id="email" name="email" label="Correo electrónico" autoComplete={autoComplete} inputMode="email" autoCapitalize="none" spellCheck={false} required
    {...accessFieldError(message, 'email')} />;

/** Formularios de las pantallas de acceso. Cada uno se muestra sólo en su vista y cuando ya se conoce la sesión. */
export function AccountFlowForms(props: FlowProps) {
  if (!props.session) return null;
  if (props.view === 'sign-in') return <Login {...props} />;
  if (props.view === 'register') return <RegisterForm locked={props.locked} busy={props.busy} submit={props.submit} message={props.message} nextAccountHref={props.nextAccountHref} />;
  if (props.view === 'verify-email') return <Verification {...props} />;
  if (props.view === 'recover-password') return <Recover {...props} />;
  return props.view === 'cancel-account-deletion' ? <CancelDeletion {...props} /> : null;
}

function Login({ user, verified, classroomNext, nextAccountHref, locked, busy, submit, message, recovering = false, onRecovering, recoveryStatus }: FlowProps) {
  const [open, setOpen] = useState(recovering);
  const trigger = useRef<HTMLButtonElement>(null);
  const toggle = (next: boolean) => {
    setOpen(next); onRecovering?.(next);
    if (!next) { forgetRecoveryParam(); requestAnimationFrame(() => trigger.current?.focus()); }
  };
  return <>
    {open ? <RecoveryDialog locked={locked} busy={busy} status={recoveryStatus} message={message} submit={submit} onClose={() => toggle(false)} /> : recoveryStatus}
    {user ? <p className="fmr-acceso-nota">Ya tenés una sesión abierta. <Enlace href={verified ? classroomNext ?? '/inicio' : nextAccountHref('verify-email')}>Continuar con mi cuenta</Enlace></p> : null}
    <form noValidate onSubmit={submit('/auth/login', 'Sesión iniciada.')}><fieldset disabled={locked}>
      <Correo autoComplete="username" message={open ? undefined : message} />
      <Campo id="password" name="password" label="Contraseña" password autoComplete="current-password" required {...accessFieldError(open ? undefined : message, 'password')} />
      <p className="fmr-acceso-fila"><button ref={trigger} type="button" className="fmr-enlace" aria-haspopup="dialog" onClick={() => toggle(true)}>Olvidé mi contraseña</button></p>
      <Enviar busy={busy}>{busy ? 'Iniciando sesión…' : 'Iniciar sesión'}</Enviar>
    </fieldset></form>
    <p className="fmr-acceso-otro">¿Todavía no tenés cuenta? <Enlace href={nextAccountHref('register')}>Crear cuenta</Enlace></p>
  </>;
}

/** Los primeros pasos de la bienvenida, por rol, como la maqueta. Sólo cuando no hay otro destino pedido (una invitación, Agenda o el perfil). */
function FirstSteps({ role, busy, onFirstStep }: { role: AccountUser['accountRole']; busy: boolean; onFirstStep?: (step: FirstStep) => void }) {
  const paso = claseBoton({ tamano: 'gr', ancho: true });
  const accion = (step: FirstStep, icon: 'plus' | 'key', label: string) => onFirstStep
    ? <li key={step}><button type="button" className={paso} disabled={busy} onClick={() => onFirstStep(step)}><FoxmindIcon name={icon} />{label}</button></li> : null;
  const pasos = role === 'teacher' ? [accion('classroom', 'plus', 'Crear mi primera aula')] : [accion('code', 'key', 'Entrar a un aula con un código'),
    <li key="folder"><Link className={paso} href="/carpetas-de-estudio?crear=1"><FoxmindIcon name="folder" />Crear una carpeta de estudio</Link></li>];
  return pasos.some(Boolean) ? <ul className="fmr-acceso-primeros" aria-label="Para empezar">{pasos}</ul> : null;
}

function Verification({ user, verified, classroomNext, nextAccountHref, locked, busy, hasToken, submit, message, signOut, load, action, onFirstStep }: FlowProps) {
  const destino = classroomNext === '/profile' ? 'Ir a Mi perfil' : classroomNext === '/agenda' ? 'Ir a Agenda' : classroomNext && classroomNext !== '/inicio' ? 'Ir a Mis Aulas' : 'Ir a Inicio';
  return <div className="fmr-acceso-pila">
    {hasToken ? <><h2>Confirmá tu dirección</h2><p>Al continuar se usa el enlace que abriste desde tu correo. El enlace vence después de una hora.</p>
      <form noValidate onSubmit={submit('/auth/email-verification/confirm', 'Tu correo está verificado. Ya podés continuar con tu cuenta.')}><Enviar busy={busy} locked={locked}>{busy ? 'Verificando…' : 'Confirmar verificación'}</Enviar></form></> : null}
    {user && !verified ? <><h2>Revisá tu correo</h2><p>Enviamos el enlace a <strong>{user.email}</strong>. Abrí el mensaje y confirmá la verificación.</p><p>Si recargás esta página después de abrir un enlace, volvé a abrir el mensaje original para usarlo.</p>
      <div className="fmr-acceso-acciones"><Boton variante="primario" disabled={locked} onClick={() => void action('/auth/email-verification/resend', {}, 'Solicitud aceptada. Revisá tu correo y usá el enlace más reciente.')}>{busy ? 'Enviando…' : 'Reenviar correo'}</Boton>
        <Boton disabled={locked} onClick={() => void load()}>Actualizar estado</Boton>{signOut}</div></> : null}
    {verified ? <><img className="fmr-acceso-fin" src={rediseñoFoxy.exito.src} alt="" width={rediseñoFoxy.exito.width} height={rediseñoFoxy.exito.height} />
      <h2>{`Tu cuenta está lista, ${user!.firstName}`}</h2><p role="status">Tu correo está verificado.</p><p>{WELCOME[user!.accountRole]}</p>
      {destino === 'Ir a Inicio' ? <FirstSteps role={user!.accountRole} busy={busy} onFirstStep={onFirstStep} /> : null}
      <Link className={principal} href={classroomNext ?? '/inicio'}>{destino}</Link><div className="fmr-acceso-acciones">{signOut}</div></> : null}
    {!user ? <><VerificationGuidance confirmed={Boolean(message && !message.error && !hasToken)} />
      <div className="fmr-acceso-acciones"><Link className={claseBoton({ variante: 'primario' })} href={nextAccountHref('sign-in')}>Iniciar sesión</Link><Enlace href={nextAccountHref('register')}>Crear cuenta</Enlace></div></> : null}
  </div>;
}

function Recover({ locked, busy, hasToken, submit, message }: FlowProps) {
  return <>
    {hasToken ? <form noValidate onSubmit={submit('/auth/password-recovery/confirm', 'Contraseña actualizada. Las sesiones anteriores se cerraron. Iniciá sesión con tu nueva contraseña.')}><fieldset disabled={locked}>
      <Campo id="newPassword" name="newPassword" label="Nueva contraseña" password autoComplete="new-password" required ayuda={PASSWORD_HELP}
        {...accessFieldError(message, 'newPassword')} />
      <Campo id="confirmPassword" name="confirmPassword" label="Repetir contraseña" password autoComplete="new-password" required
        {...accessFieldError(message, 'confirmPassword')} />
      <Enviar busy={busy}>{busy ? 'Actualizando contraseña…' : 'Confirmar nueva contraseña'}</Enviar>
    </fieldset></form> : <p>Para establecer tu contraseña, abrí el enlace original del correo. Si ya lo usaste, iniciá sesión; si venció, pedí uno nuevo.</p>}
    <div className="fmr-acceso-acciones"><Enlace href="/sign-in">Iniciar sesión</Enlace><Enlace href="/sign-in?recuperar=1">Solicitar otro enlace</Enlace></div>
  </>;
}

function CancelDeletion({ locked, busy, hasToken, submit, message }: FlowProps) {
  const done = Boolean(message && !message.error && !hasToken);
  return <>
    {hasToken ? <><p>Al continuar se usa el enlace que abriste desde tu correo y tu cuenta vuelve a estar disponible.</p>
      <form noValidate onSubmit={submit('/auth/account-deletion/cancel', 'Cancelaste la eliminación. Ya podés iniciar sesión con tu cuenta.')}><Enviar busy={busy} locked={locked}>{busy ? 'Cancelando…' : 'Cancelar la eliminación'}</Enviar></form></>
      : done ? null : <p>Para cancelar la eliminación, abrí el enlace original del correo. Si ya lo usaste, iniciá sesión.</p>}
    <div className="fmr-acceso-acciones"><Enlace href="/sign-in">Iniciar sesión</Enlace></div>
  </>;
}
