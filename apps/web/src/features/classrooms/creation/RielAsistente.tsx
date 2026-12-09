import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { learningCover } from '../../../../../shared-ui/parity-assets.ts';

export type PasoAsistente = { label: string; detail: string };

/**
 * Riel del asistente de aula con el rediseño (5h). Deja ir a cualquier paso ya alcanzado, hacia atrás o hacia adelante,
 * siempre que los pasos intermedios sigan siendo válidos: saltar no esquiva las reglas del asistente (AU-3).
 */
export function RielAsistente({ pasos, paso, alcanzado, bloqueado, puedeIr, onIr, portada, nombre, grupo }: {
  pasos: PasoAsistente[];
  paso: number;
  alcanzado: number;
  bloqueado: boolean;
  puedeIr: (destino: number) => boolean;
  onIr: (destino: number) => void;
  portada?: string;
  nombre?: string;
  grupo?: string;
}) {
  return (
    <aside className="fmr-asist-riel">
      <p className="fmr-asist-riel-titulo">Crear un aula</p>
      <ol className="fmr-asist-pasos" aria-label="Pasos para crear el aula">
        {pasos.map((item, index) => {
          const estado = index === paso ? 'ahora' : index <= alcanzado ? 'hecho' : 'pendiente';
          return (
            <li key={item.label} data-estado={estado}>
              <button
                type="button"
                disabled={bloqueado || index === paso || index > alcanzado || !puedeIr(index)}
                aria-current={index === paso ? 'step' : undefined}
                onClick={() => onIr(index)}
              >
                <b aria-hidden="true">{estado === 'hecho' ? <FoxmindIcon name="check" /> : index + 1}</b>
                <span>
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="fmr-asist-previa">
        <img src={learningCover(portada)} alt="" />
        <div>
          <small>Así se va a ver tu aula</small>
          <strong>{nombre || 'Tu próxima aula'}</strong>
          <span>{grupo || 'Un lugar para tu grupo'}</span>
        </div>
      </div>
      <p className="fmr-asist-priv">
        <FoxmindIcon name="lock" />
        Tu borrador es sólo tuyo.
      </p>
    </aside>
  );
}
