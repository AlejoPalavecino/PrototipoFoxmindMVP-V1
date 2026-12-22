'use client';
import { useCallback, useEffect, useState } from 'react';
import type { GradeCorrectionsOperations } from '../model/grading-operations.ts';
import type { GradeCorrectionsData } from '../../../../../../src/core/contracts/grading.ts';
import { Boton, Dialogo, EstadoVista, Nota, useAvisosSiHay } from '../../../../../shared-ui/rediseno/index.ts';

export function PublishedGradeCorrection({ operations, roomId, attemptId, onChanged }: {
  operations: GradeCorrectionsOperations; roomId: string; attemptId: string; onChanged: () => Promise<void>;
}) {
  const [data, setData] = useState<GradeCorrectionsData | null>(null), [grade, setGrade] = useState(''), [reason, setReason] = useState('');
  const avisar = useAvisosSiHay();
  const [confirming, setConfirming] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [saved, setSaved] = useState(false);
  const load = useCallback(async (signal?: AbortSignal) => {
    const next = await operations.load(signal); setData(next); return next;
  }, [operations]);
  useEffect(() => { const controller = new AbortController(); setData(null);
    void load(controller.signal).catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort(); }, [load]);
  const valid = /^(?:[0-9](?:\.\d{1,2})?|10(?:\.0{1,2})?)$/.test(grade) && !!reason.trim() && reason.length <= 5000;
  const writable = !!data?.canCorrect && !busy;
  const change = () => { setSaved(false); setConfirming(false); };
  async function run(work: () => Promise<void>) {
    setBusy(true); setError(''); setSaved(false);
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const coma = (valor: string) => valor.replace('.', ',');
  return <section className="fmr-act-tarjeta fmr-cor-rectificar" aria-label="Rectificación de calificación publicada">
    <h2>Rectificar calificación publicada</h2>
    {error && !confirming ? <Nota tono="error">{error} La rectificación no se confirmó. Recargá para consultar el estado actual.</Nota> : null}
    {!data ? error ? null : <Nota tono="neutro">Cargando historial de rectificaciones…</Nota> : <>
      <p>Calificación publicada actual: <strong>{coma(data.grade.finalGrade)}</strong></p>
      <p className="fmr-ayuda">Sólo cambia la calificación final. Las respuestas, los puntos, los criterios y las devoluciones se conservan.</p>
      {data.archived ? <EstadoVista estado="archivada">Aula archivada · rectificaciones de solo consulta.</EstadoVista> : null}
      <label className="fmr-cor-campo">Nueva calificación · de 0 a 10<input aria-label="Nueva calificación publicada" inputMode="decimal" disabled={!writable}
        value={coma(grade)} onChange={e => { setGrade(e.target.value.replace(',', '.')); change(); }} /></label>
      <label className="fmr-cor-campo">Motivo de la rectificación<textarea aria-label="Motivo de la rectificación" rows={3} maxLength={5000} disabled={!writable}
        value={reason} onChange={e => { setReason(e.target.value); change(); }} /></label>
      <p className="fmr-ayuda">El motivo y el historial los ves sólo vos. El estudiante recibe la calificación corregida y una notificación.</p>
      <div className="fmr-res-acciones">
        {data.canCorrect ? <Boton tamano="ch" disabled={!writable || !valid} onClick={() => setConfirming(true)}>Rectificar calificación</Boton> : null}
        <Boton variante="plano" tamano="ch" disabled={busy} onClick={() => void run(async () => { await load(); setConfirming(false); })}>Recargar rectificaciones</Boton></div>
      {confirming ? <Dialogo titulo="Confirmar rectificación" onClose={() => { if (!busy) setConfirming(false); }} pie={<>
        <Boton disabled={busy} onClick={() => setConfirming(false)}>Cancelar rectificación</Boton>
        <Boton variante="primario" disabled={!writable || !valid} onClick={() => void run(async () => {
          const corrected = await operations.correct( { revision: data.revision, newGrade: grade, reason, confirm: true });
          const fresh = await load();
          if (fresh.revision !== corrected.revision || fresh.grade.finalGrade !== corrected.grade.finalGrade) throw new Error('El estado cambió. Revisá la calificación actual.');
          const avisoOk = { tipo: 'ok' as const, titulo: 'Calificación rectificada', texto: 'El estudiante recibió una notificación.' };
          await onChanged(); setGrade(''); setReason(''); setConfirming(false); if (avisar) avisar(avisoOk); else setSaved(true);
        })}>Confirmar rectificación</Boton></>}>
        <section className="fmr-cor-confirmar" aria-label="Confirmar rectificación de calificación">
          <dl className="fmr-datos"><div><dt>Calificación anterior</dt><dd>{coma(data.grade.finalGrade)}</dd></div><div><dt>Nueva calificación</dt><dd>{coma(grade)}</dd></div></dl>
          <p className="fmr-multilinea"><strong>Motivo:</strong> {reason.trim()}</p>
          {error ? <Nota tono="error">{error}</Nota> : null}
        </section>
      </Dialogo> : null}
      {saved ? <Nota tono="ok">Calificación rectificada. El estudiante recibió una notificación.</Nota> : null}
      {data.corrections.length ? <><h3>Historial de rectificaciones · sólo docente</h3><ol className="fmr-cor-historial">{data.corrections.map(row => <li key={row.id}>
        <strong>{coma(row.previousGrade)} → {coma(row.newGrade)}</strong>
        <p className="fmr-multilinea">{row.reason}</p>
        <small>{row.actor.firstName} {row.actor.lastName} · {new Date(row.correctedAt).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })}</small>
      </li>)}</ol></> : <p className="fmr-ayuda">No hay rectificaciones registradas.</p>}
    </>}
  </section>;
}
