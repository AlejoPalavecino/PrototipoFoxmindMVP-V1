import type { HomeResponse, HomeTarget, ReviewItem } from '../../../../../../src/core/domain/home/home.ts';
import { Avatar, Desplegable, EstadoError, PanelPestana, Pestanas } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { homeTime } from '../model/home-labels.ts';

type Modulo = 'review' | 'queries';
type Orden = 'asc' | 'desc';
/** Las dos direcciones de cada pestaña; la primera es la predeterminada de la API. */
const ORDEN = {
  review: { label: 'Ordenar entregas', options: [{ value: 'asc', label: 'Más antiguas primero' }, { value: 'desc', label: 'Más recientes primero' }] },
  queries: { label: 'Ordenar consultas', options: [{ value: 'desc', label: 'Más recientes primero' }, { value: 'asc', label: 'Más antiguas primero' }] },
} as const;
const TIPO = { ASSIGNMENT: 'Trabajo práctico', QUESTIONNAIRE: 'Cuestionario', EVALUATION: 'Evaluación' } as const;

/** Entregas de una misma actividad en una sola tarjeta, en el orden que trae la API. */
function porActividad(items: ReviewItem[]) {
  const grupos = new Map<string, ReviewItem[]>();
  for (const item of items) {
    const clave = `${item.classroom.id}:${item.target.kind === 'submissions' ? item.target.activityId : item.title}`;
    grupos.set(clave, [...(grupos.get(clave) ?? []), item]);
  }
  return [...grupos.values()];
}

/**
 * «Por acompañar» (corte 4, parte 4c.1): Entregas y Consultas con su contador, o «—» si el módulo no está listo.
 * Cada entrega abre su intento. Entregas se ordena por recepción y Consultas por última actividad, cada una con
 * su propia elección sobre toda la lista, que ordena la API. El control aparece cuando hay más de una fila para ordenar.
 * Cada módulo reintenta por su cuenta.
 */
export function PorAcompanar({ data, tab, ocupado = false, ordenes = { review: 'asc', queries: 'desc' }, ordenando, onTab, onOrden, onAction, onRetry }: {
  data: HomeResponse; tab: Modulo; ocupado?: boolean;
  ordenes?: Record<Modulo, Orden>; ordenando?: Partial<Record<Modulo, boolean>>; onOrden?: (modulo: Modulo, orden: Orden) => void;
  onTab: (tab: Modulo) => void; onAction: (target: HomeTarget) => void; onRetry: (modulo: Modulo) => void;
}) {
  const cuenta = (modulo: Modulo) => { const page = data.modules[modulo]; return page.status === 'ready' && page.totalItems !== null ? String(page.totalItems) : '—'; };
  const page = data.modules[tab];
  const pestana = (modulo: Modulo, nombre: string) => <>{nombre} <span className="fmr-inicio-cuenta" data-neutra={(tab !== modulo || cuenta(modulo) === '0') || undefined}>{cuenta(modulo)}</span></>;
  return <section className="fmr-tarjeta fmr-inicio-tarjeta" aria-labelledby="inicio-acompanar-titulo" aria-busy={ocupado || ordenando?.[tab] || undefined}>
    <header className="fmr-inicio-cabeza">
      <h2 id="inicio-acompanar-titulo">Por acompañar</h2>
      <Pestanas selector id="inicio-acompanar" label="Por acompañar" value={tab} onChange={valor => onTab(valor as Modulo)}
        tabs={[{ id: 'review', label: pestana('review', 'Entregas') }, { id: 'queries', label: pestana('queries', 'Consultas') }]} />
    </header>
    <PanelPestana id="inicio-acompanar" tab={tab} value={tab}>
      {onOrden && page.status === 'ready' && page.items.length > 1 ? <div className="fmr-inicio-orden">
        <Desplegable compacto key={tab} id={`inicio-orden-${tab}`} label={ORDEN[tab].label} options={ORDEN[tab].options} value={ordenes[tab]} disabled={ordenando?.[tab]}
          onChange={valor => { if (valor !== ordenes[tab]) onOrden(tab, valor as Orden); }} /></div> : null}
      {page.status === 'error' ? <EstadoError titulo="No pudimos cargar esta sección." onReintentar={() => onRetry(tab)} />
        : page.status !== 'ready' ? null
          : !page.items.length ? <p className="fmr-inicio-pozo"><FoxmindIcon name={tab === 'review' ? 'check' : 'chat'} />{tab === 'review'
            ? 'No hay entregas esperando tu devolución. Cuando alguien entregue, aparece acá.' : 'Nadie dejó una consulta todavía.'}</p>
            : tab === 'review' ? entregas(data, page.items as ReviewItem[], ocupado, onAction)
              : consultas(data, ocupado, onAction)}
    </PanelPestana>
  </section>;
}

