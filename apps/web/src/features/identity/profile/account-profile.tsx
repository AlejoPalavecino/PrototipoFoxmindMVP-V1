import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ACCOUNT_AVATARS, accountAvatar, type AccountAvatarKey } from '../../../../../../src/core/domain/identity/account-avatar.ts';
import { AccountAvatar } from '../../../../../shared-ui/AccountAvatar';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Campo, Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index';
import type { AccountUser } from '../api/account-client';
import type { AccountSubmit } from '../model/form-types';

function nameError(value: string, name: 'nombre' | 'apellido') {
  if (!value.trim()) return `Completá tu ${name}.`;
  if ([...value].length > 80) return 'Usá hasta 80 caracteres.';
  if (/[\uD800-\uDFFF]/u.test(value)) return `Revisá los caracteres de tu ${name}.`;
  return '';
}

/**
 * Mi perfil, corte 13b: la tarjeta con cómo te ven en las aulas y «Tus datos».
 * El nombre sigue en dos campos (AC-4, PE-5), el correo es sólo de lectura (PE-1) y la imagen sale del catálogo de avatares (PE-2).
 */
export function AccountProfile({ profile, firstName, lastName, locked, busy, onFirstName, onLastName, submit }: {
  profile: AccountUser; firstName: string; lastName: string; locked: boolean; busy: boolean;
  onFirstName: (value: string) => void; onLastName: (value: string) => void; submit: AccountSubmit;
}) {
  const savedAvatar = profile.avatarKey ?? 'initials';
  const [avatarKey, setAvatarKey] = useState<AccountAvatarKey>(savedAvatar);
  const [picker, setPicker] = useState<AccountAvatarKey | null>(null);
  const [validate, setValidate] = useState(false);
  const firstField = useRef<HTMLInputElement>(null), lastField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setAvatarKey(savedAvatar); setPicker(null); setValidate(false);
  }, [profile.id, savedAvatar]);
  const dirty = firstName !== profile.firstName || lastName !== profile.lastName || avatarKey !== savedAvatar;
  const initials = [firstName, lastName].map(value => [...value.trim()][0] ?? '').join('').toLocaleUpperCase('es') || '·';
  const displayName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ') || 'Tu nombre';
  const role = profile.accountRole === 'teacher' ? 'Docente' : 'Estudiante';
  const errors = [nameError(firstName, 'nombre'), nameError(lastName, 'apellido')];
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked || !dirty) return;
    if (errors.some(Boolean)) {
      setValidate(true);
      (errors[0] ? firstField : lastField).current?.focus();
      return;
    }
    submit('/account', 'Guardaste los cambios de tu perfil.', 'PATCH')(event);
  }
  function discard() {
    onFirstName(profile.firstName);
    onLastName(profile.lastName);
    setAvatarKey(savedAvatar);
    setValidate(false);
    firstField.current?.focus();
  }
  return <>
    <form className="fmr-pf-datos" aria-labelledby="profile-details-heading" noValidate onSubmit={handleSubmit}>
      <fieldset disabled={locked}>
        <section className="fmr-pf-tarjeta fmr-pf-yo" aria-label="Vista previa de tu perfil">
          <AccountAvatar className="fmr-pf-av" avatarKey={avatarKey} initials={initials}/>
          <div className="fmr-pf-yo-texto"><p className="fmr-pf-nombre">{displayName}</p><p>{`${role} · ${profile.email}`}</p></div>
          <button type="button" className={claseBoton({ tamano: 'ch' })} aria-haspopup="dialog" onClick={() => setPicker(avatarKey)}>
            <FoxmindIcon name="edit"/>Cambiar avatar</button>
        </section>
        <section className="fmr-pf-tarjeta">
          <h2 id="profile-details-heading">Tus datos</h2>
          <input type="hidden" name="avatarKey" value={avatarKey}/>
          <div className="fmr-pf-campos">
            <Campo ref={firstField} id="firstName" name="firstName" label="Nombre" autoComplete="given-name" required value={firstName}
              ayuda="Hasta 80 caracteres." error={validate && errors[0] ? errors[0] : undefined} onChange={event => onFirstName(event.target.value)}/>
            <Campo ref={lastField} id="lastName" name="lastName" label="Apellido" autoComplete="family-name" required value={lastName}
              ayuda="Hasta 80 caracteres." error={validate && errors[1] ? errors[1] : undefined} onChange={event => onLastName(event.target.value)}/>
            <Campo id="profile-email" label="Correo electrónico" value={profile.email} readOnly autoComplete="email"
              ayuda="Es el correo con el que entrás. No se cambia desde acá."/>
          </div>
          <footer className="fmr-pf-pie">
            <p role="status">{busy ? 'Guardando tu perfil…' : dirty ? 'Tenés cambios sin guardar.' : 'Tu perfil está al día.'}</p>
            <div className="fmr-pf-acciones">
              <button type="button" className={claseBoton({ variante: 'plano' })} disabled={!dirty} onClick={discard}>Descartar cambios</button>
              <button type="submit" className={claseBoton({ variante: 'primario' })} disabled={!dirty}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
            </div>
          </footer>
        </section>
      </fieldset>
    </form>
    {picker !== null ? <Dialogo titulo="Elegí tu avatar" sub="El cambio se aplica cuando guardás el perfil." onClose={() => setPicker(null)} pie={<>
      <button type="button" className={claseBoton({ variante: 'plano' })} onClick={() => setPicker(null)}>Cancelar</button>
      <button type="button" className={claseBoton({ variante: 'primario' })} onClick={() => { setAvatarKey(picker); setPicker(null); }}>Usar este avatar</button>
    </>}>
      <div className="fmr-pf-elegido">
        <AccountAvatar className="fmr-pf-av" avatarKey={picker} initials={initials}/>
        <strong>{accountAvatar(picker).label}</strong>
      </div>
      <fieldset className="fmr-pf-avatares"><legend className="fmr-solo-lector">Opciones de avatar</legend>
        {ACCOUNT_AVATARS.map(avatar => <label key={avatar.key} className="fmr-pf-avatar">
          <input type="radio" name="profile-preview-avatar" value={avatar.key} checked={picker === avatar.key} onChange={() => setPicker(avatar.key)}/>
          <AccountAvatar className="fmr-pf-av-chico" avatarKey={avatar.key} initials={initials}/>
          <span>{avatar.label}</span>
        </label>)}
      </fieldset>
    </Dialogo> : null}
  </>;
}
