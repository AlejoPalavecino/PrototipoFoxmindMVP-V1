import type { Dispatch, SetStateAction } from 'react';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { Detail, Invitation } from '../../../../../../src/core/contracts/classrooms.ts';
import { formatAccessCode } from '../../../../../../src/core/domain/classrooms/access-code.ts';
import { generateClassroomCode, resendInvitation, revokeInvitation } from './members-api.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
type Confirmation = { title: string; text: string; run: () => Promise<void>; scope?: string } | null;
type Props = {
  part?:'code'|'invitations';
  api: ClassroomClient; id: string; room: Detail; busy: boolean; code: string | null;
  setCode: Dispatch<SetStateAction<string | null>>; setNotice: Dispatch<SetStateAction<string>>;
  setConfirm: Dispatch<SetStateAction<Confirmation>>; isCurrentRoom: () => boolean;
  invitations: Invitation[]; invitationAction: { busy: boolean; error: string };
  invitationResource: { status: string; error: string; reload: () => Promise<void> };
  action: (task: () => Promise<void>, section?: string) => Promise<void>;
};
export function ClassroomMembers({ api, id, room, busy, code, setCode, setNotice, setConfirm,part,
  isCurrentRoom, invitations, invitationAction, invitationResource, action }: Props) {
  const boton = claseBoton({ tamano: 'ch' });
  const estado = (invitation: Invitation) => invitation.acceptedAt ? 'Aceptada' : invitation.declinedAt ? 'Rechazada'
    : invitation.revokedAt ? 'Revocada' : new Date(invitation.expiresAt).getTime() < Date.now() ? 'Vencida' : 'Pendiente';
  const envio = (invitation: Invitation) => invitation.deliveryError === 'P5_INVITATION_STALE'
    ? 'Correo no enviado: la invitación ya no está activa.'
    : invitation.deliveryError ? 'No se pudo enviar el correo. Podés reenviar la invitación.'
    : invitation.deliveryStatus === 'COMPLETED' ? 'Correo aceptado para envío.' : 'Correo en cola de envío.';
  return (
    <div className="fmr-acceso" role="group" aria-label="Acceso e invitaciones al aula">
      {part !== 'invitations' ? (code ? (
        <div className="fmr-acceso-codigo">
          <code aria-label={`Código de acceso: ${formatAccessCode(code).replace('-', ' ')}`}>{formatAccessCode(code)}</code>
          <button type="button" className={boton} onClick={() => void action(async () => {
            await navigator.clipboard.writeText(code);
            if (isCurrentRoom()) setNotice('Código copiado.');
          })}><span>Copiar código</span></button>
        </div>
      ) : (
        <div className="fmr-acceso-codigo"><p>El código todavía no está disponible.</p>
          <button type="button" className={boton} disabled={busy || room.archived} onClick={() => setConfirm({
            title: 'Generar un código nuevo', text: 'El código anterior dejará de funcionar. Las inscripciones actuales se conservan.',
            run: async () => { const result = await generateClassroomCode(api, id); if (isCurrentRoom()) setCode(result.code); },
          })}>Generar código</button></div>
      )) : null}
      {part !== 'code' && (invitations.length > 0 || invitationResource.status === 'error') ? (
        <section className="fmr-acceso-invitaciones" aria-labelledby={`invitaciones-${id}`}>
          <h3 id={`invitaciones-${id}`}>Invitaciones enviadas</h3>
          {invitationResource.status === 'error' ? <p className="fmr-aula-aviso" data-tipo="error" role="alert">{invitationResource.error}{' '}
            <button type="button" className={boton} onClick={() => void invitationResource.reload()}>Reintentar</button></p> : null}
          {invitationAction.error ? <p className="fmr-aula-aviso" data-tipo="error" role="alert">{invitationAction.error}</p> : null}
          <ul aria-label="Estado de invitaciones enviadas">
            {invitations.map(invitation => (
              <li key={invitation.id}>
                <span>{invitation.recipient}<small>{estado(invitation)}</small><small>{envio(invitation)}</small></span>
                {!invitation.acceptedAt && !invitation.revokedAt && !invitation.declinedAt ? (
                  <div className="fmr-acceso-acciones">
                    <button type="button" className={boton} disabled={invitationAction.busy || room.archived} onClick={() => void action(async () => {
                      await resendInvitation(api, id, invitation.recipient);
                      if (!isCurrentRoom()) return;
                      setNotice('Invitación renovada.');
                      await invitationResource.reload();
                    }, 'invitations')}>Reenviar</button>
                    <button type="button" className={boton} disabled={invitationAction.busy || room.archived} onClick={() => setConfirm({
                      title: 'Revocar invitación', scope: 'invitations', text: 'Esta invitación dejará de permitir el ingreso al aula.',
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
