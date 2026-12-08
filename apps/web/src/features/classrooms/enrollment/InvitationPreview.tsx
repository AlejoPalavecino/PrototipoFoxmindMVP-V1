import { learningCover } from '../../../../../shared-ui/parity-assets.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';

function invitationDate(value: string) {
  return new Date(value).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
}
/** El aula de una invitación en la revisión de avisos: portada, grupo, docente, qué ofrece y hasta cuándo vale. */
export function InvitationPreview({
  classroom,
  expiresAt,
}: {
  classroom: {
    name: string;
    subject?: string;
    division?: string;
    academicYear?: number;
    teacher: string;
    coverKey?: string;
  };
  expiresAt?: string;
}) {
  return (
    <>
      <div className="invite-detail-cover">
        <img src={learningCover(classroom.coverKey)} alt="" />
        {classroom.subject ? <span>{classroom.subject}</span> : null}
      </div>
      <div className="invite-detail-copy">
        <h3>{classroom.name}</h3>
        <p>
          {[classroom.division, classroom.academicYear ? `Ciclo ${classroom.academicYear}` : null]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <div className="invitation-person">
          <span className="avatar mint">
            {classroom.teacher
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map(part => part[0])
              .join('')}
          </span>
          <span>
            Tu docente
            <br />
            <b>{classroom.teacher}</b>
          </span>
        </div>
        <ul className="invite-benefits">
          <li>
            <FoxmindIcon name="book" />
            Un plan para saber por dónde seguir
          </li>
          <li>
            <FoxmindIcon name="folder" />
            Materiales y actividades en un solo lugar
          </li>
          <li>
            <FoxmindIcon name="users" />
            Un espacio para aprender con tu grupo
          </li>
        </ul>
        {expiresAt ? (
          <p className="invite-expiry">
            <FoxmindIcon name="clock" />
            Podés aceptar hasta el {invitationDate(expiresAt)}.
          </p>
        ) : null}
      </div>
    </>
  );
}
