'use client';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { AttemptEditor, AttemptSessionData } from '../../../../../../src/core/contracts/participation.ts';
import type { AttemptAttachmentOperations, PracticalAttemptOperations } from '../model/participation-operations.ts';
import { Boton, Dialogo, FilaArchivo, filtrarArchivos, HojaTipo, Nota, seVeEnPantalla } from '../../../../../shared-ui/rediseno/index.ts';
import type { AttemptExitRef } from '../model/AttemptExitRef.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { AttemptAnswers } from '../review/AttemptAnswers.tsx';
import { AttemptReceipt } from '../receipts/AttemptReceipt.tsx';

const ACEPTA = '.pdf,.doc,.docx,.ppt,.pptx,.xlsx,.jpg,.jpeg,.png,.zip';

/** Marca la zona mientras se arrastra un archivo encima, sin estado de React: es sólo aspecto. */
function arrastre(event: DragEvent<HTMLElement>, encima: boolean) {
  event.preventDefault();
  if (encima) event.currentTarget.dataset.sobre = ''; else delete event.currentTarget.dataset.sobre;
}

export function PracticalAttempt({
  operations,
  attachments,
  data,
  editor,
  refresh,
  exitRef,
  onClose,
}: {
  operations: PracticalAttemptOperations;
  attachments: AttemptAttachmentOperations;
  data: AttemptSessionData;
  editor: AttemptEditor | null;
  refresh: () => Promise<void>;
  exitRef?: AttemptExitRef;
  onClose?: () => void;
}) {
  const [file, setFile] = useState<File | null>(null),
    [phase, setPhase] = useState<'selected' | 'uploading' | 'error'>('selected');
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [confirm, setConfirm] = useState(false);
  const [receipt, setReceipt] = useState<{
    submittedAt: string;
    submittedLate: boolean;
    appliedDeadlineAt: string | null;
  } | null>(null);
  const [response, setResponse] = useState(data.attempt?.practicalResponse ?? ''),
    [savedResponse, setSavedResponse] = useState(data.attempt?.practicalResponse ?? '');
  const attempt = data.attempt;
  const operation = useRef(false);
  const confirmedRevision = useRef<string | null>(null);
  const revision =
    attempt && confirmedRevision.current && BigInt(confirmedRevision.current) > BigInt(attempt.revision)
      ? confirmedRevision.current
      : attempt?.revision;
  const files = attempt?.attachments ?? [],
    submitted = attempt?.status === 'SUBMITTED' || receipt !== null;
  const delivery = receipt ?? attempt;
  const editable = !submitted && !!editor && data.canTransfer && editor.epoch === attempt?.epoch;
  const ready = files.every(item => item.selected && item.ready);
  const invalidResponse = [...response].length > 5000;
  const etiquetaRespuesta = data.activity.attachmentRequired ? 'Comentario para tu docente' : 'Tu respuesta';
  const canSubmit =
    editable && !invalidResponse && !file && ready && (!data.activity.attachmentRequired || files.length > 0);
  async function saveResponse() {
    if (response === savedResponse) return revision;
    const saved = await operations.saveResponse(revision!, response);
    confirmedRevision.current = saved.revision;
    setSavedResponse(saved.text);
    return saved.revision;
  }
  async function run(action: () => Promise<void>) {
    if (operation.current) return;
    operation.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      try {
        await refresh();
      } catch (e) {
        setError((e as Error).message);
      }
      operation.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!exitRef) return;
    exitRef.current = {
      dirty: !submitted && (Boolean(file) || response !== savedResponse),
      busy,
      save:
        editable && !invalidResponse && !file
          ? async () => {
              await saveResponse();
            }
          : undefined,
    };
    return () => {
      exitRef.current = null;
    };
  });
  if (!attempt || !delivery) return null;
  if (submitted)
    return (
      <div className="fmr-res-recibo">
        <AttemptReceipt
          delivery={delivery}
          title={data.activity.title}
          zone={data.activity.zone}
          number={attempt.number}
          content={files.length ? `${files.length} ${files.length === 1 ? 'archivo' : 'archivos'}` : response.trim() ? 'Respuesta escrita' : 'Entrega sin archivos'}
        />
        <div className="fmr-res-acciones">
          <AttemptAnswers operations={attachments} data={data} />
          {onClose ? <Boton variante="primario" onClick={onClose}>Volver a Actividades</Boton> : null}
        </div>
      </div>
    );
  return (
    <section className="fmr-res-tp" aria-label="Archivos y entrega del trabajo práctico">
      {error ? <Nota tono="error">{error}</Nota> : null}
      {editable ? (
        <>
          <label className="fmr-res-subir" onDragOver={event => arrastre(event, true)} onDragEnter={event => arrastre(event, true)}
            onDragLeave={event => arrastre(event, false)} onDrop={event => {
              arrastre(event, false);
              if (busy || files.length >= 5) return;
              const elegido = filtrarArchivos([...event.dataTransfer.files], { accept: ACEPTA, maxBytes: Number.MAX_SAFE_INTEGER }).aceptados[0];
              if (!elegido) { setError('Ese tipo de archivo no se puede entregar. Usá PDF, Word, PowerPoint, XLSX, JPG, PNG o ZIP.'); return; }
              setFile(elegido); setPhase('selected'); setError('');
            }}>
            <span className="fmr-res-glifo">
              <FoxmindIcon name="upload" />
            </span>
            <span>
              <strong>{files.length ? 'Sumá otro archivo' : 'Arrastrá tu trabajo acá'}</strong>
              <small>
                o <u>elegilo desde tu equipo</u> · hasta 5 archivos. PDF, Word y PowerPoint de hasta 20 MB. XLSX, JPG, PNG y ZIP de hasta 50 MB.
              </small>
            </span>
            <input
              aria-label="Seleccionar archivo del trabajo"
              type="file"
              disabled={busy || files.length >= 5}
              accept={ACEPTA}
              onChange={e => {
                setFile(e.target.files?.[0] ?? null);
                setPhase('selected');
                setError('');
                e.target.value = '';
              }}
            />
          </label>
          {file ? (
            <div className="fmr-res-elegido" aria-live="polite" data-fase={phase}>
              <HojaTipo nombre={file.name} />
              <p>
                <strong>{file.name}</strong>{' '}
                {phase === 'selected'
                  ? 'Archivo seleccionado · todavía no cargado'
                  : phase === 'uploading'
                    ? 'Cargando archivo y esperando validación de seguridad…'
                    : 'Error · carga no confirmada'}
                {phase === 'uploading' ? <span className="fmr-res-subiendo" role="progressbar" aria-label={`Subiendo ${file.name}`} /> : null}
              </p>
              <div className="fmr-res-acciones">
              <Boton variante="primario" tamano="ch" disabled={busy || files.length >= 5}
                onClick={() =>
                  void run(async () => {
                    setPhase('uploading');
                    try {
                      const confirmed = await attachments.upload(file);
                      if (!confirmed.ready) throw new Error('El archivo sigue pendiente de aprobación.');
                      setFile(null);
                      setPhase('selected');
                    } catch (e) {
                      setPhase('error');
                      throw e;
                    }
                  })
                }
              >
                Subir archivo privado
              </Boton>
              <Boton variante="plano" tamano="ch" disabled={busy} onClick={() => { setFile(null); setError(''); }}>Descartar selección local</Boton>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
      {files.length ? (
        <ul className="fmr-archivos">
          {files.map(item => (
            <FilaArchivo key={item.id} nombre={item.name} extension={item.extension}
              detalle={item.ready && item.selected ? 'Listo para entregar'
                : item.rejectionCode ? 'Error de carga o revisión · no aprobado' : 'Carga incompleta o revisión pendiente · no aprobado'}
              href={item.ready ? attachments.fileUrl(item.id) : undefined}
              vista={item.ready && seVeEnPantalla(item.extension) ? attachments.fileUrl(item.id, true) : undefined}>
              {editable ? (
                <button type="button" className="fmr-icono" aria-label={`Quitar ${item.name}`} disabled={busy}
                  onClick={() => void run(async () => { await attachments.remove(revision!, item.id); })}>
                  <FoxmindIcon name="trash" />
                </button>
              ) : null}
            </FilaArchivo>
          ))}
        </ul>
      ) : null}
      <label className="fmr-res-campo">
        <span>{etiquetaRespuesta}{data.activity.attachmentRequired ? <small>· opcional</small> : null}</span>
        <textarea
          rows={3}
          placeholder={data.activity.attachmentRequired ? 'Contale algo sobre tu trabajo si querés.' : 'Escribí acá…'}
          disabled={!editable || busy}
          value={response}
          aria-label={etiquetaRespuesta}
          aria-invalid={invalidResponse || undefined}
          aria-describedby={invalidResponse ? 'entrega-respuesta-error' : undefined}
          onChange={event => {
            setResponse(event.target.value);
            setConfirm(false);
          }}
        />
      </label>
      {invalidResponse ? <Nota tono="error" id="entrega-respuesta-error">La respuesta puede tener hasta 5.000 caracteres.</Nota> : null}
      {editable ? (
        <footer className="fmr-res-pie">
          <Boton variante="primario" tamano="gr" ancho disabled={busy || !canSubmit}
            onClick={() =>
              void run(async () => {
                await saveResponse();
                setConfirm(true);
              })
            }
          >
            Entregar trabajo
          </Boton>
          <div className="fmr-res-guardar">
            <p className="fmr-res-estado" role="status" data-pendiente={Boolean(file) || response !== savedResponse || undefined}>
              <FoxmindIcon name={file || response !== savedResponse ? 'clock' : 'check'} />
              {file
                ? 'Archivo seleccionado sin subir'
                : response !== savedResponse
                  ? 'Cambios pendientes de guardar'
                  : 'Borrador guardado'}
            </p>
            <Boton tamano="ch" disabled={busy || invalidResponse || response === savedResponse}
              onClick={() => void run(async () => { await saveResponse(); })}>Guardar borrador</Boton>
          </div>
          {!files.length && !file && data.activity.attachmentRequired ? <p className="fmr-ayuda">Subí al menos un archivo para entregar.</p> : null}
        </footer>
      ) : null}
      {confirm && editable ? (
        <Dialogo
          titulo="Revisá antes de entregar"
          sub={`Intento ${attempt.number} · ${data.activity.title ?? 'Actividad'}`}
          onClose={() => {
            if (!busy) setConfirm(false);
          }}
          pie={
            <>
              <Boton disabled={busy} onClick={() => setConfirm(false)}>Volver a editar</Boton>
              <Boton variante="primario" disabled={busy || !canSubmit}
                onClick={() =>
                  void run(async () => {
                    const revision = await saveResponse();
                    const result = await operations.submitPractical(revision!);
                    setReceipt(result);
                    setConfirm(false);
                  })
                }
              >
                Confirmar entrega
              </Boton>
            </>
          }
        >
          <section className="fmr-res-confirmar" aria-label="Confirmar entrega del trabajo práctico">
            <p>
              {files.length
                ? `Vas a entregar ${files.length === 1 ? '1 archivo aprobado' : `${files.length} archivos aprobados`}.`
                : 'Entrega sin archivos.'}{' '}
              Después de confirmar, el intento queda bloqueado. La hora de recepción del servidor determina si llegó a
              tiempo.
            </p>
            {files.length ? (
              <ul>
                {files.map(item => (
                  <li key={item.id}>{item.name}</li>
                ))}
              </ul>
            ) : null}
            {response.trim() ? (
              <section aria-label="Texto que vas a entregar">
                <h5>Texto que vas a entregar</h5>
                <p className="fmr-multilinea">{response}</p>
              </section>
            ) : null}
            {error ? <Nota tono="error">{error}</Nota> : null}
          </section>
        </Dialogo>
      ) : null}
    </section>
  );
}
