import { readStudyDocxPreview } from '../folders/study-folder-persistence.ts';
import { useEffect, useState } from 'react';
import { AsyncFeedback } from '../../../../../shared-ui/AsyncFeedback';
import { Dialog } from '../../../../../shared-ui/feedback';
import { Notice } from './estudio-nota.tsx';

import s from './study.module.css';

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

  return <Dialog title={title} label="Vista previa DOCX" labeledClose onClose={onClose}>
    <div className={s.dialogBody}>
      <div className={s.fileLinks}>
        <span>Vista previa de texto</span>
        <a href={downloadHref}>Descargar original</a>
      </div>
      {preview === undefined ? <AsyncFeedback compact title="Abriendo el documento…"/>
        : preview === null ? <Notice error>No pudimos mostrar la vista previa.</Notice>
        : preview.text.trim() ? <article aria-label="Texto del documento" className={s.docxPreview}>{preview.text}</article>
        : <Notice>Este documento no contiene texto para mostrar.</Notice>}
    </div>
  </Dialog>;
}
