import { useEffect, useRef, useState } from 'react';
import type { Classroom } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Detail } from '../model/classroom-port.ts';
import { activityRoomInputs, activityRoomLabels, createActivityDrafts, type ActivityContent, type ActivityDraftPort, type ActivityRoom } from './foxy-activity-multi-room.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

type Choice = { detail: Detail | null; unitId: string; topicIds: string[]; error: boolean };
type Props = {
  content: ActivityContent;
  /** null mientras haya cambios sin guardar. */
  source: { id: string; revision: string } | null;
  classrooms: readonly Classroom[];
  loadClassroom(id: string, signal: AbortSignal): Promise<Detail>;
  prepare: ActivityDraftPort;
  locked?: boolean;
  onOpen?(classroomId: string, activityId: string): void;
  uuid?: () => string;
};

export function FoxyActivityMultiRoom({ content, source, classrooms, loadClassroom, prepare, locked = false, onOpen, uuid = () => crypto.randomUUID() }: Props) {
  const rooms = classrooms.filter(room => room.role === 'teacher' && !room.archived);
  const [picks, setPicks] = useState<Record<string, Choice>>({});
  const [review, setReview] = useState<ActivityRoom[] | null>(null);
  const [created, setCreated] = useState<Record<string, ActivityRoom>>({});
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const abort = useRef(new AbortController());
  const loading = useRef(new Set<string>());
  useEffect(() => () => abort.current.abort(), []);
  useEffect(() => {
    for (const [id, pick] of Object.entries(picks)) {
      if (pick.detail || pick.error || loading.current.has(id)) continue;
      loading.current.add(id);
      loadClassroom(id, abort.current.signal)
        .then(detail => setPicks(current => current[id] ? { ...current, [id]: { ...current[id]!, detail } } : current))
        .catch(() => setPicks(current => current[id] ? { ...current, [id]: { ...current[id]!, error: true } } : current))
        .finally(() => loading.current.delete(id));
    }
  }, [picks, loadClassroom]);
  const chosen = rooms.filter(room => picks[room.id] && !created[room.id]);
  const complete = chosen.length > 0 && chosen.every(room => { const pick = picks[room.id]!; return pick.detail && pick.unitId && pick.topicIds.length; });
  const patch = (id: string, value: Partial<Choice>) => setPicks(current => ({ ...current, [id]: { ...current[id]!, ...value } }));
  function toReview() {
    if (!source || !complete) return;
    const next = chosen.map(room => {
      const pick = picks[room.id]!, unit = pick.detail!.units.find(item => item.id === pick.unitId)!;
      return { classroomId: room.id, classroomName: room.name, classroomRevision: pick.detail!.revision, unitId: pick.unitId, unitName: unit.name,
        topicIds: pick.topicIds, topicNames: unit.topics.filter(topic => topic.id && pick.topicIds.includes(topic.id)).map(topic => topic.name),
        requestId: uuid(), state: 'PENDING' as const, activityId: null, error: null };
    });
    try { activityRoomInputs(next, content, source); } catch { setError('Completá el contenido, la rúbrica y, en cada aula, la unidad y al menos un tema.'); return; }
    setError(''); setReviewed(false); setReview(next);
  }
  async function create() {
    if (!source || !review) return;
    setBusy(true);
    const replace = (row: ActivityRoom) => setReview(current => current?.map(item => item.classroomId === row.classroomId ? row : item) ?? null);
    try {
      const done = await createActivityDrafts(review, content, source, prepare, abort.current.signal, replace);
      setReview(done);
      setCreated(current => ({ ...current, ...Object.fromEntries(done.filter(row => row.state === 'CREATED').map(row => [row.classroomId, row])) }));
    } catch { setError('El recurso cambió. Revisá la versión guardada antes de continuar.'); } finally { setBusy(false); }
  }
  function back() {
    // Las aulas que fallaron recargan su revisión; las ya creadas no se vuelven a crear.
    setPicks(current => Object.fromEntries(Object.entries(current).map(([id, pick]) =>
      [id, review?.some(row => row.classroomId === id && row.state === 'FAILED') ? { ...pick, detail: null, error: false } : pick])));
    setReview(null); setReviewed(false);
  }
  const inactive = locked || busy || !source;
  if (review) {
    const pending = review.filter(row => row.state === 'PENDING' || row.state === 'UNCERTAIN');
    return <section className="fmr-foxy-multi" aria-label="Revisión final de los borradores">
      <h4>Revisión final</h4>
      <p>Se va a crear un borrador privado de «{content.title}» en cada aula. Los estudiantes no lo ven hasta que lo asignes desde Actividades.</p>
      <ul className="fmr-foxy-multi-revision">
        {review.map(row => <li key={row.classroomId} data-state={row.state === 'CREATED' ? 'PUBLISHED' : row.state}>
          <strong>{row.classroomName}</strong><span>{row.unitName} · {row.topicNames.join(', ')}</span><span role="status">{activityRoomLabels[row.state]}</span>
          {row.activityId && onOpen && <button className={claseBoton({ variante: 'plano' })} type="button" onClick={() => onOpen(row.classroomId, row.activityId!)}>Abrir borrador</button>}
          {row.error && <small role="alert">{row.error}</small>}
        </li>)}
      </ul>
      {pending.length > 0 && <label className="fmr-foxy-multi-marca"><input type="checkbox" checked={reviewed} disabled={inactive}
        onChange={event => setReviewed(event.currentTarget.checked)} />Revisé las aulas, las unidades y los temas.</label>}
      {error && <p role="alert">{error}</p>}
      <div className="fmr-foxy-multi-acciones">
        <button className={claseBoton()} type="button" disabled={busy} onClick={back}>Cambiar aulas</button>
        {pending.length > 0 && <button type="button" className={claseBoton({ variante: 'primario' })} disabled={inactive || !reviewed} onClick={() => void create()}>
          {pending.length === 1 ? 'Crear 1 borrador privado' : `Crear ${pending.length} borradores privados`}</button>}
      </div>
    </section>;
  }
  return <section className="fmr-foxy-multi" aria-label="Borrador en varias aulas">
    <p>Usa el título, el objetivo, las consignas y la rúbrica de arriba. Elegí las aulas y, en cada una, la unidad y los temas.</p>
    <ul className="fmr-foxy-multi-aulas">
      {rooms.map(room => {
        const pick = picks[room.id], done = created[room.id], unit = pick?.detail?.units.find(item => item.id === pick.unitId);
        return <li key={room.id}>
          <label><input type="checkbox" checked={!!pick} disabled={inactive || !!done}
            onChange={event => { const on = event.currentTarget.checked; setPicks(({ [room.id]: _removed, ...rest }) =>
              on ? { ...rest, [room.id]: { detail: null, unitId: '', topicIds: [], error: false } } : rest); }} />{room.name}</label>
          {done && <span role="status">{activityRoomLabels.CREATED}</span>}
          {pick && !done && !pick.detail && <small role={pick.error ? 'alert' : 'status'}>{pick.error ? 'No pudimos cargar el aula.' : 'Cargando aula…'}</small>}
          {pick?.detail && !done && <span className="fmr-foxy-multi-lugar">
            <select aria-label={`Unidad en ${room.name}`} value={pick.unitId} disabled={inactive}
              onChange={event => patch(room.id, { unitId: event.currentTarget.value, topicIds: [] })}>
              <option value="">Elegí una unidad</option>
              {pick.detail.units.filter(item => item.id).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            {unit?.topics.filter(topic => topic.id).map(topic => <label key={topic.id}><input type="checkbox" disabled={inactive}
              checked={pick.topicIds.includes(topic.id!)} aria-label={`${topic.name} en ${room.name}`}
              onChange={() => patch(room.id, { topicIds: pick.topicIds.includes(topic.id!) ? pick.topicIds.filter(id => id !== topic.id) : [...pick.topicIds, topic.id!] })} />
              {topic.name}</label>)}
          </span>}
        </li>;
      })}
    </ul>
    {!source && <p>Guardá los cambios del recurso antes de continuar.</p>}
    {error && <p role="alert">{error}</p>}
    <button type="button" className={claseBoton({ variante: 'primario' })} disabled={inactive || !complete} onClick={toReview}>Revisar borradores</button>
  </section>;
}
