'use client';
import { useEffect, useRef, useState } from 'react';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { Notice } from '../ui/estudio-nota.tsx';
import { studyProgressSharingConsent as consent } from '../../../../../../src/core/contracts/study-progress-sharing.ts';
import type { StudyProgressSharing } from '../../../../../../src/core/contracts/study-progress-sharing.ts';
import type { ProgressSharingClient } from '../api/study-http.ts';
import styles from './study-shared-strategy.module.css';

type Room = { id: string; name: string };

/** D5: el estudiante decide si comparte el estado de sus temas con el docente del aula vinculada. Por defecto, no. */
export function StudyProgressSharingDialog({ client, folderId, room, onClose }: {
  client: ProgressSharingClient; folderId: string; room: Room; onClose: () => void;
}) {
  const [sharing, setSharing] = useState<StudyProgressSharing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [age, setAge] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [failure, setFailure] = useState('');
  const [status, setStatus] = useState('');
  const [revision, setRevision] = useState(0);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    void client.progressSharing(folderId, controller.signal).then(({ sharing: current }) => {
      if (controller.signal.aborted) return;
      setSharing(current?.classroomId === room.id ? current : null);
    }).catch(() => {
      if (!controller.signal.aborted) setFailure('No pudimos consultar si compartís tu estudio. Si cambió el vínculo con tu aula, volvé a abrir la carpeta.');
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [client, folderId, room.id, revision]);

  async function change(operation: 'share' | 'withdraw') {
    if (saving || (operation === 'share' && !age)) return;
    const controller = new AbortController();
    request.current = controller;
    setSaving(true);
    setFailure('');
    setStatus('');
    try {
      const response = operation === 'share'
        ? await client.shareProgress(folderId, { classroomId: room.id, consentVersion: consent.version, ageConfirmed: true }, controller.signal)
        : await client.withdrawProgress(folderId, controller.signal);
      if (controller.signal.aborted) return;
      setSharing(response.sharing);
      setWithdrawing(false);
      setAge(false);
      setStatus(operation === 'share'
        ? `Listo. El docente de ${room.name} ya puede ver el estado de tus temas.`
        : `Dejaste de compartir. El docente de ${room.name} ya no lo ve.`);
    } catch {
      if (!controller.signal.aborted) setFailure('No pudimos confirmar el cambio. Actualizá el estado antes de volver a intentarlo.');
    } finally {
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  const since = sharing ? new Date(sharing.consentedAt).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return <Dialogo titulo={consent.title} onClose={() => { if (!saving) onClose(); }}>
    <div className={styles.content} aria-busy={loading || saving}>
      {loading ? <p role="status">Consultando…</p> : null}
      {status ? <Notice>{status}</Notice> : null}
      {failure ? <Notice error>{failure} <button type="button" onClick={() => {
        setLoading(true);
        setFailure('');
        setRevision(value => value + 1);
      }}>Actualizar</button></Notice> : null}
      {!loading && !sharing ? <>
        <p>{consent.benefit}</p>
        <h3>Qué se comparte</h3>
        <ul>{consent.shared.map(item => <li key={item}>{item}</li>)}</ul>
        <p><strong>Qué queda privado.</strong> {consent.private}</p>
        <p><strong>Con quién.</strong> {consent.audience} Aula: {room.name}.</p>
        <p><strong>El semáforo.</strong> {consent.priority}</p>
        <p>{consent.optional}</p>
        <p>{consent.withdraw}</p>
        <label className={styles.room}><input type="checkbox" checked={age} onChange={event => setAge(event.target.checked)} /><span>{consent.age}</span></label>
        <footer>
          <button type="button" disabled={saving} onClick={onClose}>Ahora no</button>
          <button type="button" className={claseBoton({ variante: 'primario' })} disabled={saving || !age} onClick={() => void change('share')}>Compartir con el docente de {room.name}</button>
        </footer>
      </> : null}
      {!loading && sharing ? <>
        <h3>Compartís tu estudio con el docente de {room.name}</h3>
        <p>Desde el {since}. Ve el estado de cada tema, los tipos de error frecuentes, cuántas prácticas hiciste y cuándo fue la última.</p>
        <p>{consent.private}</p>
        {withdrawing ? <>
          <p>{consent.withdraw}</p>
          <footer>
            <button type="button" disabled={saving} onClick={() => setWithdrawing(false)}>Cancelar</button>
            <button type="button" className={claseBoton({ variante: 'primario' })} disabled={saving} onClick={() => void change('withdraw')}>Dejar de compartir</button>
          </footer>
        </> : <footer>
          <button type="button" onClick={onClose}>Cerrar</button>
          <button type="button" onClick={() => setWithdrawing(true)}>Dejar de compartir</button>
        </footer>}
      </> : null}
    </div>
  </Dialogo>;
}
