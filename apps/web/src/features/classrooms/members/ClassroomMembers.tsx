import type { Dispatch, SetStateAction } from 'react';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail, Invitation } from '../../../../../../src/core/contracts/classrooms.ts';
import { formatAccessCode } from '../../../../../../src/core/domain/classrooms/access-code.ts';
import { generateClassroomCode, resendInvitation, revokeInvitation } from './members-api.ts';
import { claseBoton, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import type { ConfirmacionAula } from '../confirmacion.ts';
import { CodigoAula } from './CodigoAula.tsx';
type Props = {
  part?:'code'|'invitations';
  /** «Invitar por correo», al lado del código. */
  onInvite?: () => void;
  api: ClassroomClient; id: string; room: Detail; busy: boolean; code: string | null;
  setCode: Dispatch<SetStateAction<string | null>>; setNotice: Dispatch<SetStateAction<string>>;
  setConfirm: Dispatch<SetStateAction<ConfirmacionAula>>; isCurrentRoom: () => boolean;
  invitations: Invitation[]; invitationAction: { busy: boolean; error: string };
  invitationResource: { status: string; error: string; reload: () => Promise<void> };
  action: (task: () => Promise<void>, section?: string) => Promise<void>;
};
export function ClassroomMembers({ api, id, room, busy, code, setCode, setNotice, setConfirm, part, onInvite,
  isCurrentRoom, invitations, invitationAction, invitationResource, action }: Props) {
  const boton = claseBoton({ tamano: 'ch' });
  const estado = (invitation: Invitation) => invitation.acceptedAt ? 'Aceptada' : invitation.declinedAt ? 'Rechazada'
    : invitation.revokedAt ? 'Revocada' : new Date(invitation.expiresAt).getTime() < Date.now() ? 'Vencida' : 'Pendiente';
  const envio = (invitation: Invitation) => invitation.deliveryError === 'P5_INVITATION_STALE'
    ? 'Correo no enviado: la invitación ya no está activa.'
    : invitation.deliveryError ? 'No se pudo enviar el correo. Podés reenviar la invitación.'
    : invitation.deliveryStatus === 'COMPLETED' ? 'Correo aceptado para envío.' : 'Correo en cola de envío.';
  const pedirCodigo = () => setConfirm({
    title: code ? '¿Generar un código nuevo?' : '¿Generar el código del aula?', confirmLabel: 'Generar código',
    text: code ? `El código ${formatAccessCode(code)} deja de funcionar. Quienes ya están en el aula no pierden el acceso.`
      : 'Con ese código tus estudiantes entran al aula. Si había uno anterior, deja de funcionar.',
    run: async () => {
      const result = await generateClassroomCode(api, id);
      if (!isCurrentRoom()) return;
      setCode(result.code);
      setNotice('Código nuevo listo.');
    },
  });
  return (
    <div className="fmr-aula-acceso" role="group" aria-label="Acceso e invitaciones al aula">
      {part !== 'invitations' ? (
        <div className="fmr-aula-acceso-codigo">
          {code ? <CodigoAula codigo={code} /> : <p>El código todavía no está disponible.</p>}
          {onInvite ? <button type="button" className={claseBoton({})} disabled={busy || room.archived} onClick={onInvite}>
            <FoxmindIcon name="users" />Invitar por correo</button> : null}
          <button type="button" className={claseBoton({ variante: 'plano' })} disabled={busy || room.archived} onClick={pedirCodigo}>
            <FoxmindIcon name="refresh" />{code ? 'Generar un código nuevo' : 'Generar código'}</button>
        </div>
      ) : null}
      {part !== 'code' && (invitations.length > 0 || invitationResource.status === 'error') ? (
        <section className="fmr-aula-acceso-invitaciones" aria-labelledby={`invitaciones-${id}`}>
          <h3 id={`invitaciones-${id}`}>Invitaciones enviadas</h3>
          {invitationResource.status === 'error' ? <Nota tono="error">{invitationResource.error}{' '}
            <button type="button" className={boton} onClick={() => void invitationResource.reload()}>Reintentar</button></Nota> : null}
          {invitationAction.error ? <Nota tono="error">{invitationAction.error}</Nota> : null}
          <ul aria-label="Estado de invitaciones enviadas">
            {invitations.map(invitation => (
              <li key={invitation.id}>
                <span>{invitation.recipient}<small>{estado(invitation)}</small><small>{envio(invitation)}</small></span>
                {!invitation.acceptedAt && !invitation.revokedAt && !invitation.declinedAt ? (
                  <div className="fmr-aula-acceso-acciones">
                    <button type="button" className={boton} disabled={invitationAction.busy || room.archived} onClick={() => void action(async () => {
                      await resendInvitation(api, id, invitation.recipient);
                      if (!isCurrentRoom()) return;
                      setNotice('Invitación renovada.');
                      await invitationResource.reload();
                    }, 'invitations')}>Reenviar</button>
                    <button type="button" className={boton} disabled={invitationAction.busy || room.archived} onClick={() => setConfirm({
                      title: '¿Revocar esta invitación?', scope: 'invitations', confirmLabel: 'Revocar',
                      text: `${invitation.recipient} ya no va a poder entrar con ella. Podés invitarlo de nuevo cuando quieras.`,
                      run: async () => {
                        await revokeInvitation(api, id, invitation.id);
                        await invitationResource.reload();
                      },
                    })}>Revocar</button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
