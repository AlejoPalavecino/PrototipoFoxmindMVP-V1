'use client';
import { useEffect, useRef, useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Boton, Dialogo, EstadoCarga, Interruptor, Marca, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { studyProgressSharingConsent as consent } from '../../../../../../src/core/contracts/study-progress-sharing.ts';
import type { StudyProgressSharing } from '../../../../../../src/core/contracts/study-progress-sharing.ts';
import type { ProgressSharingClient } from '../api/study-http.ts';

type Room = { id: string; name: string };

/** D5: el estudiante decide si comparte el estado de sus temas con el docente del aula vinculada. Por defecto, no. */
export function StudyProgressSharingDialog({ client, folderId, room, onClose }: {
  client: ProgressSharingClient; folderId: string; room: Room; onClose: () => void;
}) {
  const [sharing, setSharing] = useState<StudyProgressSharing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [age, setAge] = useState(false);
  /** Lo que la persona marcó y todavía no guardó. */
  const [eleccion, setEleccion] = useState<boolean | null>(null);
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
      setEleccion(null);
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
  const quiere = eleccion ?? !!sharing, cambia = !loading && quiere !== !!sharing;
  return <Dialogo titulo={consent.title} sub={`Con el docente de ${room.name}`} onClose={() => { if (!saving) onClose(); }} pie={<>
    <Boton disabled={saving} onClick={onClose}>{cambia ? 'Cancelar' : 'Cerrar'}</Boton>
    <Boton variante="primario" ocupado={saving} disabled={!cambia || (quiere && !age)} onClick={() => void change(quiere ? 'share' : 'withdraw')}>Guardar</Boton>
  </>}>
    <div className="fmr-estudio-comp" aria-busy={loading || saving}>
      {loading ? <EstadoCarga texto="Consultando si compartís tu estudio" /> : null}
      {status ? <Nota tono="ok" rol="status">{status}</Nota> : null}
      {failure ? <Nota tono="error" como="div" rol="alert"><p>{failure}</p><Boton tamano="ch" onClick={() => {
        setLoading(true);
        setFailure('');
        setRevision(value => value + 1);
      }}>Actualizar</Boton></Nota> : null}
      {!loading ? <>
        <div className="fmr-estudio-comp-on"><Interruptor titulo="Compartir mi avance" desc={sharing ? `Lo compartís desde el ${since}. ${consent.withdraw}` : `${consent.benefit} ${consent.optional}`}
          checked={quiere} disabled={saving} onChange={event => { setEleccion(event.target.checked); setStatus(''); if (!event.target.checked) setAge(false); }} /></div>
        <section className="fmr-estudio-comp-que" data-apagado={!quiere || undefined}>
          <h3>Qué ve tu docente</h3>
          <ul>{consent.shared.map(item => <li key={item}><FoxmindIcon name="check" /><span>{item}</span></li>)}</ul>
          <p><strong>El semáforo.</strong> {consent.priority}</p>
          {!sharing && <p>{consent.withdraw}</p>}
        </section>
        {quiere && !sharing && <Marca checked={age} disabled={saving} onChange={event => setAge(event.target.checked)}>{consent.age}</Marca>}
        <p className="fmr-estudio-comp-privado"><FoxmindIcon name="lock" /><span>{consent.private} {consent.audience}</span></p>
      </> : null}
    </div>
  </Dialogo>;
}
