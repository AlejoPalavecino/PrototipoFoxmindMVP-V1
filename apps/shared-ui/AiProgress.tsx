import { rediseñoFoxy } from './rediseno/assets';

/**
 * Indeterminate progress: only server states advance, never an invented timer.
 * Es el cargador «Foxy trabajando» del rediseño; va dentro de la capa `.fmr`.
 */
export function AiProgress({ state, task, hint }: { state: 'SENDING' | 'QUEUED' | 'RUNNING'; task: 'activity' | 'plan'; hint?: string }) {
  const title = state === 'SENDING' ? 'Enviando tu solicitud' : state === 'QUEUED' ? 'En espera para comenzar' : task === 'plan' ? 'Leyendo tu plan de estudio' : 'Preparando tu propuesta';
  const foxy = rediseñoFoxy.pensando;
  return <section className="fmr-espera-ia" role="status" aria-live="polite" aria-atomic="true">
    <img src={foxy.src} width={foxy.width} height={foxy.height} alt="" />
    <div><h3>{title}</h3>
      <p>{state === 'QUEUED' ? 'La solicitud está en cola. Esta pantalla se actualizará cuando comience.' : state === 'SENDING' ? 'Esperamos la confirmación del servidor. No hace falta volver a enviar.' : 'La IA está trabajando con el contenido. Cuando termine, podrás revisar y editar la propuesta.'}</p>
      <div className="fmr-espera-ia-barra" aria-hidden="true"><span /></div>
      <small>{hint ?? (task === 'activity' ? 'Podés volver desde Generaciones recientes. Cerrar no cancela un trabajo enviado.' : 'Podés continuar con las unidades manualmente. Cerrar no cancela el análisis enviado.')}</small>
    </div>
  </section>;
}
