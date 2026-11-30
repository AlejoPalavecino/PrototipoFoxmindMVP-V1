import type { ReactNode } from 'react';
import type { AccountUser } from '../api/account-client';
import type { AccountSubmit } from '../model/form-types';
import { AccountField } from '../controls/account-field';
import { Button } from '../../../../../shared-ui/primitives/button';

export function AccountSettings({ user, locked, busy, submit, signOut, accountDeletion = false }: {
  user: AccountUser; locked: boolean; busy: boolean; submit: AccountSubmit; signOut: ReactNode; accountDeletion?: boolean;
}) {
  return <>
    <section className="password-section fm3d-account-card" aria-labelledby="password-heading">
      <h2 id="password-heading">Contraseña</h2>
      <p>Tu sesión se renovará y se cerrarán las demás sesiones de tu cuenta.</p>
      <form noValidate onSubmit={submit('/account/password', 'Contraseña actualizada. Tu sesión continúa y las demás sesiones se cerraron.')}>
        <fieldset disabled={locked}>
          <AccountField name="currentPassword" label="Contraseña actual" password autoComplete="current-password" />
          <AccountField name="newPassword" label="Nueva contraseña" password autoComplete="new-password" />
          <AccountField name="confirmPassword" label="Repetir contraseña" password autoComplete="new-password" />
          <Button type="submit">{busy ? 'Actualizando…' : 'Cambiar contraseña'}</Button>
        </fieldset>
      </form>
    </section>
    <section className="fm3d-account-card br-account-session"><div><h2>Sesión actual</h2><p>{user.email}</p></div>{signOut}</section>
    {accountDeletion ? <AccountDeletion user={user} locked={locked} busy={busy} submit={submit} /> : null}
  </>;
}

/** Account deletion (S8, C): only rendered when the web runs with ACCOUNT_DELETION_ENABLED=true. */
function AccountDeletion({ user, locked, busy, submit }: { user: AccountUser; locked: boolean; busy: boolean; submit: AccountSubmit }) {
  return <section className="password-section fm3d-account-card" aria-labelledby="deletion-heading">
    <h2 id="deletion-heading">Eliminar cuenta</h2>
    <p>Tu cuenta queda bloqueada y se elimina a los 14 días. Hasta entonces podés cancelar el pedido con el enlace que te enviamos por correo.</p>
    <p>Tus espacios personales se borran. Lo que hiciste en las aulas, como entregas, notas y mensajes del muro, queda a nombre de «Cuenta eliminada».</p>
    {user.accountRole === 'teacher' ? <p>Si tenés aulas activas con estudiantes, archivalas antes. Tus aulas activas sin estudiantes se archivan al pedir la eliminación.</p> : null}
    <form noValidate onSubmit={submit('/account/deletion', 'Pedido de eliminación registrado.')}>
      <fieldset disabled={locked}>
        <AccountField name="password" label="Contraseña" password autoComplete="current-password" />
        <AccountField name="confirmation" label="Escribí ELIMINAR para confirmar" autoComplete="off" />
        <Button type="submit" variant="outline">{busy ? 'Enviando pedido…' : 'Eliminar mi cuenta'}</Button>
      </fieldset>
    </form>
  </section>;
}
