import { useEffect, useRef, useState } from 'react';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { Notice } from './estudio-nota.tsx';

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

  return <Dialogo titulo={title} onClose={cancel}>
    <div className="fmr-estudio-m-dialogBody" aria-busy={pending}>
      <p>{description}</p>
      {error && <Notice error>{error}</Notice>}
      <footer className="fmr-estudio-pie">
        <button ref={cancelButton} type="button" className={claseBoton()} disabled={pending} onClick={cancel}>Cancelar</button>
        <button type="button" className={`${claseBoton({ variante: 'primario' })}${destructive ? ' fmr-estudio-peligro' : ''}`}
          disabled={busy || pending} onClick={() => void confirm()}>
          {pending ? 'Procesando…' : confirmLabel}
        </button>
      </footer>
    </div>
  </Dialogo>;
}
