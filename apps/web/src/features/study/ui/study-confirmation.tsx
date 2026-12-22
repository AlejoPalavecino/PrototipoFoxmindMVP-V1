import { useEffect, useRef, useState } from 'react';
import { Boton, Dialogo, Nota, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';

type Props = {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

export function StudyConfirmation({ title, description, confirmLabel, destructive, busy, onClose, onConfirm }: Props) {
  const cancelButton = useRef<HTMLButtonElement>(null);
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { cancelButton.current?.focus(); }, []);

  async function confirm() {
    if (busy || submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No pudimos completar la acción. Volvé a intentar.');
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  function cancel() {
    if (!submitting.current) onClose();
  }

  return <Dialogo titulo={title} onClose={cancel} pie={<>
    <button ref={cancelButton} type="button" className={claseBoton()} disabled={pending} onClick={cancel}>Cancelar</button>
    <Boton variante={destructive ? 'peligro' : 'primario'} ocupado={pending} disabled={busy} onClick={() => void confirm()}>{pending ? 'Procesando…' : confirmLabel}</Boton>
  </>}>
    <div className="fmr-estudio-form" aria-busy={pending}>
      <p>{description}</p>
      {error && <Nota tono="error">{error}</Nota>}
    </div>
  </Dialogo>;
}
