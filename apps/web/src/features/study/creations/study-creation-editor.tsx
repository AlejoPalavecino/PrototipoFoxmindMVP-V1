import { useId, useState } from 'react';
import { Boton, ConEscuchar, Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { Notice } from '../ui/estudio-nota.tsx';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { DocumentEditor } from '../../../../../shared-ui/document-editor';
import { DocumentReader } from '../../../../../shared-ui/document-reader';
import { DocumentDownloads } from '../../../../../shared-ui/document-downloads';
import type { DocumentIllustration } from '../../../../../shared-ui/document-pdf';
import type { StudyCreation, StudySource } from '../model/study-contracts.ts';
import type { FoxMindDocumentMeta } from '../../../../../../src/core/domain/documents/foxmind-document.ts';
import { StudyDiagramReader } from './study-diagram-reader';

type Props = {
  creation: StudyCreation;
  onClose: () => void;
  onSave: (title: string, body: string) => Promise<boolean>;
  disabled: boolean;
  illustrations?: readonly DocumentIllustration[];
  availableIllustrations?: readonly DocumentIllustration[];
  diagramSources?: { folderId: string; items: StudySource[] };
  onRepeatDiagram?(): void;
  inlineDiagram?: boolean;
  documentMeta?: Partial<FoxMindDocumentMeta>;
};
export function StudyCreationEditor(props: Props) {
  const { creation, onClose } = props;
  if (creation.kind === 'OUTLINE' && creation.diagram) {
    return <StudyDiagramReader key={creation.id} diagram={creation.diagram} title={creation.title}
      sourceUnavailable={creation.sourceUnavailable} sources={props.diagramSources} onClose={onClose} onRepeat={props.onRepeatDiagram}
      inline={props.inlineDiagram} />;
  }
  return <StudyDocumentEditor {...props}/>;
}

export function StudyDocumentEditor({ creation, onClose, onSave, disabled, illustrations, availableIllustrations, documentMeta }: Props) {
  const savedBody = creation.markdown ?? creation.body ?? '';
  const [editing, setEditing] = useState(false),
    [title, setTitle] = useState(creation.title),
    [body, setBody] = useState(savedBody),
    [discard, setDiscard] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const editorId = useId();
  const explanation = creation.kind === 'EXPLANATION';
  const outline = creation.kind === 'OUTLINE';
  const label = explanation ? 'Explicación' : outline ? 'Esquema' : 'Apunte';
  const dirty = title !== creation.title || body !== savedBody;
  function cancel() {
    if (saving) return;
    if (dirty) setDiscard(true);
    else setEditing(false);
  }
  const tituloMal = !title.trim(), textoMal = !body.trim() || [...body].length > 80000;
  async function save() {
    if (!dirty || saving || disabled) return;
    if (tituloMal || textoMal) {
      setError('Escribí un título y contenido válido de hasta 80000 caracteres.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      if (await onSave(title, body)) setEditing(false);
      else setError('No pudimos guardar los cambios. Volvé a intentarlo.');
    } catch {
      setError('No pudimos guardar los cambios. Volvé a intentarlo.');
    } finally {
      setSaving(false);
    }
  }
  const editar = () => { setTitle(creation.title); setBody(savedBody); setError(''); setEditing(true); };
  return (
    <Dialogo
      titulo={editing ? 'Editar creación' : creation.title}
      sub={editing ? 'Los cambios quedan en tu creación privada.' : `${label}. Es una creación privada.`}
      ancho
      cerrarAfuera={!editing}
      onClose={() => (editing ? cancel() : onClose())}
      pie={editing ? <>
        <Boton disabled={saving} onClick={cancel}>Cancelar</Boton>
        <Boton type="submit" form={`${editorId}-form`} variante="primario" ocupado={saving} disabled={disabled || !dirty}>Guardar cambios</Boton>
      </> : <>
        <Boton onClick={onClose}>Cerrar</Boton>
        <Boton disabled={disabled} onClick={editar}><FoxmindIcon name="edit" />Editar</Boton>
        <DocumentDownloads title={creation.title} markdown={savedBody} kind={label} illustrations={illustrations} {...(documentMeta ? { meta: documentMeta } : {})}
          availableIllustrations={availableIllustrations} botonClase={claseBoton()} />
      </>}
    >
      {creation.sourceUnavailable && (
        <Notice>Una fuente ya no está disponible. Esta creación se conserva como historial.</Notice>
      )}
      {editing ? (
        <form
          id={`${editorId}-form`}
          className="fmr-estudio-form"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label className="fmr-estudio-campo">
            Título
            <input
              className="fmr-entrada"
              autoFocus
              required
              maxLength={120}
              value={title}
              disabled={saving}
              aria-invalid={(error && tituloMal) || undefined}
              aria-describedby={error && tituloMal ? `${editorId}-error` : undefined}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <div className="fmr-estudio-campo">
            <strong>Contenido</strong>
            <DocumentEditor id={editorId} value={body} onChange={setBody} disabled={saving || disabled}
              invalid={Boolean(error) && textoMal} {...(error && textoMal ? { descriptionId: `${editorId}-error` } : {})}/>
          </div>
          {error && <div id={`${editorId}-error`}><Notice error>{error}</Notice></div>}
        </form>
      ) : (
        <ConEscuchar><DocumentReader title={creation.title} markdown={savedBody} explanation={explanation} illustrations={illustrations}
          {...(documentMeta ? { meta: documentMeta } : {})}/></ConEscuchar>
      )}
      {discard && (
        <Dialogo titulo="¿Descartás tus cambios?" onClose={() => setDiscard(false)} pie={<>
          <Boton onClick={() => setDiscard(false)}>Seguir editando</Boton>
          <Boton variante="peligro" onClick={() => { setTitle(creation.title); setBody(savedBody); setDiscard(false); setEditing(false); }}>Descartar</Boton>
        </>}>
          <p>Podés volver al editor y seguir con tu idea. La versión guardada se conserva.</p>
        </Dialogo>
      )}
    </Dialogo>
  );
}
