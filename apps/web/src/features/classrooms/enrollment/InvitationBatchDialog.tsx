import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import type { ClassroomClient } from '../../../../../../src/core/contracts/academic-client.ts';
import type { InvitationBatchReceipt, InvitationBatchRecipient } from '../../../../../../src/core/contracts/classrooms.ts';
import { Boton, claseBoton, Dialogo, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { CodigoAula } from '../members/CodigoAula.tsx';
import { readInvitationBatch, submitInvitationBatch } from './enrollment-api.ts';
import { continueInvitationBatch, parseInvitationEmails } from './invitation-batch.ts';

const labels: Record<InvitationBatchRecipient['status'], string> = {
  pending: 'Sin procesar', created: 'Invitación en cola', already_member: 'Ya integra el aula',
  already_invited: 'Ya tiene invitación', failed: 'No se pudo invitar',
};
const aviso = (texto: ReactNode, id?: string) => <Nota tono="error" {...(id ? { id } : {})}>{texto}</Nota>;
const FORMULARIO = 'invitar-por-correo';

/**
 * «Invitar a tu grupo»: el código para compartir y los correos en lote. Cada destinatario se procesa por separado y el
 * recibo se conserva para continuar sin duplicar invitaciones.
 */
export function InvitationBatchDialog({ api, classroomId, aula, codigo, onClose, onChanged }: {
  api: ClassroomClient; classroomId: string; aula?: string; codigo?: string | null; onClose: () => void; onChanged: () => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [receipt, setReceipt] = useState<InvitationBatchReceipt | null>(null);
  const [busy, setBusy] = useState(true), [error, setError] = useState('');
  const [recoverId, setRecoverId] = useState<string | null>(null);
  const alive = useRef(true), stopped = useRef(false), locked = useRef(false);
  const reservation = useRef<{ requestId: string; emails: string[] } | null>(null);
  const storageKey = `foxmind:invitation-batch:${classroomId}`;
  const parsed = parseInvitationEmails(text);
  function remember(id: string | null) {
    try { if (id) sessionStorage.setItem(storageKey, id); else sessionStorage.removeItem(storageKey); } catch { /* Private browser storage may be unavailable. */ }
  }
  async function recover(requestId: string) {
    try {
      const value = await readInvitationBatch(api, classroomId, requestId);
      if (alive.current) { setReceipt(value); setRecoverId(null); }
      return value;
    } catch (cause) {
      if ((cause as {status?:number}).status !== 404) throw cause;
      if (alive.current) { remember(null); reservation.current = null; setRecoverId(null); setReceipt(null); setError(''); }
      return null;
    }
  }
  const recoverSaved = useEffectEvent((requestId: string) => recover(requestId));
  useEffect(() => {
    alive.current = true; stopped.current = false;
    let requestId: string | null = null;
    try { requestId = sessionStorage.getItem(storageKey); } catch { /* No saved batch. */ }
    if (requestId) {
      setRecoverId(requestId);
      void recoverSaved(requestId).catch(cause => {
        if (!alive.current) return;
        setError('No pudimos consultar el lote anterior. Revisá su estado antes de enviar otro.');
      }).finally(() => { if (alive.current) setBusy(false); });
    } else setBusy(false);
    return () => { alive.current = false; stopped.current = true; };
  }, [classroomId, storageKey]);

  async function run(initial?: InvitationBatchReceipt) {
    if (locked.current) return;
    locked.current = true; stopped.current = false; setBusy(true); setError('');
    try {
      let batch = initial;
      if (!batch && recoverId) { batch = (await recover(recoverId)) ?? undefined; if (!batch) return; }
      if (!batch) {
        const payload = reservation.current ?? { requestId: crypto.randomUUID(), emails: parsed.emails };
        reservation.current = payload; remember(payload.requestId);
        batch = await submitInvitationBatch(api, classroomId, payload);
        if (alive.current) setReceipt(batch);
      }
      const result = await continueInvitationBatch(api, classroomId, batch, () => stopped.current || !alive.current,
        value => { if (alive.current) setReceipt(value); });
      if (alive.current && result.paused && !stopped.current) setError('Se interrumpió el envío. Conservamos el estado: podés continuar sin duplicar invitaciones.');
      await onChanged();
    } catch (cause) {
      if ((cause as { status?: number }).status === 400 && !receipt) { reservation.current = null; remember(null); }
      if (alive.current) setError((cause as Error).message || 'No pudimos procesar las invitaciones. Volvé a intentar.');
    } finally { locked.current = false; if (alive.current) setBusy(false); }
  }
  function newBatch(emails: string[] = []) {
    remember(null); reservation.current = null; setReceipt(null); setRecoverId(null); setError(''); setText(emails.join('\n'));
  }
  const pending = receipt?.recipients.filter(item => item.status === 'pending').length ?? 0;
  const failed = receipt?.recipients.filter(item => item.status === 'failed') ?? [];
  const correosMal = parsed.invalid.length > 0 || parsed.emails.length > 50;
  const processed = receipt ? receipt.recipients.length - pending : 0;
  const cerrar = () => { stopped.current = true; onClose(); };
  const boton = busy ? 'Preparando invitaciones…' : reservation.current ? 'Reintentar preparación' : 'Enviar invitaciones';
  const redactando = !receipt && !recoverId;
  const pie = redactando ? <>
    <Boton variante="plano" onClick={cerrar}>Cerrar</Boton>
    <Boton variante="primario" type="submit" form={FORMULARIO} disabled={busy || !parsed.emails.length || !!parsed.invalid.length || parsed.emails.length > 50}>{boton}</Boton>
  </> : receipt ? busy ? <Boton variante="plano" onClick={() => { stopped.current = true; }}>Pausar después de esta invitación</Boton> : <>
    <Boton variante="plano" onClick={cerrar}>Cerrar</Boton>
    {pending ? <Boton variante="primario" onClick={() => void run(receipt)}>Continuar pendientes ({pending})</Boton>
      : failed.length ? <Boton variante="primario" onClick={() => newBatch(failed.map(item => item.email))}>Reintentar sólo fallidas ({failed.length})</Boton>
        : <Boton variante="primario" onClick={() => newBatch()}>Invitar a más personas</Boton>}
  </> : <Boton variante="plano" onClick={cerrar}>Cerrar</Boton>;
  return <Dialogo titulo="Invitar a tu grupo" sub={aula ? `A «${aula}»` : undefined} onClose={cerrar} pie={pie}>
    <div className="fmr-invitar">
      {redactando && codigo ? <CodigoAula codigo={codigo} accion="Copiar código" /> : null}
      {error ? aviso(error) : null}
      {redactando ? <form id={FORMULARIO} className="fmr-invitar" onSubmit={event => { event.preventDefault(); void run(); }}>
        <div className="fmr-campo">
          <label htmlFor="invitar-correos">{codigo ? 'O invitá por correo' : 'Invitá por correo'}</label>
          <textarea id="invitar-correos" className="fmr-entrada fmr-invitar-area" autoFocus value={text} disabled={busy || !!reservation.current}
            placeholder="Pegá los correos separados por coma o uno por renglón" aria-invalid={correosMal || undefined}
            aria-describedby={correosMal ? 'invitar-correos-ayuda invitar-correos-error' : 'invitar-correos-ayuda'} onChange={event => setText(event.target.value)} />
          <p className="fmr-ayuda" id="invitar-correos-ayuda">Les llega un enlace para sumarse con su propio correo. Hasta 50 por vez.</p>
        </div>
        {parsed.emails.length ? <p className="fmr-invitar-cuenta" role="status"><strong>{parsed.emails.length} {parsed.emails.length === 1 ? 'persona' : 'personas'}</strong>
          {parsed.duplicates ? ` · ${parsed.duplicates} ${parsed.duplicates === 1 ? 'repetido se omitirá' : 'repetidos se omitirán'}` : ''}</p> : null}
        {parsed.invalid.length ? aviso(`Revisá estos correos: ${parsed.invalid.join(', ')}`, 'invitar-correos-error') : null}
        {parsed.emails.length > 50 ? aviso('El máximo es 50 personas por vez. Dividí la lista para continuar.', parsed.invalid.length ? undefined : 'invitar-correos-error') : null}
      </form> : receipt ? <>
        <div className="fmr-invitar-avance" role="status"><strong>{busy ? 'Estamos enviando las invitaciones' : pending ? 'Envío en pausa' : 'Invitaciones listas'}</strong>
          <span>{processed} de {receipt.recipients.length} procesadas</span>
          <i aria-hidden="true"><i style={{ width: `${receipt.recipients.length ? 100 * processed / receipt.recipients.length : 0}%` }} /></i></div>
        <p>Les llega por correo. Se suman al aula cuando cada estudiante acepta.</p>
        {receipt.recipients.some(item => item.status === 'already_invited')
          ? <p>Las invitaciones que ya existían se conservan. En Ajustes podés ver su vigencia y reenviar las que hayan vencido.</p> : null}
        <ul className="fmr-invitar-lista" aria-label="Resultado por destinatario">{receipt.recipients.map(item => <li key={item.email} data-status={item.status}>
          <span>{item.email}</span><strong>{labels[item.status]}</strong></li>)}</ul>
      </> : <div role="status"><p>{busy ? 'Recuperando el estado de tus invitaciones…' : 'Hay un envío pendiente de recuperar.'}</p>
        <button type="button" className={claseBoton({ variante: 'primario' })} disabled={busy} onClick={() => void run()}>Recuperar y continuar</button></div>}
    </div>
  </Dialogo>;
}
