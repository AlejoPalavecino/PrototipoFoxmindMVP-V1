import type { HomeActivityType, HomeResponse, HomeTarget, PendingItem } from '../../../../../../src/core/domain/home/home.ts';
import { EstadoError, EstadoVista, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { destinoPendiente } from './banda-estudiante.ts';

export const TIPO_ACTIVIDAD: Record<HomeActivityType, string> = { ASSIGNMENT: 'Trabajo práctico', QUESTIONNAIRE: 'Cuestionario', EVALUATION: 'Evaluación' };
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

function fecha(item: PendingItem, timeZone: string) {
  if (!item.deadlineAt) return { dia: '—', mes: '' };
  const instante = new Date(item.deadlineAt);
  return { dia: new Intl.DateTimeFormat('es-AR', { timeZone, day: 'numeric' }).format(instante),
    mes: new Intl.DateTimeFormat('es-AR', { timeZone, month: 'short' }).format(instante).replace('.', '') };
}

/** El estado de cada pendiente, sin la cantidad de archivos del borrador (decisión del corte 4). */
function estado(item: PendingItem) {
  if (item.reception === 'closed') return <EstadoVista estado="cerrado" como="span">Plazo cerrado</EstadoVista>;
  if (item.activityType === 'ASSIGNMENT')
    return item.state === 'resubmission' ? <EstadoVista estado="reentrega" como="span">Reentrega habilitada</EstadoVista>
      : <small>{item.attemptId ? 'Borrador guardado, falta entregar' : 'Todavía no subiste tu archivo'}</small>;
  const progreso = item.questionProgress;
  if (progreso && progreso.total > 0 && progreso.answered > 0) return <span className="fmr-inicio-progreso">
    <span className="fmr-inicio-barra" role="progressbar" aria-label={`Preguntas respondidas de ${item.title}`} aria-valuenow={progreso.answered}
      aria-valuemin={0} aria-valuemax={progreso.total}><i style={{ width: `${Math.round(progreso.answered / progreso.total * 100)}%` }} /></span>
    <small>{progreso.answered} de {progreso.total} respondidas</small></span>;
  return <small>{progreso?.total ? `${plural(progreso.total, 'pregunta', 'preguntas')} · todavía no empezaste` : 'Todavía no empezaste'}</small>;
}

/**
 * «Lo que tenés abierto» (corte 4, parte 4d.1): los pendientes del estudiante en el orden de cierre que da la API,
 * con su fecha, estado, progreso de cuestionario y la acción que corresponde. «Ver actividades del aula» sigue
 * llevando al listado completo, como en el Inicio anterior.
 */
export function LoQueTenesAbierto({ data, ocupado = false, onAction, onList, onRetry }: {
  data: HomeResponse; ocupado?: boolean; onAction: (target: HomeTarget) => void; onList: () => void; onRetry?: () => void;
}) {
  const page = data.modules.pending, items = page.status === 'ready' ? page.items : [];
  return <section className="fmr-tarjeta fmr-inicio-tarjeta" aria-labelledby="inicio-abierto-titulo" aria-busy={ocupado || undefined}>
    <header className="fmr-inicio-cabeza">
      <div><h2 id="inicio-abierto-titulo">Lo que tenés abierto</h2>
        <p className="fmr-inicio-sub">{items.length ? 'Ordenado por fecha de cierre' : 'Acá aparecen tus actividades sin entregar'}</p></div>
    </header>
    {page.status === 'error' ? <EstadoError titulo="No pudimos cargar tus actividades." onReintentar={onRetry} />
      : !items.length ? <p className="fmr-inicio-pozo"><FoxmindIcon name="check" />
        <span><strong>{data.participation === 'none' ? 'Todavía no hay actividades' : 'No te queda nada por entregar'}</strong>
        {' '}Cuando tu docente publique una, aparece acá con su fecha de cierre.</span></p>
        : <ol className="fmr-inicio-lista">{items.map((item, indice) => {
          const { dia, mes } = fecha(item, data.timeZone);
          const accion = item.reception === 'closed' ? 'Consultar' : item.attemptId || item.questionProgress?.answered ? 'Continuar' : 'Empezar';
          return <li key={item.id} className={`fmr-inicio-pend ${indice === 0 ? 'fmr-inicio-pend-cerca' : 'fmr-inicio-pend-luego'}`}>
            <span className="fmr-inicio-fecha" aria-hidden="true"><b>{dia}</b><span>{mes}</span></span>
            <span className="fmr-inicio-crece">
              <small>{TIPO_ACTIVIDAD[item.activityType]} · {item.classroom.name}{item.deadlineAt ? '' : ' · Sin fecha de cierre'}</small>
              <strong>{item.title}</strong>
              {estado(item)}
              {item.late && item.reception === 'open' ? <small className="fmr-inicio-tarde">Vencida · se recibe fuera de plazo</small> : null}
            </span>
            <button type="button" className={claseBoton({ tamano: 'ch', variante: indice === 0 ? 'primario' : undefined })} disabled={ocupado}
              aria-label={`${accion}: ${item.title}`} onClick={() => onAction(destinoPendiente(item))}>{accion}</button>
          </li>;
        })}</ol>}
    <footer className="fmr-inicio-pie"><button type="button" className="fmr-enlace" onClick={onList}>Ver actividades del aula</button></footer>
  </section>;
}
