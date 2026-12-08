import type { MouseEvent } from 'react';
import type { HomeResponse, HomeTarget } from '../../../../../../src/core/domain/home/home.ts';
import { EstadoError } from '../../../../../shared-ui/rediseno/index.ts';
import { learningCover } from '../../../../../shared-ui/parity-assets.ts';

const MUESTRA = 3;
const clicSimple = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * «Tus aulas» (corte 4, parte 4c.1): una muestra de hasta tres aulas activas, como pide la especificación, y «Ver
 * todas» al catálogo. La cantidad de estudiantes sólo aparece si se conoce.
 */
export function TusAulas({ data, estudiantes = {}, onAction, onClassrooms, onRetry }: {
  data: HomeResponse; estudiantes?: Record<string, number | undefined>;
  onAction: (target: HomeTarget) => void; onClassrooms: () => void; onRetry: () => void;
}) {
  const page = data.modules.classrooms;
  const aulas = page.status === 'ready' ? page.items.filter(item => !item.classroom.archived).slice(0, MUESTRA) : [];
  return <section className="fmr-inicio-tarjeta" aria-labelledby="inicio-aulas-titulo">
    <header className="fmr-inicio-cabeza">
      <h2 id="inicio-aulas-titulo">Tus aulas</h2>
      <button type="button" className="fmr-enlace" onClick={onClassrooms}>Ver todas</button>
    </header>
    {page.status === 'error' ? <EstadoError titulo="No pudimos cargar tus aulas." onReintentar={onRetry} />
      : page.status === 'ready' && !aulas.length ? <p className="fmr-inicio-pozo">Todavía no tenés aulas activas.</p>
        : <ul className="fmr-inicio-lista">{aulas.map(({ classroom: aula, planProgress, target }) => {
          const cantidad = estudiantes[aula.id];
          const avance = planProgress?.total ? Math.round(planProgress.taught / planProgress.total * 100) : null;
          const detalle = [aula.division || aula.subject, cantidad === undefined ? '' : `${cantidad} ${cantidad === 1 ? 'estudiante' : 'estudiantes'}`,
            planProgress ? `${planProgress.taught} de ${planProgress.total} temas dados` : 'Abrir el plan del aula'].filter(Boolean).join(' · ');
          return <li key={aula.id}>
            <a className="fmr-inicio-aula" href={`/mis-aulas?aula=${encodeURIComponent(aula.id)}&section=plan`}
              onClick={event => { if (!clicSimple(event)) return; event.preventDefault(); onAction(target); }}>
              <img className="fmr-inicio-portada" src={learningCover(aula.coverKey)} alt="" width="52" height="52" />
              <span className="fmr-inicio-crece"><strong>{aula.name}</strong><small>{detalle}</small>
                {avance !== null ? <span className="fmr-inicio-barra" role="progressbar" aria-label={`Avance del plan de ${aula.name}`}
                  aria-valuenow={avance} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${avance}%` }} /></span> : null}</span>
            </a>
          </li>;
        })}</ul>}
  </section>;
}
