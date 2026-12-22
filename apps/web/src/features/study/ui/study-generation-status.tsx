import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Boton, EsperaChat, MensajeFoxy, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import type { StudyGenerationRequest } from '../model/study-generation';
import { StudyError } from '../api/study-error';

export function StudyGenerationStatus({
  request,
  disabled,
  cancelling,
  onStop,
  onRetry,
  superseded = false,
  needsMaterial = false,
  onAddMaterial,
}: {
  request: StudyGenerationRequest;
  disabled: boolean;
  cancelling: boolean;
  onStop: () => void;
  onRetry: () => void;
  superseded?: boolean;
  needsMaterial?: boolean;
  onAddMaterial?: (launcher: HTMLButtonElement) => void;
}) {
  if (request.status === 'COMPLETE') return null;
  // Espera común del chat: puntos y el título; sin etapas, porque el servidor sólo informa «pendiente» (FX-5).
  if (request.status === 'PENDING')
    return <EsperaChat titulo={cancelling ? 'Deteniendo la preparación' : 'Foxy está preparando tu propuesta'}
      onDetener={onStop} deteniendo={cancelling} />;
  const message =
    request.status === 'CANCELLED'
      ? 'La preparación se detuvo. Tu idea sigue en esta conversación.'
      : request.status === 'INSUFFICIENT'
        ? 'Faltan materiales para preparar esta propuesta. Sumá las fuentes necesarias antes de reintentar.'
        : request.reason === 'INTERRUPTED'
          ? 'La preparación se interrumpió. Tu indicación está guardada y podés volver a intentarlo.'
          : 'No pudimos completar la propuesta. Tu indicación está guardada y podés reintentar.';
  return (
    <MensajeFoxy><Nota tono="aviso" como="div" rol={request.status === 'CANCELLED' ? 'status' : 'alert'}>
      <p>{request.errorCode ? new StudyError(request.errorCode, 429, request.quota).message : message}</p>
      {request.missingInformation?.length ? (
        <ul>
          {request.missingInformation.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : null}
      {superseded ? null : request.status === 'INSUFFICIENT' && needsMaterial && onAddMaterial ? (
        <Boton tamano="ch" onClick={event => onAddMaterial(event.currentTarget)}>
          <FoxmindIcon name="book" />
          Agregar material
        </Boton>
      ) : (
        <Boton tamano="ch" disabled={disabled} onClick={onRetry}>
          <FoxmindIcon name="refresh" />
          Reintentar
        </Boton>
      )}
    </Nota></MensajeFoxy>
  );
}
