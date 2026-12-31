'use client';
import type { ProgressData } from '../../../../../../src/core/contracts/grading.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Avatar, TiraEntregas, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { bounded, decimal } from './progreso-formato.ts';

/**
 * Progreso del docente («Una mirada a tu grupo»). Conserva su contenido (AU-6) y toma el aspecto de la maqueta: indicadores como
 * `.kpi`, barras por actividad, el próximo acompañamiento y «Cada estudiante, su recorrido» como la tabla de Estudiantes.
 */
export function TeacherOverview({
  data,
  onOpenActivity,
  onOpenStudent,
  onReview,
  onShowActivities,
}: {
  data: Extract<ProgressData, { scope: 'classroom' }>;
  onOpenActivity?: (id: string) => void;
  onOpenStudent?: (id: string) => void;
  onReview?: (activityId: string, attemptId: string) => void;
  onShowActivities?: () => void;
}) {
  const work = data.students.flatMap(student => student.activities);
  const received = work.filter(activity => activity.expected && activity.firstSubmission);
  const hasReviewData = work.every(activity => Object.hasOwn(activity, 'review'));
  const awaiting = received.filter(activity =>
    activity.review ? activity.review.state !== 'published' : activity.grade === null,
  );
  const next = data.students
    .flatMap(student => student.activities.map(activity => ({ student, activity })))
    .find(({ activity }) => activity.review && activity.review.state !== 'published');
  const grades = work.flatMap(activity => (activity.grade === null ? [] : [Number(activity.grade)]));
  const ranges = [
    { min: 0, max: 4, label: '0–3,9' },
    { min: 4, max: 6, label: '4–5,9' },
    { min: 6, max: 8, label: '6–7,9' },
    { min: 8, max: 11, label: '8–10' },
  ];
  const counts = ranges.map(range => grades.filter(grade => grade >= range.min && grade < range.max).length);
  const maxCount = Math.max(...counts, 1);
  const activities = Array.from(
    new Map(work.filter(activity => activity.expected).map(activity => [activity.id, activity])).values(),
  );
  return (
    <div className="fmr-h-teacher-progress fmr-prog-docente">
      <div className="fmr-h-teacher-metrics fmr-prog-metricas">
        <section data-tone="peach">
          <span>
            <FoxmindIcon name="chat" />
          </span>
          <div>
            <p>Por acompañar</p>
            <strong>{awaiting.length}</strong>
            <small>{awaiting.length ? 'Entregas que esperan tu devolución' : 'Las revisiones están al día'}</small>
          </div>
        </section>
        <section data-tone="sky">
          <span>
            <FoxmindIcon name="file" />
          </span>
          <div>
            <p>Entregas recibidas</p>
            <strong>
              {data.completion.delivered} / {data.completion.expected}
            </strong>
            <small>Sobre las actividades compartidas</small>
          </div>
        </section>
        <section data-tone="mint">
          <span>
            <FoxmindIcon name="book" />
          </span>
          <div>
            <p>Plan trabajado</p>
            <strong>{data.plan.percentage === null ? '—' : `${Math.round(bounded(data.plan.percentage))}%`}</strong>
            <small>
              {data.plan.taught} de {data.plan.total} temas dados
            </small>
          </div>
        </section>
      </div>
      <div className="fmr-h-teacher-charts fmr-prog-graficos">
        <section className="fmr-h-progress-panel fmr-prog-panel">
          <header>
            <div>
              <h3>Cómo vienen las entregas</h3>
              <p>Una mirada por actividad, para saber dónde acompañar.</p>
            </div>
            <FoxmindIcon name="layers" />
          </header>
          <div className="fmr-h-chart-legend fmr-prog-leyenda">
            <span data-kind="waiting">{hasReviewData ? 'Por revisar' : 'Sin devolución'}</span>
            {hasReviewData ? <span data-kind="saved">Revisión privada</span> : null}
            <span data-kind="published">Publicada</span>
            <span data-kind="missing">Sin entrega</span>
          </div>
          <div className="fmr-h-chart-bars fmr-prog-barras">
            {activities.map(activity => {
              const rows = work.filter(item => item.id === activity.id && item.expected);
              const delivered = rows.filter(item => item.firstSubmission).length;
              const published = rows.filter(item =>
                item.review ? item.review.state === 'published' : item.grade !== null,
              ).length;
              const waiting = rows.filter(
                item => item.firstSubmission && (item.review ? item.review.state === 'pending' : item.grade === null),
              ).length;
              const saved = rows.filter(item => item.review?.state === 'saved').length;
              const missing = rows.length - delivered;
              return (
                <article key={activity.id}>
                  <div>
                    {onOpenActivity ? (
                      <button className="fmr-prog-enlace" onClick={() => onOpenActivity(activity.id)}>
                        {activity.title}
                        <FoxmindIcon name="chevron-right" />
                      </button>
                    ) : (
                      <b>{activity.title}</b>
                    )}
                    <strong>
                      {delivered}
                      <small> / {rows.length}</small>
                    </strong>
                  </div>
                  <div
                    className="fmr-h-chart-bar fmr-prog-barra"
                    role="img"
                    aria-label={
                      hasReviewData
                        ? `${activity.title}: ${waiting} por revisar, ${saved} revisiones privadas, ${published} publicadas, ${missing} sin entrega`
                        : `${activity.title}: ${waiting} sin devolución, ${published} publicadas, ${missing} sin entrega`
                    }
                  >
                    {(
                      [
                        [waiting, 'waiting'],
                        [saved, 'saved'],
                        [published, 'published'],
                        [missing, 'missing'],
                      ] as const
                    ).map(([count, kind]) =>
                      count ? (
                        <span key={kind} data-kind={kind} style={{ width: `${(count / rows.length) * 100}%` }} />
                      ) : null,
                    )}
                  </div>
                  <p>
                    {waiting} {hasReviewData ? 'por revisar' : 'sin devolución'} · {published} con devolución publicada
                  </p>
                </article>
              );
            })}
            {!activities.length ? (
              <p className="classroom-inline-empty fmr-prog-tenue">
                {data.students.length
                  ? 'Las actividades que compartas van a aparecer acá.'
                  : 'Invitá a tu grupo para empezar a ver sus entregas.'}
              </p>
            ) : null}
          </div>
        </section>
        <section className="fmr-h-progress-panel fmr-prog-panel">
          <header>
            <div>
              <h3>Resultados publicados</h3>
              <p>Sólo las notas que ya compartiste.</p>
            </div>
            <FoxmindIcon name="progress" />
          </header>
          {grades.length ? (
            <>
              <div className="fmr-h-grade-summary fmr-prog-promedio">
                <b>
                  {decimal(data.performance.average)}
                  <small> / 10</small>
                </b>
                <span>
                  Promedio del grupo · {data.performance.gradedStudents}{' '}
                  {data.performance.gradedStudents === 1 ? 'estudiante con nota' : 'estudiantes con nota'}
                </span>
              </div>
              <div
                className="fmr-h-grade-histogram fmr-prog-histograma"
                role="img"
                aria-label={`Distribución de notas: ${ranges.map((range, index) => `${range.label}: ${counts[index]}`).join('; ')}`}
              >
                {ranges.map((range, index) => (
                  <div key={range.label} aria-hidden="true">
                    <b>{counts[index]}</b>
                    <div>
                      <span style={{ height: `${(counts[index] / maxCount) * 100}%` }} />
                    </div>
                    <small>{range.label}</small>
                  </div>
                ))}
              </div>
              <p className="fmr-h-chart-note fmr-prog-aclara">Cantidad de calificaciones por rango.</p>
            </>
          ) : (
            <div className="fmr-h-grade-empty fmr-prog-vacio">
              <FoxmindIcon name="progress" />
              <h4>Todavía no hay notas publicadas</h4>
              <p>Cuando compartas una devolución, su nota se suma a esta gráfica.</p>
            </div>
          )}
        </section>
      </div>
      <section className="fmr-h-review-queue fmr-prog-siguiente">
        <div>
          <span>
            <FoxmindIcon name={next ? 'chat' : 'check'} />
          </span>
          <div>
            <h3>{next ? 'Tu próximo acompañamiento' : 'Cada devolución, un paso más'}</h3>
            <p>
              {next
                ? `${next.student.firstName} ${next.student.lastName} está esperando tu mirada sobre «${next.activity.title}».`
                : 'Cuando llegue un trabajo, vas a encontrar acá el próximo para revisar.'}
            </p>
          </div>
        </div>
        {next && onReview ? (
          <button className={`primary ${claseBoton({ variante: 'primario' })}`} onClick={() => onReview(next.activity.id, next.activity.review!.attemptId)}>
            Revisar entrega
            <FoxmindIcon name="arrow-right" />
          </button>
        ) : onShowActivities ? (
          <button className={claseBoton({})} onClick={onShowActivities}>
            Ver actividades
            <FoxmindIcon name="layers" />
          </button>
        ) : null}
      </section>
      <section className="fmr-h-progress-panel fmr-h-student-paths fmr-prog-panel fmr-prog-recorridos">
        <header>
          <div>
            <h3>Cada estudiante, su recorrido</h3>
            <p>Entregas confirmadas y notas publicadas. Las revisiones privadas no cuentan como nota.</p>
          </div>
        </header>
        {data.students.length ? (
          <table className="fmr-prog-tabla fmr-prog-personas">
            <caption className="fmr-solo-lector">Entregas y promedio de cada estudiante</caption>
            <thead>
              <tr>
                <th scope="col">Estudiante</th>
                <th scope="col">Entregas</th>
                <th scope="col" className="fmr-prog-der">Promedio publicado</th>
                <th scope="col"><span className="fmr-solo-lector">Recorrido</span></th>
              </tr>
            </thead>
            <tbody>
              {data.students.map(student => (
                <tr key={student.studentId}>
                  <th scope="row">
                    <span className="fmr-h-progress-person fmr-prog-persona">
                      <Avatar nombres={[student.firstName, student.lastName]} />
                      <b>
                        {student.firstName} {student.lastName}
                      </b>
                    </span>
                  </th>
                  <td>
                    <span className="fmr-prog-entregas">
                      <TiraEntregas hechas={student.completion.delivered ?? 0} total={student.completion.expected ?? 0} />
                      <span>
                        {student.completion.delivered}
                        <small> / {student.completion.expected}</small>
                      </span>
                    </span>
                  </td>
                  <td className="fmr-prog-der"><strong>{decimal(student.performance.average)}</strong></td>
                  <td className="fmr-prog-der">
                    {onOpenStudent ? (
                      <button className="fmr-prog-enlace" onClick={() => onOpenStudent(student.studentId)}>
                        Ver recorrido
                        <FoxmindIcon name="chevron-right" />
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        {!data.students.length ? <p>Invitá a tu grupo para empezar a acompañar sus recorridos.</p> : null}
      </section>
    </div>
  );
}
