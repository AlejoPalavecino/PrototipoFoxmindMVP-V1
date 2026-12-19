import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { accessFieldError, type AccountMessage, type AccountSubmit } from '../model/form-types';
import { FoxmindIcon } from '../../../../../shared-ui/index';
import { Boton, Campo, TarjetasOpcion, type TarjetaOpcion } from '../../../../../shared-ui/rediseno/index';

const ROLES: readonly TarjetaOpcion[] = [
  { value: 'teacher', titulo: 'Docente', desc: 'Creás aulas y actividades. Corregís y das devoluciones.', icono: <FoxmindIcon name="clipboard" /> },
  { value: 'student', titulo: 'Estudiante', desc: 'Te unís a aulas con un código. Resolvés actividades y repasás.', icono: <FoxmindIcon name="book" /> },
];
export const REGISTER_ACCEPTED = 'Si los datos son válidos para crear una cuenta, vas a recibir un correo de verificación. '
  + 'Revisá también la carpeta de correo no deseado. Si ya tenés cuenta, podés iniciar sesión o recuperar el acceso.';

/** Registro en una sola pantalla. El pedido sigue siendo el único POST /auth/register que arma la pantalla de cuenta. */
export function RegisterForm({ locked, busy, submit, message, nextAccountHref }: {
  locked: boolean; busy: boolean; submit: AccountSubmit; message?: AccountMessage;
  nextAccountHref: (target: 'sign-in' | 'register' | 'verify-email') => string;
}) {
  const [role, setRole] = useState('');
  const [roleError, setRoleError] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const sent = Boolean(message && !message.error && sentTo !== null);
  useEffect(() => { if (sent && typeof document !== 'undefined') document.getElementById('register-sent-title')?.focus(); }, [sent]);
  const send = submit('/auth/register', REGISTER_ACCEPTED);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!role) {
      event.preventDefault(); setRoleError(true);
      if (typeof document !== 'undefined') document.getElementById('account-role-teacher')?.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(event.currentTarget) as unknown as Iterable<[string, FormDataEntryValue]>);
    setSentTo(typeof data.email === 'string' ? data.email.trim() : '');
    send(event);
  };

  if (sent) return <div className="fmr-acceso-enviado">
    <span className="fmr-acceso-sobre" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg></span>
    <h2 id="register-sent-title" tabIndex={-1}>Revisá tu correo</h2>
    <p role="status">{message?.text}</p>
    {sentTo ? <p className="fmr-acceso-correo">{sentTo}</p> : null}
    <ol>
      <li>Abrí el mensaje de FoxMind. Si no aparece, mirá en correo no deseado.</li>
      <li>Tocá el enlace dentro de la próxima hora.</li>
      <li>Después iniciá sesión para entrar a tu cuenta.</li>
    </ol>
    <p className="fmr-acceso-otro">¿Ya verificaste tu correo? <Link className="fmr-enlace" href={nextAccountHref('sign-in')}>Iniciar sesión</Link></p>
  </div>;

  return <>
    <form noValidate onSubmit={onSubmit}><fieldset disabled={locked}>
      <TarjetasOpcion id="account-role" name="accountRole" label="¿Cómo vas a usar FoxMind?" options={ROLES} value={role}
        onChange={value => { setRole(value); setRoleError(false); }} ayuda="No vas a poder cambiar el rol después." />
      {roleError ? <p className="fmr-falla" role="alert">Elegí si tu cuenta es docente o estudiante.</p> : null}
      <div className="fmr-acceso-dos">
        <Campo id="firstName" name="firstName" label="Nombre" autoComplete="given-name" required {...accessFieldError(message, 'firstName')} />
        <Campo id="lastName" name="lastName" label="Apellido" autoComplete="family-name" required {...accessFieldError(message, 'lastName')} />
      </div>
      <Campo id="email" name="email" label="Correo electrónico" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required
        {...accessFieldError(message, 'email')} />
      <Campo id="password" name="password" label="Contraseña" password autoComplete="new-password" required ayuda="Entre 16 y 128 caracteres. Podés usar espacios y cualquier idioma."
        {...accessFieldError(message, 'password')} />
      <p className="fmr-ayuda">Después te enviamos un correo para verificar tu cuenta.</p>
      <Boton type="submit" variante="primario" tamano="gr" ancho ocupado={busy}>{busy ? 'Creando cuenta…' : 'Crear cuenta'}</Boton>
    </fieldset></form>
    <p className="fmr-acceso-otro">¿Ya tenés cuenta? <Link className="fmr-enlace" href={nextAccountHref('sign-in')}>Iniciar sesión</Link></p>
  </>;
}
