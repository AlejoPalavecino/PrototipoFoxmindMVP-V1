import type { ReactNode } from 'react';
import type { ActivityDetail } from '../../../../../../src/core/contracts/activities.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton } from '../../../../../shared-ui/rediseno/index.ts';
import { VueltasActividad } from '../../navigation/volver-foxy.tsx';
import { cierre } from './fechas-actividad.ts';

const TIPO = { ASSIGNMENT: 'Trabajo práctico', QUESTIONNAIRE: 'Cuestionario', EVALUATION: 'Evaluación' } as const;

/** Vuelta, tipo y estado, título y fecha de una actividad: la misma cabecera al verla y al resolverla. Se llama como función. */
export function cabeceraActividad({ tipo, titulo, estado, tono, cierra, zone, unidad, onVolver, herramientas, acciones }: {
  tipo?: ActivityDetail['type']; titulo: string; estado?: string; tono?: 'ok' | 'aviso'; cierra?: string | null; zone?: string; unidad?: string | null;
  onVolver: () => void; herramientas?: ReactNode; acciones?: ReactNode;
}) {
  return <>
    <VueltasActividad><Boton tamano="ch" onClick={onVolver}><FoxmindIcon name="arrow-left" />Volver a Actividades</Boton>{herramientas}</VueltasActividad>
    <header className="fmr-act-cab">
      <div>
        <div className="fmr-act-etqs">
          {tipo ? <span className="fmr-act-etq">{TIPO[tipo]}</span> : null}
          {estado ? <span className="fmr-act-etq" data-tono={tono}><i />{estado}</span> : null}
        </div>
        <h1>{titulo}</h1>
        {zone ? <p className="fmr-act-datos" title={zone}><FoxmindIcon name="calendar" /><span>{[cierre(cierra, zone), unidad].filter(Boolean).join(' · ')}</span></p> : null}
      </div>
      {acciones ? <div className="fmr-act-acciones">{acciones}</div> : null}
    </header>
  </>;
}
