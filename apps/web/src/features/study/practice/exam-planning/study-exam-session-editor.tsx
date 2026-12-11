import type { Dispatch, SetStateAction } from 'react';
import type { StudyExam } from '../../model/study-contracts.ts';

import { Dialogo, claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';
type Session = StudyExam['sessions'][number];
import { studyInstant } from '../../model/study-time';
import { studyReviewActivityLimit } from '../../../../../../../src/core/domain/study/review.ts';

export function renderStudyExamSessionEditor({ editing, suggestedActivity, timeZone, local, setEditing, setSessions, setDirty, setError }: {
  editing: Session;
  suggestedActivity?: string;
  timeZone: string;
  local: (instant: string) => string;
  setEditing: (session: Session | undefined) => void;
  setSessions: Dispatch<SetStateAction<Session[]>>;
  setDirty: (value: boolean) => void;
  setError: (value: string) => void;
}) {
  return (<Dialogo cerrarAfuera={false} titulo="Acomodá esta sesión" sub="Busquemos un momento que te sirva." onClose={() => setEditing(undefined)}>
    <form className="fmr-estudio-form" onSubmit={(event) => {
      event.preventDefault();
      if (!editing.title.trim())
        return;
      setSessions((items) => items.map((item) => (item.id === editing.id ? editing : item)));
      setDirty(true);
      setEditing(undefined);

    }}>
      <label className="fmr-estudio-campo">
        Actividad
        <input
          className="fmr-entrada"
          required
          maxLength={120}
          value={editing.title}
          onChange={(event) => setEditing({
            ...editing,
            title: event.target.value

          })} />
      </label>
      <label className="fmr-estudio-campo">
        Qué vas a practicar
        <textarea className="fmr-entrada" rows={3} maxLength={studyReviewActivityLimit} value={editing.activity ?? suggestedActivity ?? ''}
          onChange={(event) => setEditing({ ...editing, activity: event.target.value })} />
      </label>
      <div className="fmr-estudio-par">
        <label className="fmr-estudio-campo">
          Fecha
          <input
            className="fmr-entrada"
            type="date"
            required
            value={local(editing.startAt).slice(0, 10)}
            onChange={(event) => {
              try {
                const startAt = studyInstant(event.target.value + 'T' + local(editing.startAt).slice(11), timeZone);
                setEditing({
                  ...editing,
                  startAt,
                  endAt: new Date(Date.parse(startAt) + editing.minutes * 60000).toISOString(),

                });

              }
              catch (error) {
                setError(error instanceof Error ? error.message : 'Revisá el horario.');

              }

            }} />
        </label>
        <label className="fmr-estudio-campo">
          Empieza a las
          <input
            className="fmr-entrada"
            type="time"
            required
            value={local(editing.startAt).slice(11)}
            onChange={(event) => {
              try {
                const startAt = studyInstant(local(editing.startAt).slice(0, 10) + 'T' + event.target.value, timeZone);
                setEditing({
                  ...editing,
                  startAt,
                  endAt: new Date(Date.parse(startAt) + editing.minutes * 60000).toISOString(),

                });

              }
              catch (error) {
                setError(error instanceof Error ? error.message : 'Revisá el horario.');

              }

            }} />
        </label>
      </div>
      <label className="fmr-estudio-campo">
        Aviso dentro de FoxMind
        <select className="fmr-entrada" value={editing.reminderMinutes ?? ''} onChange={(event) => setEditing({
          ...editing,
          reminderMinutes: event.target.value === '' ? null : Number(event.target.value),
        })}>
          <option value="">Sin aviso</option>
          <option value="0">Al comenzar</option>
          <option value="15">15 minutos antes</option>
          <option value="60">1 hora antes</option>
          <option value="1440">1 día antes</option>
        </select>
      </label>
      <p className="fmr-estudio-nota-pie">
        Duración: {editing.minutes} minutos. Los cambios todavía no se guardan en el plan.
      </p>
      <footer className="fmr-estudio-pie">
        <button type="button" className={claseBoton()} onClick={() => setEditing(undefined)}>
          Volver al plan
        </button>
        <button className={claseBoton({ variante: 'primario' })}>Aplicar al plan</button>
      </footer>
    </form>
  </Dialogo>);

}
