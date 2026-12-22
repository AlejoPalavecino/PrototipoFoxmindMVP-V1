
import type { StudyExam } from '../../model/study-contracts.ts';
import { FoxmindIcon } from '../../../../../../shared-ui/FoxmindIcon';
import { Boton, Dialogo, Nota } from '../../../../../../shared-ui/rediseno/index.ts';
import { SesionesRepaso } from './study-sesiones.tsx';
type Session = StudyExam['sessions'][number];
export function renderStudyExamAgendaConfirmation({ exam, sessions, activities, selection, saving, busy, error, setConfirmation, onConfirm }: {
  exam: Pick<StudyExam, 'sessions' | 'timeZone'>;
  sessions: Session[];
  activities: ReadonlyMap<string, string>;
  selection: string[];
  saving: boolean;
  busy: boolean;
  error: string;
  setConfirmation: (value: boolean) => void;
  onConfirm: () => void;
}) {
  return (<Dialogo titulo="Estos momentos van a tu agenda" sub={`${selection.length} ${selection.length === 1 ? 'sesión personal' : 'sesiones personales'} de repaso`}
    onClose={() => { if (!saving) setConfirmation(false); }} pie={<>
      <Boton disabled={busy || saving} onClick={() => setConfirmation(false)}>Volver al plan</Boton>
      <Boton variante="primario" ocupado={saving} disabled={busy} onClick={onConfirm}><FoxmindIcon name="check" />Agregar a mi Agenda</Boton>
    </>}>
    <div className="fmr-estudio-form">
      <SesionesRepaso exam={exam} actividades={activities} temas={new Map()} sesiones={sessions.filter((session) => selection.includes(session.id))} />
      <p className="fmr-estudio-nota-pie">
        Se guardará el plan y se agregarán sólo las sesiones elegidas. No cambia las fechas de
        tus actividades del aula.
      </p>
      {error && <Nota tono="error">{error}</Nota>}
    </div>
  </Dialogo>);
}
