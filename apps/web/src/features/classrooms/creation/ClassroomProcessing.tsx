import type { ReactNode } from 'react';
import { Boton, Dialogo, FoxyTrabajando, Nota } from '../../../../../shared-ui/rediseno/index.ts';

export type ClassroomProcessStage = 'upload' | 'validation' | 'sending' | 'queued' | 'running' | 'upload-error' | 'analysis-error';

const etapasSubida = ['Recibiendo tu programa', 'Dejándolo listo para trabajar'];
const etapasAnalisis = ['Enviando tu solicitud', 'Esperando el análisis', 'Preparando una propuesta para vos'];

/**
 * La subida y el análisis del programa, dentro del segundo paso: el riel no se va y el cuerpo muestra a Foxy trabajando.
 * Las etapas son las que informa el servidor (FX-5).
 */
export function ClassroomProcessing({ stage, riel, message, consultationFailed = false, retrying = false, retryLabel = 'Volver a intentar', onBack, onRetry, onManual }: {
  stage: ClassroomProcessStage; riel?: ReactNode; message?: string; consultationFailed?: boolean; retrying?: boolean; retryLabel?: string;
  onBack: () => void; onRetry?: () => void; onManual?: () => void;
}) {
  const upload = ['upload', 'validation', 'upload-error'].includes(stage);
  const failed = stage === 'upload-error' || stage === 'analysis-error';
  const title = consultationFailed ? 'No pudimos consultar el análisis' : failed ? upload ? 'No pudimos preparar tu programa' : 'No pudimos preparar el recorrido'
    : upload ? 'Tu programa está llegando' : 'Foxy está leyendo tu programa';
  const current = stage === 'validation' || stage === 'queued' ? 1 : stage === 'running' ? 2 : 0;
  return <Dialogo titulo="Crear un aula" clase="fmr-asist" cerrarAfuera={false} onClose={onBack}>
    <div className="fmr-asist-form">
      {riel}
      <section className="fmr-asist-cuerpo" aria-busy={!failed}>
        <header>
          <span className="fmr-asist-n">Paso 2 de 4</span>
          <h3>{title}</h3>
          <p>{failed ? 'Tu trabajo se conserva: no se creó el aula ni se aplicó una propuesta.'
            : upload ? 'Enseguida vas a poder elegir cómo organizarlo.' : 'Enseguida vas a poder revisar y cambiar todo lo que proponga.'}</p>
        </header>
        <div className="fmr-asist-area">
          {failed ? <Nota tono="error">{message || 'Podés volver al programa e intentarlo nuevamente.'}</Nota>
            : <FoxyTrabajando titulo={upload ? 'Estamos preparando tu programa' : 'Foxy busca las unidades y los temas'} demora
              etapas={upload ? etapasSubida : etapasAnalisis} etapa={current}
              nota={upload ? 'Esperamos la confirmación del archivo. No hace falta volver a subirlo.'
                : 'Podés volver al programa. El análisis puede continuar en el servidor.'} />}
        </div>
        <footer>
          <Boton variante="plano" onClick={onBack}>Volver al programa</Boton>
          <div className="fmr-asist-acciones">
            {failed && onManual ? <Boton disabled={retrying} onClick={onManual}>Armarlo a mano</Boton> : null}
            {failed && onRetry ? <Boton variante="primario" disabled={retrying} onClick={onRetry}>{retrying ? 'Consultando…' : retryLabel}</Boton> : null}
          </div>
        </footer>
      </section>
    </div>
  </Dialogo>;
}
