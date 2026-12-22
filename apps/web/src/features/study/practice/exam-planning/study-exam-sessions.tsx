
import type { StudyDetail, StudyExam } from '../../model/study-contracts.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { Boton, Marca, Nota, claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';
import { SesionesRepaso } from './study-sesiones.tsx';
type Session = StudyExam['sessions'][number];
export function renderStudyExamSessions({ exam, sessions, activities, selection, scheduled, busy, saving, setSelection, setEditing, local, allTopics }: {
  exam: StudyExam;
  sessions: Session[];
  activities: ReadonlyMap<string, string>;
  selection: string[];
  scheduled: ReadonlyMap<string, string>;
  busy: boolean;
  saving: boolean;
  setSelection: (value: string[]) => void;
  setEditing: (session: Session) => void;
  local: (instant: string) => string;
  allTopics: StudyDetail['folder']['units'][number]['topics'];
}) {
  return <SesionesRepaso exam={exam} sesiones={sessions} actividades={activities} temas={new Map(allTopics.map((topic) => [topic.id, topic.title]))} extra={(session) => {
    const agendaEvent = scheduled.get(session.id);
    return <>
      {exam.conflicts?.filter((conflict) => conflict.sessionId === session.id)
        .map((conflict) => <Nota key={conflict.occurrenceId} tono="aviso">Coincide con «{conflict.title}» en tu Agenda.</Nota>)}
      <div className="fmr-estudio-rp-acciones">
        {agendaEvent ? <>
          <span className="fmr-etq" data-tipo="dado"><FoxmindIcon name="check" />En agenda</span>
          <a className={claseBoton({ tamano: 'ch', variante: 'plano' })} href={`/agenda?event=${encodeURIComponent(agendaEvent)}&date=${local(session.startAt).slice(0, 10)}`}>Ver en Agenda</a>
        </> : <>
          <Marca aria-label={`Agendar ${session.title}`} checked={selection.includes(session.id)} disabled={busy || saving}
            onChange={(event) => setSelection(event.target.checked ? [...selection, session.id] : selection.filter((id) => id !== session.id))}>Agendar</Marca>
          <Boton tamano="ch" variante="plano" disabled={busy || saving} aria-label={`Editar ${session.title}`} onClick={() => setEditing({ ...session })}><FoxmindIcon name="edit" />Editar</Boton>
        </>}
      </div>
    </>;
  }} />;
}
