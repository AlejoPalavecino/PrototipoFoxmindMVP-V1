import { FoxmindIcon } from '../FoxmindIcon';
import { learningCover } from '../parity-assets';

export type PasoAsistente = { label: string; detail: string };

/** Textos del riel: el asistente de aulas usa los de este valor; el de carpetas de Mi estudio, los suyos (11e). */
export type TextosRiel = { titulo: string; pasos: string; previa: string; nombre: string; grupo: string };
export const TEXTOS_RIEL_AULA: TextosRiel = {
  titulo: 'Crear un aula',
  pasos: 'Pasos para crear el aula',
  previa: 'Así se va a ver tu aula',
  nombre: 'Tu próxima aula',
  grupo: 'Un lugar para tu grupo',
};

/**
 * Riel de un asistente con el rediseño (5h; compartido desde 11e). Deja ir a cualquier paso ya alcanzado, hacia atrás o
 * hacia adelante, siempre que los pasos intermedios sigan siendo válidos: saltar no esquiva las reglas del asistente (AU-3).
 */
export function RielAsistente({ pasos, paso, alcanzado, bloqueado, puedeIr, onIr, portada, nombre, grupo, textos = TEXTOS_RIEL_AULA }: {
  pasos: PasoAsistente[];
  paso: number;
  alcanzado: number;
  bloqueado: boolean;
  puedeIr: (destino: number) => boolean;
  onIr: (destino: number) => void;
  portada?: string;
  nombre?: string;
  grupo?: string;
  textos?: TextosRiel;
}) {
  return (
    <aside className="fmr-asist-riel">
      <p className="fmr-asist-riel-titulo">{textos.titulo}</p>
      <ol className="fmr-asist-pasos" aria-label={textos.pasos}>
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
          <small>{textos.previa}</small>
          <strong>{nombre || textos.nombre}</strong>
          <span>{grupo || textos.grupo}</span>
        </div>
      </div>
      <p className="fmr-asist-priv">
        <FoxmindIcon name="lock" />
        Tu borrador es sólo tuyo.
      </p>
    </aside>
  );
}
