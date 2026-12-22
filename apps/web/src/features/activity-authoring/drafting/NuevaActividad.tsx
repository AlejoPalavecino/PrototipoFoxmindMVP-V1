'use client';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Dialogo } from '../../../../../shared-ui/rediseno/index.ts';

/** «Nueva actividad» (corte 7, 7a.3b): primero se elige el camino, con Foxy o a mano, como en la maqueta. */
export function NuevaActividad({ aula, onFoxy, onMano, onClose }: {
  aula: string;
  onFoxy: () => void;
  onMano: () => void;
  onClose: () => void;
}) {
  return (
    <Dialogo titulo="Nueva actividad" sub={`Para «${aula}». ¿Cómo la querés crear?`} onClose={onClose}>
      <div className="fmr-na-caminos">
        <button type="button" className="fmr-na-camino" onClick={onFoxy}>
          <span className="fmr-na-camino-ic" aria-hidden="true"><img src="/brand/foxy-mark-128.webp" alt="" width={38} height={38} /></span>
          <strong>Crear con Foxy</strong>
          <small>Le contás qué querés trabajar y Foxy arma un borrador. Lo revisás antes de publicar.</small>
        </button>
        <button type="button" className="fmr-na-camino" onClick={onMano}>
          <span className="fmr-na-camino-ic" aria-hidden="true"><FoxmindIcon name="edit" /></span>
          <strong>Crear a mano</strong>
          <small>Escribís la actividad en FoxMind o adjuntás el archivo donde ya la tenés.</small>
        </button>
      </div>
    </Dialogo>
  );
}
