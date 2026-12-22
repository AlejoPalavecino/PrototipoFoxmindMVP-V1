import { Boton, Dialogo, Nota } from '../../../../../../shared-ui/rediseno/index.ts';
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
      pie={<>
        <Boton disabled={busy} onClick={onClose}>Cancelar</Boton>
        <Boton type="submit" form="estudio-renombrar" variante="primario" ocupado={busy}>Guardar</Boton>
      </>}
    >
      <form
        id="estudio-renombrar"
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
        {error && <Nota tono="error">{error}</Nota>}
      </form>
    </Dialogo>
  );
}
