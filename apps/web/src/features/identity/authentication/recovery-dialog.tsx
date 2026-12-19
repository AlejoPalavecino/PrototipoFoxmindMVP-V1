import type { ReactNode } from 'react';
import { accessFieldError, type AccountMessage, type AccountSubmit } from '../model/form-types';
import { Boton, Campo, Dialogo } from '../../../../../shared-ui/rediseno/index';

export const RECOVERY_ACCEPTED = 'Si existe una cuenta con ese correo, vas a recibir un enlace para recuperar el acceso. '
  + 'Revisá también la carpeta de correo no deseado.';

/** Quita `recuperar=1` de la dirección sin pasar por el router: así cerrar el diálogo no cuenta como navegar ni mueve el foco al título. */
export function forgetRecoveryParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('recuperar')) return;
  url.searchParams.delete('recuperar');
  const as = url.pathname + url.search;
  window.history.replaceState({ ...window.history.state, as, url: as }, '', as);
}

/** Recuperar la contraseña sin salir de iniciar sesión. La respuesta y la espera llegan en `status` y se ven adentro: lo de atrás queda inerte. */
export function RecoveryDialog({ locked, busy, status, message, submit, onClose }: {
  locked: boolean; busy: boolean; status: ReactNode; message?: AccountMessage; submit: AccountSubmit; onClose: () => void;
}) {
  return <Dialogo titulo="Recuperá tu acceso" sub="Te mandamos un enlace para elegir una contraseña nueva." onClose={onClose}>
    {status}
    <form noValidate onSubmit={submit('/auth/password-recovery/request', RECOVERY_ACCEPTED)}>
      <fieldset disabled={locked}>
        <Campo id="recoveryEmail" name="email" label="Correo de tu cuenta" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required
          {...accessFieldError(message, 'email')} />
      </fieldset>
      <div className="fmr-acceso-pie">
        <Boton variante="plano" onClick={onClose}>Cancelar</Boton>
        <Boton type="submit" variante="primario" ocupado={busy} disabled={locked}>{busy ? 'Solicitando enlace…' : 'Enviar enlace de recuperación'}</Boton>
      </div>
    </form>
  </Dialogo>;
}
