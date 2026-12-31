import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Boton, EsperaChat, MensajeFoxy, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import type { StudyGenerationRequest } from '../model/study-generation';
import { StudyError } from '../api/study-error';
import { hojaDelPedido, tituloEspera } from '../conversations/presentation/study-pedido.tsx';

/** Lo que el servidor prueba (FX-5): guardó el pedido y lo está preparando. */
export const etapasPedido = ['Pedido recibido', 'Preparándolo'] as const;

export function StudyGenerationStatus({
  request,
  disabled,
  cancelling,
  onStop,
  onRetry,
  superseded = false,
  needsMaterial = false,
  onAddMaterial,
  onRevisar,
  temas = new Map(),
}: {
  request: StudyGenerationRequest;
  disabled: boolean;
  cancelling: boolean;
  onStop: () => void;
  onRetry: () => void;
  superseded?: boolean;
  needsMaterial?: boolean;
  onAddMaterial?: (launcher: HTMLButtonElement) => void;
  /** Abre la herramienta como quedó, para cambiar lo que haga falta. */
  onRevisar?: () => void;
  temas?: ReadonlyMap<string, string>;
}) {
  if (request.status === 'COMPLETE') return null;
  if (request.status === 'PENDING')
    return <EsperaChat titulo={cancelling ? 'Deteniendo la preparación' : tituloEspera(request.kind)} etapas={etapasPedido} actual={1}
      onDetener={onStop} deteniendo={cancelling} {...hojaDelPedido(request, temas)} />;
  const message =
    request.status === 'CANCELLED'
      ? 'Detuviste la preparación. Tu pedido quedó guardado tal como lo armaste.'
      : request.status === 'INSUFFICIENT'
        ? 'Con estos materiales no me alcanza. Sumá o cambiá las fuentes y volvé a intentar.'
        : request.reason === 'INTERRUPTED'
          ? 'La preparación se interrumpió. Tu pedido quedó guardado tal como lo armaste.'
          : 'Foxy no pudo terminar. Tu pedido quedó guardado tal como lo armaste.';
  return (
    <MensajeFoxy><div className="fmr-foxy-fallo"><Nota tono="aviso" como="div" rol={request.status === 'CANCELLED' ? 'status' : 'alert'}>
      <p>{request.errorCode ? new StudyError(request.errorCode, 429, request.quota).message : message}</p>
      {request.missingInformation?.length ? (
        <ul>
          {request.missingInformation.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : null}
    </Nota>
      {!superseded && <div className="fmr-acc">
        {request.status === 'INSUFFICIENT' && needsMaterial && onAddMaterial ? <Boton tamano="ch" variante="primario" onClick={event => onAddMaterial(event.currentTarget)}>
          <FoxmindIcon name="book" />
          Agregar material
        </Boton> : <Boton tamano="ch" variante="primario" disabled={disabled} onClick={onRetry}>
          <FoxmindIcon name="refresh" />
          Volver a intentar
        </Boton>}
        {onRevisar && <Boton tamano="ch" disabled={disabled} onClick={onRevisar}>Revisar el pedido</Boton>}
      </div>}
    </div></MensajeFoxy>
  );
}
