import type { ReactNode } from 'react';
import type { StudyExam } from '../../model/study-contracts.ts';
import { studyReviewActivities } from '../../../../../../../src/core/domain/study/review.ts';

type Sesion = StudyExam['sessions'][number];

/** «lun 14 dic» y «17:00 · 25 min», en la zona horaria del plan. */
export function momentoSesion(sesion: Pick<Sesion, 'startAt' | 'minutes'>, zona?: string) {
  const formato = (opciones: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-AR', { timeZone: zona, ...opciones }).format(new Date(sesion.startAt));
  return { dia: formato({ weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, ''),
    hora: `${formato({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })} · ${sesion.minutes} min` };
}

/** Los momentos de un plan de repaso, uno por renglón (`.rp` de la maqueta): el día, la hora y qué hacer. `extra` agrega acciones propias. */
export function SesionesRepaso({ exam, sesiones = exam.sessions, temas, actividades: dadas, extra }: {
  exam: Pick<StudyExam, 'sessions' | 'timeZone'>; sesiones?: readonly Sesion[]; temas: ReadonlyMap<string, string>;
  actividades?: ReadonlyMap<string, string>; extra?: (sesion: Sesion) => ReactNode;
}) {
  const actividades = dadas ?? studyReviewActivities(sesiones, exam.timeZone);
  return <ol className="fmr-estudio-rp">{sesiones.map(sesion => {
    const { dia, hora } = momentoSesion(sesion, exam.timeZone), nombres = sesion.topicIds.map(id => temas.get(id)).filter(Boolean).join(' · ');
    return <li key={sesion.id}>
      <b>{dia}</b><span>{hora}</span>
      <div><strong>{sesion.title}</strong>{nombres && nombres !== sesion.title && <em>{nombres}</em>}<small>{actividades.get(sesion.id)}</small>{extra?.(sesion)}</div>
    </li>;
  })}</ol>;
}
