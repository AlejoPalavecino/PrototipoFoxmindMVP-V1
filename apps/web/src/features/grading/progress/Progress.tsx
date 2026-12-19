'use client';
import { useEffect, useState } from 'react';
import type { GradingProgressOperations } from '../model/grading-operations.ts';
import type { ProgressActivity, ProgressData } from '../../../../../../src/core/contracts/grading.ts';
import { TemasDelEstudiante } from './TemasDelEstudiante.tsx';
import { FoxmindIcon, type IconKey } from '../../../../../shared-ui/index.ts';
import { FoxyTrabajando, Avatar, Dialogo, EstadoVista, claseBoton, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import styles from '../ui/grading.module.css';
import { SharedStudyGroupPanel } from './SharedStudyGroupPanel.tsx';
import { StudentOverview, UnitProgress } from './MiProgreso.tsx';
import { TeacherOverview } from './ProgresoDocente.tsx';
import { bounded, decimal } from './progreso-formato.ts';

function Metric({
  title,
  value,
  suffix,
  caption,
  percent,
  icon,
  tone,
}: {
  title: string;
  value: string;
  suffix: string;
  caption: string;
  percent: number | null;
  icon: IconKey;
  tone: string;
}) {
  return (
    <section className={`${styles.metric} fmr-prog-metrica`} data-tone={tone} aria-label={title}>
      <h3>
        <FoxmindIcon name={icon} />
        {title}
      </h3>
      <strong>
        {value}
        <small>{suffix}</small>
      </strong>
      {percent !== null ? <progress max={100} value={percent} aria-label={title} /> : null}
      <p>{caption}</p>
    </section>
  );
}
export function Progress({
  operations,
  classroomId,
  studentId,
  expectedScope,
  onOpenActivity,
  onOpenStudent,
  onReview,
  onShowActivities,
  onOpenResult,
}: {
  operations: GradingProgressOperations;
  classroomId: string;
  studentId?: string;
  expectedScope?: 'classroom' | 'self';
  onOpenActivity?: (id: string) => void;
  onOpenStudent?: (studentId: string) => void;
  onReview?: (activityId: string, attemptId: string) => void;
  onShowActivities?: () => void;
  onOpenResult?: (activityId: string, attemptId: string) => void;
}) {
  const [data, setData] = useState<ProgressData | null>(null),
    [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0),
    [loading, setLoading] = useState(true);
  const [planOpen, setPlanOpen] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setData(null);
    setError('');
    setPlanOpen(false);
    void operations
      .load(studentId, controller.signal)
      .then(value => {
        if (!controller.signal.aborted) setData(value);
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [operations, classroomId, studentId, refresh]);
  const scope = studentId ? 'member' : (data?.scope ?? expectedScope);
  const title =
    scope === 'member'
      ? data && data.scope !== 'classroom'
        ? `${data.firstName} ${data.lastName}`
        : 'Seguimiento académico individual'
      : scope === 'classroom'
        ? 'Una mirada a tu grupo'
        : 'Tu recorrido, paso a paso';
  return (
    <section
      className="fmr-h-progress fmr-h-b-progress parity-progress-exact fmr-prog"
      data-progress-scope={scope}
      aria-label="Seguimiento del aprendizaje"
      aria-busy={loading}
    >
      <header className="fmr-h-section-head fmr-prog-cab">
        <div>
          <h2>{title}</h2>
          <p>
            {studentId
              ? 'Seguimiento académico individual.'
              : scope === 'classroom'
                ? 'Qué ya avanzó y dónde podés hacer la diferencia.'
                : 'Lo que compartiste y las devoluciones que te ayudan a seguir.'}
          </p>
        </div>
        {data?.scope === 'classroom' ? (
          <span className="fmr-h-progress-live fmr-prog-vivo">
            <FoxmindIcon name="check" />
            Datos de esta aula
          </span>
        ) : null}
      </header>
      {loading ? (
        <div className="classroom-loading classroom-loading--compact fmr-prog-carga">
          <FoxyTrabajando titulo="Cargando progreso…" compacta demora />
        </div>
      ) : null}
      {error ? (
        <Nota tono="error">
          {error}{' '}
          <button type="button" className={claseBoton({ tamano: 'ch' })} onClick={() => setRefresh(value => value + 1)}>Reintentar progreso</button>
        </Nota>
      ) : null}
      {data && data.scope === 'classroom' ? (
        <section aria-label="Estudiantes actuales" className="parity-progress-content fmr-prog-contenido">
          <TeacherOverview data={data} onOpenActivity={onOpenActivity} onOpenStudent={onOpenStudent} onReview={onReview} onShowActivities={onShowActivities} />
          <SharedStudyGroupPanel group={data.studyGroup} />
        </section>
      ) : null}
      {data && data.scope !== 'classroom' ? (
        <>
          {data.scope === 'member' && !data.currentMember ? <Nota>Historial académico conservado.</Nota> : null}
          {data.scope === 'self' ? (
            <StudentOverview data={data} onOpen={onOpenActivity} onShowActivities={onShowActivities} onOpenResult={onOpenResult}>
              {data.topics ? <TemasDelEstudiante temas={data.topics} /> : null}
            </StudentOverview>
          ) : (
            <div className="fmr-h-person-summary fmr-prog-panel fmr-prog-ficha">
              <Avatar clase="fmr-h-person-avatar fmr-prog-av" nombres={[data.firstName, data.lastName]} />
              <div>
                <strong aria-label="Cumplimiento de entregas">
                  {data.completion.delivered ?? 0} de {data.completion.expected ?? 0} entregas
                </strong>
                <p aria-label="Rendimiento académico">Promedio publicado: {decimal(data.performance.average)}</p>
              </div>
            </div>
          )}
          {data.scope === 'self' ? <UnitProgress plan={data.plan} /> : null}
          {data.scope !== 'self' ? (
            <div className="fmr-h-b-progress-summary fmr-prog-conteo">
              <span>
                <i />
                {data.completion.onTime ?? 0} a tiempo
              </span>
              <span>
                <i />
                {data.completion.late ?? 0} tarde
              </span>
              <span>
                <i />
                {data.completion.pending ?? 0} pendientes
              </span>
            </div>
          ) : null}
          {data.scope === 'member' ? (
            <section className="fmr-h-b-progress-register fmr-prog-panel fmr-prog-registro" aria-label="Actividades del seguimiento">
              <h3>Registro de actividades</h3>
              {!data.activities.length ? (
                <p className="classroom-inline-empty fmr-prog-tenue">
                  Sin registros académicos. Los resultados publicados se reunirán acá.
                </p>
              ) : (
                <ul className="fmr-h-b-progress-activities fmr-prog-actividades">
                  {data.activities.map(activity => (
                    <li key={activity.id}>
                      <div>
                        <strong>{activity.title}</strong>
                        <EstadoEntrega activity={activity} />
                      </div>
                      <span>{activity.grade === null ? '' : `${decimal(activity.grade)} / 10`}</span>
                      {activity.review && onReview ? (
                        <button className="fmr-h-link fmr-prog-enlace" onClick={() => onReview(activity.id, activity.review!.attemptId)}>
                          {activity.review.state === 'published' ? 'Consultar' : 'Revisar'}
                          <FoxmindIcon name="chevron-right" />
                        </button>
                      ) : onOpenActivity && activity.id ? (
                        <button className="fmr-h-link fmr-prog-enlace" onClick={() => onOpenActivity(activity.id)}>
                          Ver actividad <span aria-hidden="true">›</span>
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : !data.plan.units ? (
            <>
              <button
                type="button"
                className={`${styles.secondaryAction} ${claseBoton({ tamano: 'ch' })}`}
                aria-haspopup="dialog"
                onClick={() => setPlanOpen(true)}
              >
                Avance de los temas de la clase
              </button>
              {planOpen ? (
                <Dialogo titulo="Avance de los temas de la clase" onClose={() => setPlanOpen(false)}>
                  <Metric
                    title="Avance del plan"
                    value={data.plan.percentage === null ? '—' : `${Math.round(bounded(data.plan.percentage))}%`}
                    suffix=""
                    caption={`${data.plan.taught} de ${data.plan.total} temas dados en el aula`}
                    percent={data.plan.percentage === null ? null : bounded(data.plan.percentage)}
                    icon="route"
                    tone="sun"
                  />
                  <p>Este avance lo registra tu docente para todo el grupo.</p>
                </Dialogo>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

/** Cómo va una actividad para el estudiante; «sin entrega» y «sólo consulta» se dibujan con EstadoVista (AT-23). */
export function EstadoEntrega({ activity }: { activity: ProgressActivity }) {
  const estado = activity.review?.state;
  const resto = activity.pendingResubmission ? ' · Reentrega pendiente' : '';
  if (estado === 'saved') return <small>Revisión privada guardada{resto}</small>;
  if (estado === 'pending') return <small>Entrega por revisar{resto}</small>;
  if (estado === 'published') return <small>Devolución publicada{resto}</small>;
  if (!activity.expected) return <><EstadoVista estado="consulta" como="span">Solo consulta: no se cuenta como pendiente</EstadoVista>{resto ? <small>{resto}</small> : null}</>;
  if (activity.firstSubmission) return <small>Entregada · {activity.firstSubmission.late ? 'Tarde' : 'A tiempo'}{resto}</small>;
  return <><EstadoVista estado="sin-entrega" como="span">Sin entrega confirmada</EstadoVista>{resto ? <small>{resto}</small> : null}</>;
}
