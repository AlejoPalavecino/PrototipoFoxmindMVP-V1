'use client';
import type { ReactNode } from 'react';
import type { ProgressData } from '../../../../../../src/core/contracts/grading.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { GraficoNotas, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { bounded, decimal, progressType } from './progreso-formato.ts';

/**
 * «Mi progreso» del estudiante como la maqueta: arriba, sus entregas y su promedio; después, sus notas publicadas con un gráfico y
 * una tabla con «Ver devolución», y al costado lo que recibe como `children` («Para reforzar» y «Lo que mejor te sale»).
 */
export function StudentOverview({
  data,
  onOpen,
  onShowActivities,
  onOpenResult,
  children,
}: {
  data: Exclude<ProgressData, { scope: 'classroom' }>;
  onOpen?: (id: string) => void;
  onShowActivities?: () => void;
  onOpenResult?: (activityId: string, attemptId: string) => void;
  children?: ReactNode;
}) {
  const percentage = data.completion.percentage === null ? null : Math.round(bounded(data.completion.percentage));
  // Una devolución sin nota (AT-12) también está publicada.
  const published = data.activities.filter(item => item.grade !== null || (item.gradingMode === 'UNGRADED' && !!item.publishedAttemptId));
  const resubmission = data.archived
    ? undefined
    : data.activities.find(item => item.expected && item.pendingResubmission);
  const pending =
    data.archived || resubmission ? undefined : data.activities.find(item => item.expected && !item.firstSubmission);
  const next = resubmission ?? pending;
  const feedback = next ? undefined : published.find(item => item.publishedAttemptId);
  const guidance = resubmission
    ? `Revisá los cambios para volver a entregar «${resubmission.title}».`
    : pending
      ? `Consultá cómo entregar «${pending.title}».`
      : feedback
        ? `Revisá la devolución publicada de «${feedback.title}» y elegí qué podés aplicar en la próxima actividad.`
        : null;
  const puntos = published.flatMap(item => (item.grade === null ? [] : [{ rotulo: item.title, nota: Number(item.grade) }]));
  return (
    <>
      <div className="fmr-h-own-progress fmr-prog-propio">
        <section className="fmr-h-progress-panel fmr-h-own-summary fmr-prog-panel fmr-prog-resumen">
          <div
            className="fmr-h-progress-ring fmr-prog-anillo"
            role="img"
            aria-label={
              percentage === null
                ? 'Sin actividades pendientes de seguimiento'
                : `${percentage}% de entregas confirmadas`
            }
          >
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="50" className="fmr-h-ring-track fmr-prog-pista" />
              {percentage !== null && percentage > 0 ? (
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  className="fmr-h-ring-fill fmr-prog-relleno"
                  strokeDasharray={`${percentage * Math.PI} ${100 * Math.PI}`}
                />
              ) : null}
            </svg>
            <div>
              <b>{percentage === null ? '—' : `${percentage}%`}</b>
              <small>
                {data.completion.delivered ?? 0} de {data.completion.expected ?? 0}
              </small>
            </div>
          </div>
          <div>
            <h3>Tu trabajo va tomando forma</h3>
            <p>
              {data.completion.delivered ?? 0} de {data.completion.expected ?? 0} actividades con entrega confirmada.
            </p>
            {guidance ? <p>{guidance}</p> : null}
            {onShowActivities || (onOpen && next) ? (
              <button className={claseBoton({ variante: 'primario', tamano: 'ch' })} onClick={() => (onShowActivities ? onShowActivities() : next && onOpen?.(next.id))}>
                <FoxmindIcon name="arrow-right" />
                Seguir con mis actividades
              </button>
            ) : null}
          </div>
        </section>
        <section className="fmr-h-progress-panel fmr-h-own-grade fmr-prog-panel fmr-prog-nota">
          <p>Tu promedio publicado</p>
          <b>
            {decimal(data.performance.average)}
            <small> / 10</small>
          </b>
          <span>
            {data.performance.graded
              ? `${data.performance.graded} ${data.performance.graded === 1 ? 'calificación compartida' : 'calificaciones compartidas'} por tu docente`
              : 'Todavía no hay notas publicadas'}
          </span>
        </section>
      </div>
      <div className="fmr-prog-dos" data-lado={children ? '' : undefined}>
        <section className="fmr-h-progress-panel fmr-h-feedback fmr-prog-panel fmr-prog-devoluciones">
          <header>
            <h3>Tus notas y devoluciones</h3>
            <p>Sólo ves lo que tu docente ya publicó.</p>
          </header>
          {puntos.length ? <GraficoNotas puntos={puntos} titulo="Tus notas publicadas" /> : null}
          {published.length ? (
            <table className="fmr-prog-tabla">
              <caption className="fmr-solo-lector">Tus notas y devoluciones publicadas</caption>
              <thead className="fmr-solo-lector">
                <tr><th scope="col">Actividad</th><th scope="col">Tipo</th><th scope="col">Nota</th><th scope="col">Devolución</th></tr>
              </thead>
              <tbody>
                {published.map(activity => (
                  <tr key={activity.id}>
                    <th scope="row">{activity.title}</th>
                    <td><span className="fmr-prog-etq">{progressType[activity.type]}</span></td>
                    <td className="fmr-prog-der">
                      <strong>{activity.grade === null ? 'Sin nota' : <>{decimal(activity.grade)}<small> / 10</small></>}</strong>
                    </td>
                    <td className="fmr-prog-der">
                      {onOpenResult && activity.publishedAttemptId ? (
                        <button className="fmr-prog-enlace" onClick={() => onOpenResult(activity.id, activity.publishedAttemptId!)}>
                          Ver devolución
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="fmr-prog-tenue">Tus devoluciones aparecerán acá cuando tu docente las publique.</p>
          )}
        </section>
        {children ? <div className="fmr-prog-lado">{children}</div> : null}
      </div>
    </>
  );
}

/** «El camino de la clase»: temas trabajados por unidad, distinto de las notas. */
export function UnitProgress({ plan }: { plan: ProgressData['plan'] }) {
  return (
    <section className="fmr-h-progress-panel fmr-h-unit-progress fmr-prog-panel fmr-prog-unidades" aria-label="Avance del plan">
      <header>
        <div>
          <h3>El camino de la clase</h3>
          <p>Temas trabajados con tu grupo; este avance es distinto de tus calificaciones.</p>
        </div>
      </header>
      {plan.units?.length ? (
        plan.units.map(unit => (
          <article key={unit.id}>
            <div>
              <h4>{unit.name}</h4>
              <span>
                {unit.taught} de {unit.total} temas
              </span>
            </div>
            {unit.total ? (
              <progress value={unit.taught} max={unit.total} aria-label={unit.name} />
            ) : (
              <p>Esta unidad todavía no tiene temas.</p>
            )}
          </article>
        ))
      ) : (
        <p className="classroom-inline-empty fmr-prog-tenue">Todavía no hay unidades para mostrar.</p>
      )}
    </section>
  );
}
