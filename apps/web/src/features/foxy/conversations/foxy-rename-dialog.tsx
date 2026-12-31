import { useState } from 'react';
import { Dialogo, Nota, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

export function FoxyRenameDialog({ initialTitle, busy = false, error, onSave, onClose }: {
  initialTitle: string;
  busy?: boolean;
  error?: string | null;
  onSave: (title: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [submitting, setSubmitting] = useState(false);
  const valid = Boolean(title.trim()) && [...title.trim()].length <= 120
    && !/[\u0000-\u001f\u007f-\u009f]/u.test(title);
  const locked = busy || submitting;
  const close = () => { if (!locked) onClose(); };
  async function save() {
    if (!valid || locked) return;
    setSubmitting(true);
    try { if (await onSave(title.trim())) onClose(); }
    finally { setSubmitting(false); }
  }
  return <Dialogo titulo="Un nombre para volver a encontrarla" sub="La conversación conserva sus mensajes." onClose={close}
    pie={<>
      <button type="button" className={claseBoton()} disabled={locked} onClick={close}>Cancelar</button>
      <button type="submit" form="foxy-rename-form" className={claseBoton({ variante: 'primario' })} disabled={locked || !valid}>{locked ? 'Guardando…' : 'Guardar nombre'}</button>
    </>}>
    <form id="foxy-rename-form" className="fmr-foxy-form" onSubmit={event => { event.preventDefault(); return save(); }}>
      <label>Nombre de la conversación<input className="fmr-entrada" autoFocus value={title} maxLength={120} aria-invalid={!valid || undefined}
        aria-describedby={valid ? undefined : 'foxy-rename-falta'} onChange={event => setTitle(event.target.value)} /></label>
      {valid ? null : <p id="foxy-rename-falta" className="fmr-falla" role="alert">Escribí un nombre de hasta 120 caracteres.</p>}
      {error && <Nota tono="error">{error}</Nota>}
    </form>
  </Dialogo>;
}
