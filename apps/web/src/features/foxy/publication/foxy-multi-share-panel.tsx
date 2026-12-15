import { useEffect, useRef, useState } from 'react';
import type { Classroom } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Detail } from '../model/classroom-port.ts';
import { confirmShareRows, multiShareLimit, prepareShareRows, shareRowLabels, shareRows, type MultiSharePortsWithClassroom, type ShareRow, type ShareTarget } from './foxy-multi-share.ts';
import { claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

type Choice = { detail: Detail | null; unitId: string | null; topicId: string | null; error: boolean };
type Props = {
  /** Lo que se comparte; null mientras haya cambios sin guardar o una operación en curso. */
  source: { key: string; title: string } | null;
  classrooms: readonly Classroom[];
  ports: MultiSharePortsWithClassroom;
  /** «Material» para Biblioteca; las imágenes y esquemas usan el mismo destino. */
  destination?: string;
  locked?: boolean;
  initialClassroomIds?: readonly string[];
  onShared?: (rows: readonly ShareRow[]) => void;
};

const located = (row: Place) => [row.unitName ?? 'Material adicional', row.topicName ?? 'Sin tema'].join(' · ');
type Place = { unitName: string | null; topicName: string | null };

function target(room: Classroom, pick: Choice, title: string): ShareTarget {
  const unit = pick.detail?.units.find(item => item.id === pick.unitId);
  const topic = unit?.topics.find(item => item.id === pick.topicId);
  return { classroomId: room.id, classroomName: room.name, title: title.trim(), unitId: unit?.id ?? null, unitName: unit?.name ?? null,
    topicId: topic?.id ?? null, topicName: topic?.name ?? null };
}

export function FoxyMultiSharePanel({ source, classrooms, ports, destination = 'Biblioteca', locked = false, initialClassroomIds = [], onShared }: Props) {
  const rooms = classrooms.filter(room => room.role === 'teacher' && !room.archived);
  const [picks, setPicks] = useState<Record<string, Choice>>(() => Object.fromEntries(initialClassroomIds
    .filter(id => rooms.some(room => room.id === id)).map(id => [id, { detail: null, unitId: null, topicId: null, error: false }])));
  const [title, setTitle] = useState(source?.title ?? '');
  // Lo preparado vale para una revisión: si la creación cambia, la revisión final se descarta.
  const [prepared, setPrepared] = useState<{ key: string; rows: ShareRow[] } | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const abort = useRef(new AbortController());
  const loading = useRef(new Set<string>());
  const rows = prepared && prepared.key === source?.key ? prepared.rows : null;
  useEffect(() => () => abort.current.abort(), []);
  useEffect(() => {
    for (const [id, pick] of Object.entries(picks)) {
      if (pick.detail || pick.error || loading.current.has(id)) continue;
      loading.current.add(id);
      ports.loadClassroom(id, abort.current.signal)
        .then(detail => setPicks(current => current[id] ? { ...current, [id]: { ...current[id]!, detail } } : current))
        .catch(() => setPicks(current => current[id] ? { ...current, [id]: { ...current[id]!, error: true } } : current))
        .finally(() => loading.current.delete(id));
    }
  }, [picks, ports]);
  const chosen = rooms.filter(room => picks[room.id]);
  function toggle(room: Classroom, on: boolean) {
    setPicks(({ [room.id]: _removed, ...rest }) => on ? { ...rest, [room.id]: { detail: null, unitId: null, topicId: null, error: false } } : rest);
  }
  const patch = (id: string, value: Partial<Choice>) => setPicks(current => ({ ...current, [id]: { ...current[id]!, ...value } }));
  const replace = (row: ShareRow) => setPrepared(current => current && { ...current, rows: current.rows.map(item => item.classroomId === row.classroomId ? row : item) });
  async function run(key: string, start: ShareRow[], step: (rows: ShareRow[]) => Promise<ShareRow[]>) {
    setBusy(true);
    try { const next = await step(start); setPrepared(current => current?.key === key ? { key, rows: next } : current); return next; }
    catch { return null; } finally { setBusy(false); }
  }
  async function prepare() {
    if (!source || !title.trim() || !chosen.length) return;
    const fresh = shareRows(chosen.map(room => target(room, picks[room.id]!, title)), ports.uuid);
    setPrepared({ key: source.key, rows: fresh }); setReviewed(false);
    await run(source.key, fresh, current => prepareShareRows(current, ports, abort.current.signal, replace));
  }
  async function confirm() {
    if (!rows || !source) return;
    const done = await run(source.key, rows, current => confirmShareRows(current, ports, abort.current.signal, replace));
    if (done) { setReviewed(false); onShared?.(done); }
  }
  const ready = rows?.filter(row => row.state === 'READY') ?? [];
  const failed = rows?.filter(row => row.state === 'FAILED') ?? [];
  const working = !rows || rows.some(row => row.state === 'PREPARING' || row.state === 'PENDING');
  const inactive = locked || busy || !source;
  if (rows) return <section className="fmr-foxy-multi" aria-label="Revisión final">
    <h4>Revisión final</h4>
    <p>Revisá en qué aulas, unidades y temas va a quedar «{rows[0]?.title}». Nada se comparte hasta que confirmes.</p>
    <ul className="fmr-foxy-multi-revision">
      {rows.map(row => <li key={row.classroomId} data-state={row.state}>
        <strong>{row.classroomName}</strong><span>{located(row)}</span><span role="status">{shareRowLabels[row.state]}</span>
        {row.error && <small role="alert">{row.error}</small>}
      </li>)}
    </ul>
    {!working && ready.length > 0 && <label className="fmr-foxy-multi-marca"><input type="checkbox" checked={reviewed} disabled={inactive}
      onChange={event => setReviewed(event.currentTarget.checked)} />Revisé las aulas, las unidades y los temas.</label>}
    <div className="fmr-foxy-multi-acciones">
      <button className={claseBoton()} type="button" disabled={busy}
        onClick={() => { abort.current.abort(); abort.current = new AbortController(); setPrepared(null); setBusy(false); }}>Cambiar aulas</button>
      {failed.length > 0 && <button className={claseBoton()} type="button" disabled={inactive || working}
        onClick={() => source && void run(source.key, rows, current => prepareShareRows(current, ports, abort.current.signal, replace))}>Reintentar las que fallaron</button>}
      {ready.length > 0 && <button type="button" className={claseBoton({ variante: 'primario' })} disabled={inactive || working || !reviewed} onClick={() => void confirm()}>
        {ready.length === 1 ? `Compartir en ${destination} de 1 aula` : `Compartir en ${destination} de ${ready.length} aulas`}</button>}
    </div>
  </section>;
  return <section className="fmr-foxy-multi" aria-label="Compartir en varias aulas">
    <p>Elegí las aulas y, para cada una, la unidad y el tema. Primero se prepara una copia para cada aula y después la revisás antes de compartir.</p>
    <label>Título<input value={title} maxLength={200} disabled={inactive} onChange={event => setTitle(event.currentTarget.value)} /></label>
    {rooms.length === 0 && <p>No tenés aulas activas para compartir.</p>}
    <ul className="fmr-foxy-multi-aulas">
      {rooms.map(room => {
        const pick = picks[room.id], unit = pick?.detail?.units.find(item => item.id === pick.unitId);
        return <li key={room.id}>
          <label><input type="checkbox" checked={!!pick} disabled={inactive || (!pick && chosen.length >= multiShareLimit)}
            onChange={event => toggle(room, event.currentTarget.checked)} />{room.name}</label>
          {pick && !pick.detail && <small role={pick.error ? 'alert' : 'status'}>{pick.error ? 'No pudimos cargar el aula.' : 'Cargando aula…'}</small>}
          {pick?.detail && <span className="fmr-foxy-multi-lugar">
            <select aria-label={`Unidad en ${room.name}`} value={pick.unitId ?? ''} disabled={inactive}
              onChange={event => patch(room.id, { unitId: event.currentTarget.value || null, topicId: null })}>
              <option value="">Material adicional</option>
              {pick.detail.units.filter(item => item.id).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <select aria-label={`Tema en ${room.name}`} value={pick.topicId ?? ''} disabled={inactive || !unit}
              onChange={event => patch(room.id, { topicId: event.currentTarget.value || null })}>
              <option value="">Sin tema</option>
              {unit?.topics.filter(item => item.id).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </span>}
        </li>;
      })}
    </ul>
    {!source && <p>Guardá los cambios antes de compartir.</p>}
    <button type="button" className={claseBoton({ variante: 'primario' })} disabled={inactive || !title.trim() || !chosen.length || chosen.some(room => !picks[room.id]!.detail)}
      onClick={() => void prepare()}>{chosen.length > 1 ? `Preparar para ${chosen.length} aulas` : 'Preparar'}</button>
  </section>;
}
