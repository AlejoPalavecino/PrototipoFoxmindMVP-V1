'use client';
import type { ActivitySummary } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { activityTypeLabels } from '../../../features/activity-authoring/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { ActivityCurriculum } from './ActivityCurriculum.tsx';

export const teacherViews = [
  { key: 'PUBLISHED', label: 'Compartidas' },
  { key: 'DRAFT', label: 'Borradores privados' },
  { key: 'WITHDRAWN', label: 'Retiradas' },
] as const;
export type TeacherView = (typeof teacherViews)[number]['key'];
const studentStateLabels = {
  PENDING: 'Para empezar',
  CLOSED: 'Plazo cerrado',
  DRAFT: 'Borrador guardado',
  RESUBMISSION: 'Reentrega habilitada',
  SUBMITTED: 'Entrega recibida',
  REVIEWED: 'Devolución publicada',
  READ_ONLY: 'Solo consulta',
};
const tonoEstudiante: Record<string, string | undefined> = {
  REVIEWED: 'ok', SUBMITTED: 'info', PENDING: 'aviso', DRAFT: 'aviso', RESUBMISSION: 'aviso',
};

function fecha(activity: ActivitySummary) {
  return activity.deadlineAt
    ? `cierra ${new Intl.DateTimeFormat('es-AR', { timeZone: activity.zone, day: 'numeric', month: 'short' })
      .format(new Date(activity.deadlineAt)).replaceAll('.', '')}`
    : 'sin fecha límite';
}

/** Estado de la fila: el docente ve borrador, lo que falta corregir o «al día»; el estudiante, su situación. */
function estado(activity: ActivitySummary, teacher: boolean) {
  if (!teacher) {
    const state = activity.studentState ?? 'PENDING';
    return <span className="fmr-act-etq" data-tono={tonoEstudiante[state]}><i />{studentStateLabels[state]}</span>;
  }
  if (activity.status === 'DRAFT') return <span className="fmr-act-etq">Sólo vos · Borrador</span>;
  if (activity.status === 'WITHDRAWN') return <span className="fmr-act-etq">Retirada</span>;
  return activity.pendingReviewCount
    ? <span className="fmr-act-etq" data-tono="aviso"><i />{activity.pendingReviewCount} sin corregir</span>
    : <span className="fmr-act-etq" data-tono="ok"><i />Compartida</span>;
}

/** Lista de actividades del aula con el rediseño (corte 7, 7b). Abrir sigue en manos de Actividades. */
/** Sin estado propio: se llama como función para que el árbol quede a la vista de quien lo dibuja. */
export function listaActividades({ room, activities, loaded, view, setView, deliveryCounts, busy, writable, onCreate, onOpen }: {
  room: Detail; activities: ActivitySummary[]; loaded: boolean; view: TeacherView; setView: (view: TeacherView) => void;
  deliveryCounts: Record<string, number>; busy: boolean; writable: boolean; onCreate: () => void; onOpen: (activity: ActivitySummary) => void;
}) {
  const teacher = room.role === 'teacher';
  const visibles = teacher ? activities.filter(activity => activity.status === view) : activities;
  const cuenta = (key: string) => activities.filter(activity => activity.status === key).length;
  return <>
    <header className="fmr-acts-cab act-heading">
      <div>
        <h2>{teacher ? 'Ideas que se ponen en práctica' : 'Tu próxima oportunidad de aprender'}</h2>
        <p>{teacher
          ? `${cuenta('PUBLISHED')} ${cuenta('PUBLISHED') === 1 ? 'compartida' : 'compartidas'} · ${cuenta('DRAFT')} en borrador`
          : 'Leé la consigna, probá tus ideas y compartí lo que aprendiste.'}</p>
      </div>
      {writable ? <button type="button" className={claseBoton({ variante: 'primario' })} disabled={busy} onClick={onCreate}><FoxmindIcon name="plus" />Crear actividad</button> : null}
    </header>
    {teacher && loaded ? (
      <div className="fmr-acts-filtros" role="group" aria-label="Filtrar actividades por estado">
        {teacherViews.filter(item => item.key !== 'WITHDRAWN' || cuenta('WITHDRAWN')).map(({ key, label }) => (
          <button type="button" key={key} aria-pressed={view === key} onClick={() => setView(key)}>
            {label}<span>{cuenta(key)}</span>
          </button>
        ))}
      </div>
    ) : null}
    {loaded && !visibles.length ? (
      <div className="fmr-acts-vacio" role="status">
        <img src="/rediseno/foxy-libros.webp" alt="" width={120} height={164} />
        <div>
          <h3>{teacher && view === 'DRAFT' ? 'Tus próximas ideas tienen lugar acá'
            : teacher && view === 'WITHDRAWN' ? 'No hay actividades retiradas' : 'El próximo desafío está por venir'}</h3>
          <p>{teacher && view === 'DRAFT' ? 'Guardá una actividad y retomá sin compartirla todavía.'
            : teacher ? 'Creá un trabajo práctico, un cuestionario o una evaluación. Podés escribirla vos o partir de una propuesta de Foxy.'
              : 'Tu docente va a compartir las actividades en este espacio.'}</p>
          {writable && view !== 'WITHDRAWN' ? <button type="button" className={claseBoton({ variante: 'primario' })} onClick={onCreate}><FoxmindIcon name="plus" />Crear actividad</button> : null}
        </div>
      </div>
    ) : null}
    {visibles.length ? <ul className="fmr-acts-lista">
      {visibles.map(activity => {
        const borrador = teacher && activity.status === 'DRAFT', titulo = activity.title ?? 'Tu próxima actividad';
        const entregas = teacher && !borrador ? deliveryCounts[activity.id] : undefined;
        return <li key={activity.id}>
          <article className="fmr-acts-fila" aria-label={activity.title ?? 'Borrador sin título'}
            data-student-state={teacher ? undefined : (activity.studentState ?? 'PENDING')}>
            <span className="fmr-acts-ic" aria-hidden="true">
              <FoxmindIcon name={borrador ? 'edit' : activity.type === 'ASSIGNMENT' ? 'attach' : activity.type === 'EVALUATION' ? 'clipboard' : 'list-checks'} />
            </span>
            <div className="fmr-acts-txt">
              <h3>{titulo}</h3>
              <p>{activityTypeLabels[activity.type]} · {borrador ? 'sin publicar' : fecha(activity)}
                {entregas !== undefined ? ` · ${entregas} ${entregas === 1 ? 'entrega' : 'entregas'}` : ''}</p>
              {borrador ? null : <ActivityCurriculum room={room} activity={activity} />}
            </div>
            {estado(activity, teacher)}
            <button type="button" className="fmr-acts-abrir" disabled={busy} aria-label={`Abrir ${activity.title ?? 'borrador sin título'}`}
              onClick={() => onOpen(activity)}>
              <span>{teacher ? (borrador && writable ? 'Seguir creando' : 'Ver actividad') : 'Abrir actividad'}</span>
              <FoxmindIcon name="chevron-right" />
            </button>
          </article>
        </li>;
      })}
    </ul> : null}
  </>;
}
