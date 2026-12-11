import { Dialogo, claseBoton } from '../../../../../../shared-ui/rediseno/index.ts';
import { Notice } from '../../ui/estudio-nota.tsx';
export function StudyRenameDialog({
  busy,
  title,
  error,
  onTitle,
  onSubmit,
  onClose,
}: {
  busy: boolean;
  title: string;
  error: string;
  onTitle: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <Dialogo
      titulo="Renombrar conversación"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form
        className="fmr-estudio-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <label className="fmr-estudio-campo">
          Nombre de la conversación
          <input
            className="fmr-entrada"
            autoFocus
            required
            maxLength={120}
            value={title}
            onChange={(event) => onTitle(event.target.value)}
          />
        </label>
        {error && <Notice error>{error}</Notice>}
        <footer className="fmr-estudio-pie">
          <button type="button" className={claseBoton()} disabled={busy} onClick={onClose}>
            Cancelar
          </button>
          <button className={claseBoton({ variante: 'primario' })} disabled={busy}>
            Guardar
          </button>
        </footer>
      </form>
    </Dialogo>
  );
}
