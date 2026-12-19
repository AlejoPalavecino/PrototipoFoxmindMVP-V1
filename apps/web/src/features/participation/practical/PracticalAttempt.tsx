'use client';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { AttemptEditor, AttemptSessionData } from '../../../../../../src/core/contracts/participation.ts';
import type { AttemptAttachmentOperations, PracticalAttemptOperations } from '../model/participation-operations.ts';
import { claseBoton, Dialogo, filtrarArchivos, Nota } from '../../../../../shared-ui/rediseno/index.ts';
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
  const [responseOpen, setResponseOpen] = useState(false);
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
      <div className="parity-receipt-screen fmr-res-recibo">
        <AttemptReceipt
          delivery={delivery}
          title={data.activity.title}
          zone={data.activity.zone}
          number={attempt.number}
          content={
            files.length ? `${files.length} archivos` : response.trim() ? 'Respuesta escrita' : 'Entrega sin archivos'
          }
        />
        <div className="fmr-h-receipt-actions fmr-res-acciones">
          <AttemptAnswers operations={attachments} data={data} />
          {onClose ? (
            <button type="button" className={claseBoton({ variante: 'primario' })} onClick={onClose}>
              Volver a actividades
            </button>
          ) : null}
        </div>
      </div>
    );
  return (
    <section className="fmr-h-practical fmr-res-tp" aria-label="Archivos y entrega del trabajo práctico">
      {error ? (
        <Nota tono="error">
          {error} {submitted ? 'Tu entrega ya está confirmada. Podés consultarla en el historial.' : null}
        </Nota>
      ) : null}
      {submitted ? (
        <>
          <p role="status" className="fmr-solo-lector">
            Entrega confirmada.{delivery.submittedLate ? ' Entrega fuera de plazo.' : ''}
          </p>
          <AttemptReceipt
            delivery={delivery}
            title={data.activity.title}
            zone={data.activity.zone}
            number={attempt.number}
            content={
              files.length
                ? `${files.length} ${files.length === 1 ? 'archivo' : 'archivos'}`
                : response.trim()
                  ? 'Respuesta escrita'
                  : 'Entrega sin archivos'
            }
          />
        </>
      ) : (
        <header className="fmr-res-tp-cab">
          <span>
            <FoxmindIcon name="attach" />
          </span>
          <div>
            <h3>Prepará tu entrega</h3>
            <p>
              {data.activity.attachmentRequired
                ? 'Adjuntá al menos un archivo aprobado.'
                : 'Podés escribir tu respuesta y sumar archivos.'}
            </p>
          </div>
        </header>
      )}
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
                Hasta 5 archivos. PDF, Word y PowerPoint de hasta 20 MB. XLSX, JPG, PNG y ZIP de hasta 50 MB.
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
              <span className="fmr-res-glifo"><FoxmindIcon name="file" /></span>
              <p>
                <strong>{file.name}</strong>{' '}
                {phase === 'selected'
                  ? 'Archivo seleccionado · todavía no cargado'
                  : phase === 'uploading'
                    ? 'Cargando archivo y esperando validación de seguridad…'
                    : 'Error · carga no confirmada'}
                {phase === 'uploading' ? <span className="fmr-res-subiendo" role="progressbar" aria-label={`Subiendo ${file.name}`} /> : null}
              </p>
              <button
                type="button"
                className={claseBoton({ variante: 'plano', tamano: 'ch' })}
                disabled={busy}
                onClick={() => {
                  setFile(null);
                  setError('');
                }}
              >
                Descartar selección local
              </button>
              <button
                type="button"
                className={claseBoton({ variante: 'primario', tamano: 'ch' })}
                disabled={busy || files.length >= 5}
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
              </button>
            </div>
          ) : null}
        </>
      ) : null}
      {files.length ? (
        <ul className="fmr-h-attachment-list fmr-res-archivos">
          {files.map(item => (
            <li key={item.id}>
              <span className="fmr-res-glifo">
                <FoxmindIcon name="file" />
              </span>
              <div>
                <strong>{item.name}</strong>
                <small>
                  {item.ready && item.selected
                    ? submitted
                      ? 'Adjunto entregado · aprobado'
                      : 'Listo para entregar'
                    : item.rejectionCode
                      ? 'Error de carga o revisión · no aprobado'
                      : 'Carga incompleta o revisión pendiente · no aprobado'}
                </small>
                {item.ready ? (
                  <>
                    <a href={attachments.fileUrl(item.id)} target="_blank" rel="noreferrer">
                      Descargar {item.name}
                    </a>
                    {['pdf', 'jpg', 'jpeg', 'png'].includes(item.extension) ? (
                      <>
                        {' '}
                        ·{' '}
                        <a href={attachments.fileUrl(item.id, true)} target="_blank" rel="noreferrer">
                          Vista previa de {item.name}
                        </a>
                      </>
                    ) : null}
                  </>
                ) : null}
              </div>
              {editable ? (
                <button
                  type="button"
                  className={claseBoton({ variante: 'plano', tamano: 'ch' })}
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await attachments.remove(revision!, item.id);
                    })
                  }
                >
                  Quitar {item.name}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : !submitted ? (
        <p className="fmr-res-nota">No hay archivos confirmados.</p>
      ) : null}
      {submitted ? (
        response.trim() ? (
          <button type="button" className={claseBoton({})} aria-haspopup="dialog" onClick={() => setResponseOpen(true)}>
            Ver respuesta escrita
          </button>
        ) : null
      ) : (
        <label className="fmr-res-campo">
          {data.activity.attachmentRequired ? 'Comentario (opcional)' : 'Tu respuesta'}
          <textarea
            rows={4}
            placeholder="Escribí acá…"
            aria-label={data.activity.attachmentRequired ? 'Comentario (opcional)' : 'Tu respuesta'}
            disabled={!editable || busy}
            value={response}
            aria-invalid={invalidResponse || undefined}
            onChange={event => {
              setResponse(event.target.value);
              setConfirm(false);
            }}
          />
        </label>
      )}
      {invalidResponse ? <Nota tono="error">La respuesta puede tener hasta 5.000 caracteres.</Nota> : null}
      {editable ? (
        <footer className="parity-work-footer fmr-res-pie">
          <p className="fmr-res-estado" role="status">
            <FoxmindIcon name={file || response !== savedResponse ? 'clock' : 'check'} />
            {file
              ? 'Archivo seleccionado sin subir'
              : response !== savedResponse
                ? 'Cambios pendientes de guardar'
                : 'Borrador guardado'}
          </p>
          <div className="fmr-res-acciones">
            <button
              type="button"
              className={claseBoton({})}
              disabled={busy || invalidResponse || response === savedResponse}
              onClick={() =>
                void run(async () => {
                  await saveResponse();
                })
              }
            >
              Guardar borrador
            </button>
            <button
              type="button"
              className={claseBoton({ variante: 'primario' })}
              disabled={busy || !canSubmit}
              onClick={() =>
                void run(async () => {
                  await saveResponse();
                  setConfirm(true);
                })
              }
            >
              Revisar entrega
            </button>
          </div>
        </footer>
      ) : null}
      {responseOpen && submitted ? (
        <Dialogo titulo="Respuesta escrita" onClose={() => setResponseOpen(false)}>
          <p className="fmr-h-multiline">{response}</p>
        </Dialogo>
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
              <button type="button" className={claseBoton({ variante: 'plano' })} aria-label="Cancelar entrega" disabled={busy} onClick={() => setConfirm(false)}>
                Volver a editar
              </button>
              <button
                type="button"
                className={claseBoton({ variante: 'primario' })}
                disabled={busy || !canSubmit}
                onClick={() =>
                  void run(async () => {
                    const revision = await saveResponse();
                    const result = await operations.submitPractical(revision!);
                    setReceipt(result);
                    setConfirm(false);
                  })
                }
                aria-label="Confirmar envío del trabajo"
              >
                Confirmar entrega
              </button>
            </>
          }
        >
          <section className="fmr-h-submit-confirm fmr-res-confirmar" aria-label="Confirmar entrega del trabajo práctico">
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
                <p className="fmr-h-multiline">{response}</p>
              </section>
            ) : null}
            {error ? <Nota tono="error">{error}</Nota> : null}
          </section>
        </Dialogo>
      ) : null}
    </section>
  );
}