// Sin estado propio: se llaman como funciones para que la lista quede en el mismo árbol.
function entregas(data: HomeResponse, items: ReviewItem[], ocupado: boolean, onAction: (target: HomeTarget) => void) {
  return <div className="fmr-inicio-lista">{porActividad(items).map(filas => {
    const [primera] = filas, pendientes = filas.reduce((suma, fila) => suma + (fila.studentName ? 1 : fila.needsReview + fila.readyToPublish), 0);
    return <section key={primera.id} className="fmr-inicio-grupo" aria-label={primera.title}>
      <header>
        <span><strong>{primera.title}</strong><small>{TIPO[primera.activityType]} · {primera.classroom.division || primera.classroom.name}</small></span>
        <span className="fmr-inicio-cuenta" data-neutra="">{pendientes}<span className="fmr-solo-lector"> {pendientes === 1 ? 'entrega' : 'entregas'}</span></span>
      </header>
      {filas.map(fila => <button key={fila.id} type="button" className="fmr-inicio-renglon" disabled={ocupado} onClick={() => onAction(fila.target)}
        aria-label={`Revisar ${fila.studentName ?? `entregas de esta actividad: ${fila.title}`}`} aria-describedby={`entrega-${fila.id}`}>
        {fila.studentName ? <Avatar nombres={[fila.studentName]} /> : <span className="fmr-inicio-avatar" aria-hidden="true"><FoxmindIcon name="file" /></span>}
        <span className="fmr-inicio-crece"><strong>{fila.studentName ?? 'Entregas de esta actividad'}</strong>
          <small id={`entrega-${fila.id}`}>Llegó el {homeTime(fila.oldestSubmittedAt, data.timeZone)}{fila.readyToPublish > 0 ? ' · Devolución guardada · privada' : ''}</small></span>
        <span className="fmr-inicio-ir" aria-hidden="true">Revisar<FoxmindIcon name="chevron-right" /></span>
      </button>)}
    </section>;
  })}</div>;
}

function consultas(data: HomeResponse, ocupado: boolean, onAction: (target: HomeTarget) => void) {
  const page = data.modules.queries;
  if (page.status !== 'ready') return null;
  return <div className="fmr-inicio-lista">{page.items.map(fila => <button key={fila.id} type="button" className="fmr-inicio-renglon" disabled={ocupado} onClick={() => onAction(fila.target)}>
    {fila.authorName ? <Avatar nombres={[fila.authorName]} /> : <span className="fmr-inicio-avatar" aria-hidden="true"><FoxmindIcon name="users" /></span>}
    <span className="fmr-inicio-crece"><strong>{fila.authorName ? `${fila.authorName} te consulta` : fila.title}</strong>
      <small>{fila.authorName ? `«${fila.title}» · ` : ''}{fila.classroom.name} · {homeTime(fila.updatedAt, data.timeZone)}</small></span>
    <span className="fmr-inicio-ir" aria-hidden="true">Responder<FoxmindIcon name="chevron-right" /></span>
  </button>)}</div>;
}
