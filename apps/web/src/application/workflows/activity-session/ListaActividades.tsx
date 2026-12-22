'use client';
import type { ActivitySummary } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { activityTypeLabels } from '../../../features/activity-authoring/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, EstadoVacio, Segmentado } from '../../../../../shared-ui/rediseno/index.ts';

export const teacherViews = [
  { key: 'PUBLISHED', label: 'Publicadas' },
  { key: 'DRAFT', label: 'Borradores' },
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
  if (activity.status === 'DRAFT') return <span className="fmr-act-etq">Borrador</span>;
  if (activity.status === 'WITHDRAWN') return <span className="fmr-act-etq">Retirada</span>;
  return activity.pendingReviewCount
    ? <span className="fmr-act-etq" data-tono="aviso"><i />{activity.pendingReviewCount} sin corregir</span>
    : <span className="fmr-act-etq" data-tono="ok"><i />Al día</span>;
}

/**
 * Lista de actividades del aula: una tarjeta con una fila por actividad, como la maqueta. Abrir sigue en manos de Actividades.
 * Sin estado propio: se llama como función para que el árbol quede a la vista de quien lo dibuja.
 */
export function listaActividades({ room, activities, loaded, view, setView, deliveryCounts, busy, writable, onCreate, onOpen }: {
  room: Detail; activities: ActivitySummary[]; loaded: boolean; view: TeacherView; setView: (view: TeacherView) => void;
  deliveryCounts: Record<string, number>; busy: boolean; writable: boolean; onCreate: () => void; onOpen: (activity: ActivitySummary) => void;
}) {
  const teacher = room.role === 'teacher';
  const visibles = teacher ? activities.filter(activity => activity.status === view) : activities;
  const cuenta = (key: string) => activities.filter(activity => activity.status === key).length;
  const vacio = teacher && view === 'DRAFT' ? { titulo: 'No tenés borradores', texto: 'Guardá una actividad como borrador y retomala cuando quieras: nadie la ve hasta que la publiques.' }
    : teacher && view === 'WITHDRAWN' ? { titulo: 'No hay actividades retiradas', texto: 'Las que retires del aula quedan guardadas acá.' }
      : teacher ? { titulo: 'Todavía no hay actividades', texto: 'Creá un trabajo práctico, un cuestionario o una evaluación. Podés escribirla vos o partir de una propuesta de Foxy.' }
        : { titulo: 'Todavía no hay actividades', texto: 'Cuando tu docente publique una, la vas a encontrar acá.' };
  return <>
    <header className="fmr-acts-cab">
      <div>
        <h2>Actividades</h2>
        <p>{teacher
          ? `${cuenta('PUBLISHED')} ${cuenta('PUBLISHED') === 1 ? 'publicada' : 'publicadas'} · ${cuenta('DRAFT')} en borrador`
          : `${activities.length} ${activities.length === 1 ? 'actividad' : 'actividades'} de tu docente`}</p>
      </div>
      {writable ? <Boton variante="primario" disabled={busy} onClick={onCreate}><FoxmindIcon name="plus" />Crear actividad</Boton> : null}
    </header>
    {teacher && loaded && (cuenta('DRAFT') > 0 || cuenta('WITHDRAWN') > 0 || view !== 'PUBLISHED') ? (
      <Segmentado etiqueta="Filtrar actividades por estado" clase="fmr-acts-filtros" valor={view} onElegir={setView}
        opciones={teacherViews.filter(item => item.key !== 'WITHDRAWN' || cuenta('WITHDRAWN'))
          .map(({ key, label }) => ({ valor: key, contenido: <>{label}<span>{cuenta(key)}</span></> }))} />
    ) : null}
    {loaded ? <section className="fmr-tarjeta" aria-label={teacher ? teacherViews.find(item => item.key === view)!.label : 'Tus actividades'}>
      {!visibles.length ? <EstadoVacio foxy="libros" titulo={vacio.titulo}
        accion={writable && view !== 'WITHDRAWN' ? <Boton variante="primario" onClick={onCreate}><FoxmindIcon name="plus" />Crear actividad</Boton> : undefined}>{vacio.texto}</EstadoVacio>
        : <ul className="fmr-acts-lista">{visibles.map(activity => {
          const borrador = teacher && activity.status === 'DRAFT', titulo = activity.title ?? 'Borrador sin título';
          const entregas = teacher && !borrador ? deliveryCounts[activity.id] : undefined;
          return <li key={activity.id}>
            <article aria-label={titulo} data-student-state={teacher ? undefined : (activity.studentState ?? 'PENDING')}>
              <button type="button" className="fmr-ren" disabled={busy} aria-label={`Abrir ${titulo}`} aria-describedby={`actividad-${activity.id}`} onClick={() => onOpen(activity)}>
                <span className="fmr-ren-ic" aria-hidden="true">
                  <FoxmindIcon name={activity.type === 'ASSIGNMENT' ? 'attach' : activity.type === 'EVALUATION' ? 'clipboard' : 'list-checks'} />
                </span>
                <span className="fmr-ren-cuerpo" id={`actividad-${activity.id}`}>
                  <span className="fmr-ren-txt"><strong>{titulo}</strong><small>{activityTypeLabels[activity.type]} · {borrador ? 'sin publicar' : fecha(activity)}
                    {entregas !== undefined ? ` · ${entregas} ${entregas === 1 ? 'entrega' : 'entregas'}` : ''}</small></span>
                  {estado(activity, teacher)}
                </span>
                <FoxmindIcon name="chevron-right" />
              </button>
            </article>
          </li>;
        })}</ul>}
    </section> : null}
  </>;
}
