import type { ReactNode } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Campo, Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index';
import type { AccountUser } from '../api/account-client';
import type { AccountSubmit } from '../model/form-types';

const PASSWORD_HELP = 'Entre 16 y 128 caracteres. Podés usar espacios y cualquier idioma.';

/**
 * La parte de seguridad de Mi perfil (PE-3, corte 13b): contraseña, sesión y, con la bandera, el pedido de eliminación.
 * No tiene estado propio: la pantalla decide si el diálogo de eliminación está abierto y qué respuesta mostrar en él.
 */
export function AccountSettings({ user, locked, busy, submit, signOut, accountDeletion = false, deletionOpen = false, onDeletionOpen, aviso }: {
  user: AccountUser; locked: boolean; busy: boolean; submit: AccountSubmit; signOut: ReactNode; accountDeletion?: boolean;
  deletionOpen?: boolean; onDeletionOpen?: (open: boolean) => void; aviso?: ReactNode;
}) {
  return <>
    <section className="fmr-pf-tarjeta" aria-labelledby="password-heading">
      <h2 id="password-heading">Contraseña</h2>
      <p className="fmr-pf-tenue">Al cambiarla, tu sesión sigue abierta y se cierran las demás sesiones de tu cuenta.</p>
      <form className="fmr-pf-clave" noValidate onSubmit={submit('/account/password', 'Contraseña actualizada. Tu sesión continúa y las demás sesiones se cerraron.')}>
        <fieldset disabled={locked}>
          <Campo id="currentPassword" name="currentPassword" label="Contraseña actual" password autoComplete="current-password" required/>
          <div className="fmr-pf-campos">
            <Campo id="newPassword" name="newPassword" label="Nueva contraseña" password autoComplete="new-password" required ayuda={PASSWORD_HELP}/>
            <Campo id="confirmPassword" name="confirmPassword" label="Repetir contraseña" password autoComplete="new-password" required/>
          </div>
          <div className="fmr-pf-acciones">
            <button type="submit" className={claseBoton({ variante: 'primario' })}>{busy ? 'Actualizando…' : 'Cambiar contraseña'}</button>
          </div>
        </fieldset>
      </form>
    </section>
    <section className="fmr-pf-tarjeta" aria-labelledby="account-heading">
      <h2 id="account-heading">Tu cuenta</h2>
      <div className="fmr-pf-renglon">
        <span><strong>Cerrar sesión</strong><small>{`En este equipo. Entraste como ${user.email}.`}</small></span>
        {signOut}
      </div>
      {accountDeletion ? <AccountDeletion user={user} locked={locked} busy={busy} submit={submit} open={deletionOpen} onOpen={open => onDeletionOpen?.(open)} aviso={aviso}/> : null}
    </section>
  </>;
}

/** Account deletion (S8, C): only rendered when the web runs with ACCOUNT_DELETION_ENABLED=true. Sus reglas no cambian; sólo se pide desde un diálogo. */
function AccountDeletion({ user, locked, busy, submit, open, onOpen, aviso }: {
  user: AccountUser; locked: boolean; busy: boolean; submit: AccountSubmit; open: boolean; onOpen: (open: boolean) => void; aviso?: ReactNode;
}) {
  return <div className="fmr-pf-renglon">
    <span><strong id="deletion-heading">Eliminar mi cuenta</strong><small>Tenés 14 días para arrepentirte antes de que se borre.</small></span>
    <button type="button" className={`${claseBoton({ tamano: 'ch' })} fmr-pf-peligro`} aria-haspopup="dialog" disabled={locked} onClick={() => onOpen(true)}>
      <FoxmindIcon name="trash"/>Eliminar cuenta</button>
    {open ? <Dialogo titulo="¿Eliminar tu cuenta?" onClose={() => onOpen(false)} pie={<>
      <button type="button" className={claseBoton({ variante: 'plano' })} onClick={() => onOpen(false)}>Cancelar</button>
      <button type="submit" form="account-deletion-form" className={`${claseBoton()} fmr-pf-peligro`} disabled={locked}>{busy ? 'Enviando pedido…' : 'Eliminar mi cuenta'}</button>
    </>}>
      <div className="fmr-pf-borrar">
        <p>Tu cuenta queda bloqueada y se elimina a los 14 días. Hasta entonces podés cancelar el pedido con el enlace que te enviamos por correo.</p>
        <p>Tus espacios personales se borran. Lo que hiciste en las aulas, como entregas, notas y mensajes del muro, queda a nombre de «Cuenta eliminada».</p>
        {user.accountRole === 'teacher' ? <p>Si tenés aulas activas con estudiantes, archivalas antes. Tus aulas activas sin estudiantes se archivan al pedir la eliminación.</p> : null}
        {aviso}
        <form id="account-deletion-form" noValidate onSubmit={submit('/account/deletion', 'Pedido de eliminación registrado.')}>
          <fieldset disabled={locked}>
            <Campo id="deletion-password" name="password" label="Contraseña" password autoComplete="current-password" required/>
            <Campo id="deletion-confirmation" name="confirmation" label="Escribí ELIMINAR para confirmar" autoComplete="off" autoCapitalize="characters" spellCheck={false} required/>
          </fieldset>
        </form>
      </div>
    </Dialogo> : null}
  </div>;
}
