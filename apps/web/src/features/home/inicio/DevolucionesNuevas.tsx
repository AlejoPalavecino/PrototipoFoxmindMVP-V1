import type { HomeResponse, HomeTarget } from '../../../../../../src/core/domain/home/home.ts';
import { EstadoError } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { TIPO_ACTIVIDAD } from './LoQueTenesAbierto.tsx';

const nota = (valor: string) => Number(valor).toLocaleString('es-AR', { maximumFractionDigits: 2 });

/**
 * «Devoluciones nuevas» (corte 4, parte 4d.1; IN-2): las notas publicadas que ya calcula la API, con la devolución
 * escrita si la hay. Sin devoluciones no aparece; si falla, lo dice y ofrece reintentar.
 */
export function DevolucionesNuevas({ data, onAction, onRetry }: { data: HomeResponse; onAction: (target: HomeTarget) => void; onRetry: () => void }) {
  const page = data.modules.feedback;
  if (page.status === 'not-applicable' || (page.status === 'ready' && !page.items.length)) return null;
  return <section className="fmr-tarjeta fmr-inicio-tarjeta" aria-labelledby="inicio-devoluciones-titulo">
    <header className="fmr-inicio-cabeza">
      <div><h2 id="inicio-devoluciones-titulo">Devoluciones nuevas</h2><p className="fmr-inicio-sub">Lo que tu docente ya te corrigió</p></div>
    </header>
    {page.status === 'error' ? <EstadoError titulo="No pudimos cargar tus devoluciones." onReintentar={onRetry} />
      : <div className="fmr-inicio-lista">{page.items.map(item => <button key={item.id} type="button" className="fmr-inicio-renglon" onClick={() => onAction(item.target)}>
        {item.finalGrade === null ? <span className="fmr-inicio-nota" data-sin-nota="">Sin nota</span>
          : <span className="fmr-inicio-nota"><span className="fmr-solo-lector">Nota </span>{nota(item.finalGrade)}</span>}
        <span className="fmr-inicio-crece"><strong>{item.title}</strong>
          <small>{TIPO_ACTIVIDAD[item.activityType]} · {item.classroom.name}{item.overallFeedback ? ' · con devolución escrita' : ''}</small></span>
        <span className="fmr-inicio-ir" aria-hidden="true">Ver<FoxmindIcon name="chevron-right" /></span>
      </button>)}</div>}
  </section>;
}
