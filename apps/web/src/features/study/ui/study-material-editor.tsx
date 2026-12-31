import { useEffect, useRef, useState } from 'react';
import { Boton, Campo, Dialogo, ListaTemas, Nota } from '../../../../../shared-ui/rediseno/index.ts';
import { opcionesCarpeta } from '../tools/temas-carpeta.ts';
import type { StudyFolder, StudyUnit } from '../model/study-contracts';
import { StudyConfirmation } from './study-confirmation';

const tituloValido = (title: string) => { const largo = [...title.trim()].length; return largo > 0 && largo <= 120; };

export function StudyMaterialEditor({ material, units, busy, onClose, onSave, onDirtyChange }: {
  material: NonNullable<StudyFolder['materials']>[number];
  units: StudyUnit[];
  busy: boolean;
  onClose: () => void;
  onSave: (title: string, topicIds: string[]) => Promise<unknown>;
  onDirtyChange?: (value: boolean) => void;
}) {
  const [title, setTitle] = useState(material.title);
  const [topicIds, setTopicIds] = useState(material.topicIds);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [discard, setDiscard] = useState(false);
  const locked = useRef(false);
  const dirty = title !== material.title || JSON.stringify(topicIds) !== JSON.stringify(material.topicIds);
  const disabled = busy || saving, sinTitulo = Boolean(error) && !tituloValido(title);

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  function close() {
    onDirtyChange?.(false);
    onClose();
  }

  function requestClose() {
    if (locked.current) return;
    if (dirty) setDiscard(true);
    else close();
  }

  async function save() {
    const normalized = title.trim();
    if (locked.current || disabled || !dirty) return;
    if (!tituloValido(title)) {
      setError('Escribí un título de entre 1 y 120 caracteres.');
      return;
    }
    locked.current = true;
    setSaving(true);
    setError('');
    try {
      await onSave(normalized, topicIds);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No pudimos guardar los cambios.');
    } finally {
      locked.current = false;
      setSaving(false);
    }
  }

  return <Dialogo cerrarAfuera={false} titulo="Editar material" onClose={requestClose} pie={<>
    <Boton disabled={disabled} onClick={requestClose}>Cancelar</Boton>
    <Boton type="submit" form="estudio-material" variante="primario" ocupado={saving} disabled={disabled || !dirty}>Guardar material</Boton>
  </>}>
    <form id="estudio-material" className="fmr-estudio-form" onSubmit={event => {
      event.preventDefault();
      void save();
    }}>
      <Campo id="estudio-material-titulo" label="Título del material" disabled={disabled} value={title}
        aria-invalid={sinTitulo || undefined} aria-describedby={sinTitulo ? 'estudio-material-error' : undefined} onChange={event => setTitle(event.target.value)} />
      <fieldset disabled={disabled} className="fmr-estudio-opciones">
        <legend>Temas relacionados</legend>
        <div className="fmr-hz-lista"><ListaTemas nombre="Temas relacionados" temas={opcionesCarpeta(units)} elegidos={topicIds} deshabilitado={disabled} onCambio={setTopicIds} /></div>
      </fieldset>
      {error && <Nota tono="error" id="estudio-material-error">{error}</Nota>}
    </form>
    {discard && <StudyConfirmation title="¿Descartás los cambios del material?"
      description="El material conservará el título y los temas guardados."
      confirmLabel="Descartar cambios" busy={disabled} onClose={() => setDiscard(false)} onConfirm={async () => close()} />}
  </Dialogo>;
}
