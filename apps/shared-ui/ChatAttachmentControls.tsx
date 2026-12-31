import { useId, useRef, useState } from 'react';
import type { ChatAttachment } from '../../src/core/contracts/chat-attachments';
import { FoxmindIcon } from './FoxmindIcon';
import { FoxyTrabajando } from './rediseno/foxy-trabajando';
import { Boton, Dialogo, Interruptor, Nota, ZonaSubida } from './rediseno/index.ts';

const reglas = { accept: '.pdf,.doc,.docx,.ppt,.pptx', maxBytes: 20_000_000 };
const rechazo = 'Elegí un PDF, Word o PowerPoint de hasta 20 MB.';

export function ChatAttachmentButton({ disabled, folderName, onUpload, iconOnly = false, label = 'Adjuntar' }: {
  disabled?: boolean; folderName?: string; iconOnly?: boolean; label?: string;
  onUpload: (id: string, file: File, copy: boolean) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  return <>
    {iconOnly
      ? <button type="button" className="fmr-chat-adjuntar" aria-label="Agregar un material a la biblioteca" title="Agregar material" disabled={disabled} onClick={() => setOpen(true)}>
        <FoxmindIcon name="attach" />
      </button>
      : <Boton tamano="ch" disabled={disabled} onClick={() => setOpen(true)}><FoxmindIcon name={label === 'Agregar material' ? 'plus' : 'attach'} />{label}</Boton>}
    {open && <AttachmentDialog folderName={folderName} onUpload={onUpload} onClose={() => setOpen(false)} />}
  </>;
}

function AttachmentDialog({ folderName, onUpload, onClose }: {
  folderName?: string; onUpload: (id: string, file: File, copy: boolean) => Promise<void>; onClose: () => void;
}) {
  const [file, setFile] = useState<File>();
  const [copy, setCopy] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const id = useRef<string | undefined>(undefined), campo = useId();
  async function upload() {
    if (!file || busy) return;
    if (file.size < 1) { setError(rechazo); return; }
    id.current ??= crypto.randomUUID();
    setBusy(true);
    setError('');
    try { await onUpload(id.current, file, copy); onClose(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'No pudimos adjuntar el archivo.'); }
    finally { setBusy(false); }
  }
  return <Dialogo titulo="Sumá una fuente a tu biblioteca" sub={`Se incluye en las próximas consultas ${folderName ? 'de esta carpeta.' : 'de este chat.'}`}
    cerrarAfuera={false} onClose={() => { if (!busy) onClose(); }}
    pie={<><Boton disabled={busy} onClick={onClose}>Cancelar</Boton><Boton variante="primario" ocupado={busy} disabled={!file} onClick={() => void upload()}>Agregar material</Boton></>}>
    <div className="fmr-adj-cuerpo">
      <ZonaSubida {...reglas} id={campo} titulo={file?.name ?? 'Arrastrá tu material acá'} ayuda="PDF, Word o PowerPoint, hasta 20 MB" etiqueta="Elegir archivo" disabled={busy} alta
        onArchivos={archivos => { id.current = undefined; setFile(archivos[0]); setError(''); }} onRechazo={() => setError(rechazo)} />
      {folderName && <Interruptor titulo="Guardar también en esta carpeta" desc={`El archivo quedará disponible en ${folderName}.`} checked={copy} disabled={busy}
        onChange={event => { id.current = undefined; setCopy(event.target.checked); }} />}
      {error && <Nota tono="error" rol="alert">{error}</Nota>}
      {busy && <FoxyTrabajando compacta titulo="Cargando y comprobando el archivo" />}
      <p className="fmr-ayuda fmr-adj-privado"><FoxmindIcon name="lock" />Es privado. No se sube a la biblioteca del aula.</p>
    </div>
  </Dialogo>;
}

export function ChatAttachmentList({ items, disabled, error, onRemove }: {
  items: ChatAttachment[]; disabled?: boolean; error?: string; onRemove: (id: string) => void;
}) {
  return <>{error && <Nota tono="error" rol="alert">{error}</Nota>}{items.length > 0 && <ul className="fmr-adj-lista" aria-label="Adjuntos de este chat">
    {items.map(item => <li key={item.id}>
      <FoxmindIcon name="attach" /><span><strong>{item.name}</strong>
        <small>{item.savedToFolder ? 'Privado, también en la carpeta' : 'Privado del chat'}</small></span>
      {!disabled && <button type="button" className="fmr-icono" aria-label={`Quitar ${item.name} del chat`} onClick={() => onRemove(item.id)}><FoxmindIcon name="close" /></button>}
    </li>)}
  </ul>}</>;
}
