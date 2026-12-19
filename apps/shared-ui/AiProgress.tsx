import { FoxyTrabajando } from './rediseno/foxy-trabajando';

type EstadoIA = 'SENDING' | 'QUEUED' | 'RUNNING';

/** Los textos de la espera según el estado que informa el servidor: nunca un porcentaje ni un reloj inventado. */
export function aiProgressText(state: EstadoIA, task: 'activity' | 'plan', hint?: string) {
  return {
    titulo: state === 'SENDING' ? 'Enviando tu solicitud' : state === 'QUEUED' ? 'En espera para comenzar'
      : task === 'plan' ? 'Leyendo tu plan de estudio' : 'Preparando tu propuesta',
    detalle: state === 'QUEUED' ? 'La solicitud está en cola. Esta pantalla se actualizará cuando comience.'
      : state === 'SENDING' ? 'Esperamos la confirmación del servidor. No hace falta volver a enviar.'
        : 'La IA está trabajando con el contenido. Cuando termine, podrás revisar y editar la propuesta.',
    nota: hint ?? (task === 'activity' ? 'Podés volver desde Generaciones recientes. Cerrar no cancela un trabajo enviado.'
      : 'Podés continuar con las unidades manualmente. Cerrar no cancela el análisis enviado.'),
  };
}

/** La espera de un trabajo de IA, dibujada con el cargador único «Foxy trabajando». */
export function AiProgress({ state, task, hint }: { state: EstadoIA; task: 'activity' | 'plan'; hint?: string }) {
  return <FoxyTrabajando {...aiProgressText(state, task, hint)} />;
}
