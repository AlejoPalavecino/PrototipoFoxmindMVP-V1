import { readStudyDocxPreview } from '../folders/study-folder-persistence.ts';
import { useEffect, useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Dialogo, FoxyTrabajando, Nota, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';


type Props = { folderId: string; sourceId: string; title: string; downloadHref: string; onClose: () => void };

export function StudyDocxPreview({ folderId, sourceId, title, downloadHref, onClose }: Props) {
  const [preview, setPreview] = useState<{ text: string } | null>();
  useEffect(() => {
    let active = true;
    void readStudyDocxPreview(folderId, sourceId).then(result => {
      if (active) setPreview(typeof result.text === 'string' ? result : null);
    }).catch(() => { if (active) setPreview(null); });
    return () => { active = false; };
  }, [folderId, sourceId]);

  return <Dialogo titulo={title} sub="Vista previa de texto" ancho onClose={onClose}
    pie={<a className={claseBoton()} href={downloadHref}><FoxmindIcon name="download" />Descargar original</a>}>
    {preview === undefined ? <FoxyTrabajando compacta titulo="Abriendo el documento…" />
      : preview === null ? <Nota tono="error">No pudimos mostrar la vista previa.</Nota>
      : preview.text.trim() ? <article aria-label="Texto del documento" className="fmr-estudio-docx">{preview.text}</article>
      : <Nota tono="aviso">Este documento no contiene texto para mostrar.</Nota>}
  </Dialogo>;
}
