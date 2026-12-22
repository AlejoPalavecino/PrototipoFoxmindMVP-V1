import type { Dispatch, SetStateAction } from 'react';
import type { StudyExam } from '../../model/study-contracts.ts';

import { Boton, Desplegable, Dialogo } from '../../../../../../shared-ui/rediseno/index.ts';
type Session = StudyExam['sessions'][number];
import { studyInstant } from '../../model/study-time';
import { studyReviewActivityLimit } from '../../../../../../../src/core/domain/study/review.ts';

const avisos = [
  { value: '', label: 'Sin aviso' },
  { value: '0', label: 'Al comenzar' },
  { value: '15', label: '15 minutos antes' },
  { value: '60', label: '1 hora antes' },
  { value: '1440', label: '1 día antes' },
];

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
  return (<Dialogo cerrarAfuera={false} titulo="Acomodá esta sesión" sub="Busquemos un momento que te sirva." onClose={() => setEditing(undefined)} pie={<>
    <Boton onClick={() => setEditing(undefined)}>Volver al plan</Boton>
    <Boton type="submit" form="estudio-sesion" variante="primario">Aplicar al plan</Boton>
  </>}>
    <form id="estudio-sesion" className="fmr-estudio-form" onSubmit={(event) => {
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
      <div className="fmr-estudio-campo">
        <span aria-hidden="true">Aviso dentro de FoxMind</span>
        <Desplegable id="estudio-sesion-aviso" label="Aviso dentro de FoxMind" value={String(editing.reminderMinutes ?? '')} options={avisos}
          onChange={(value) => setEditing({ ...editing, reminderMinutes: value === '' ? null : Number(value) })} />
      </div>
      <p className="fmr-estudio-nota-pie">
        Duración: {editing.minutes} minutos. Los cambios todavía no se guardan en el plan.
      </p>
    </form>
  </Dialogo>);

}
