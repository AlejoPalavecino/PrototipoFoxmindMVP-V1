
import type { StudyExam } from '../../model/study-contracts.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';

type Session = StudyExam['sessions'][number];
export function renderStudyExamOverview({ exam, sessions, longDate }: {
  exam: StudyExam;
  sessions: Session[];
  longDate: (instant: string) => string;
}) {
  const minutos = sessions.reduce((total, session) => total + session.minutes, 0);
  return (<div className="fmr-estudio-plan-cab">
    <span className="fmr-renglon-ic" aria-hidden="true"><FoxmindIcon name="calendar" /></span>
    <div>
      <h3>{exam.title ?? 'Mi repaso'}</h3>
      <p>{[exam.examAt && `Evaluación: ${longDate(exam.examAt)}`, `${sessions.length} ${sessions.length === 1 ? 'sesión' : 'sesiones'}`, `${minutos} min en total`].filter(Boolean).join(' · ')}</p>
    </div>
  </div>);
}
