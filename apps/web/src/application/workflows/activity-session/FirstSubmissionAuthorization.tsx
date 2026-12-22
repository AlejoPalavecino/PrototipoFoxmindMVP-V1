'use client';
import { useEffect, useId, useState } from 'react';
import type { ActivityEligibilityData } from '../../../../../../src/core/contracts/participation.ts';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { DeadlineResolution } from '../../../../../../src/core/contracts/activities.ts';
import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { Boton, CampoPlazo, Desplegable, Dialogo, Nota, OcurrenciaPlazo } from '../../../../../shared-ui/rediseno/index.ts';

/** Habilitar la primera entrega de quien sólo podía consultar la actividad, con un plazo propio. */
export function FirstSubmissionAuthorization({ api, room, activityId, onClose, onChanged }: {
  api: ClassroomClient; room: Detail; activityId: string; onClose: () => void; onChanged: () => Promise<void>;
}) {
  const [roster, setRoster] = useState<ActivityEligibilityData | null>(null), [student, setStudent] = useState('');
  const [local, setLocal] = useState(''), [resolution, setResolution] = useState<DeadlineResolution | null>(null), [offset, setOffset] = useState<number | null>(null);
  const formulario = useId();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { const controller = new AbortController(); void api.call<ActivityEligibilityData>(`/${room.id}/activities/${activityId}/eligibility`, 'GET', undefined, controller.signal)
    .then(setRoster).catch(e => { if (!controller.signal.aborted) setError(e.message); }); return () => controller.abort(); }, [api, room.id, activityId]);
  async function deadline() {
    const result = await api.call<DeadlineResolution>(`/${room.id}/activities/deadline`, 'POST', { local }); setResolution(result);
    if (result.reason === 'NONEXISTENT') throw new Error('Esa hora no existe en la zona del aula. Elegí otra.');
    if (result.reason === 'AMBIGUOUS' && offset === null) throw new Error('Elegí una ocurrencia de la hora repetida.');
    return offset === null ? { local } : { local, offsetMinutes: offset };
  }
  async function run(action: () => Promise<void>) { setBusy(true); setError(''); try { await action(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }
  const elegibles = roster?.students.filter(member => !member.expected && member.reason !== null) ?? [];
  return <Dialogo titulo="Habilitar primera entrega" sub="Para quien sólo puede consultar la actividad." onClose={onClose} pie={<>
    <Boton disabled={busy} onClick={onClose}>Cancelar autorización</Boton>
    <Boton variante="primario" type="submit" form={formulario} disabled={busy || !student || !local || !roster?.published}>Confirmar primera entrega</Boton>
  </>}><form id={formulario} className="fmr-cor-form" onSubmit={e => { e.preventDefault(); void run(async () => {
    if (!roster) return;
    await api.call(`/${room.id}/activities/${activityId}/authorize-first`, 'POST', { revision: roster.revision, studentId: student, deadline: await deadline() });
    await onChanged(); onClose();
  }); }}>
    <p>Le habilitás una entrega con un plazo futuro propio. No crea un intento ni cuenta como entregada.</p>
    {error ? <Nota tono="error">{error}</Nota> : null}
    <div className="fmr-cor-campo"><span className="fmr-etq">Estudiante</span>
      <Desplegable id={`${formulario}-estudiante`} label="Estudiante para primera entrega" ancho value={student} disabled={busy || !roster} onChange={setStudent}
        options={[{ value: '', label: 'Elegí un estudiante' }, ...elegibles.map(member => ({ value: member.studentId, label: `${member.lastName}, ${member.firstName}` }))]} /></div>
    {roster && !elegibles.length ? <p className="fmr-ayuda">No hay estudiantes para habilitar: todos tienen esta entrega o no forman parte del aula.</p> : null}
    <CampoPlazo claseCampo="fmr-cor-campo" etiqueta={<>Plazo individual futuro · {room.timezone}</>} aria="Plazo individual futuro" requerido valor={local}
      onCambio={valor => { setLocal(valor); setResolution(null); setOffset(null); }} />
    <Boton variante="plano" tamano="ch" disabled={busy || !local} onClick={() => void run(async () => { await deadline(); })}>Verificar plazo individual</Boton>
    <OcurrenciaPlazo claseCampo="fmr-cor-campo" resolucion={resolution} etiqueta="Ocurrencia del plazo individual" aria="Ocurrencia del plazo individual" elegida={offset} onElegir={setOffset} />
  </form></Dialogo>;
}
