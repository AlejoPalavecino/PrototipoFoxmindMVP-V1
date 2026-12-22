import { useState } from 'react';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import type { StudySource } from '../model/study-contracts.ts';
import { StudyDocxPreview } from './study-docx-preview';

export function StudyReferencedMaterialsDialog({ folderId, items, onClose }: {
  folderId: string;
  items: StudySource[];
  onClose(): void;
}) {
  const [preview, setPreview] = useState<{ source: StudySource; href: string }>();
  return <Dialogo titulo="Fuentes consultadas" onClose={onClose}>
    <ul className="fmr-estudio-biblio-lista">{items.map(source => {
      const id = encodeURIComponent(source.fileId);
      const href = source.origin === 'OWN'
        ? `/api/v1/study-folders/${encodeURIComponent(folderId)}/uploads/${id}/file`
        : `/api/v1/files/${id}/content`;
      const contenido = <><span className="fmr-renglon-ic" aria-hidden="true"><FoxmindIcon name="file-text" /></span>
        <span className="fmr-renglon-t"><strong>{source.title}</strong><small>{source.origin === 'OWN' ? 'Tu material' : 'Del aula'}</small></span></>;
      return <li key={source.id}>{source.extension === 'docx'
        ? <button type="button" className="fmr-renglon" onClick={() => setPreview({ source, href })}>{contenido}</button>
        : <a className="fmr-renglon" href={href + '?mode=preview'} target="_blank" rel="noopener noreferrer">{contenido}</a>}
      </li>;
    })}</ul>
    {preview && <StudyDocxPreview folderId={folderId} sourceId={preview.source.id} title={preview.source.title}
      downloadHref={preview.href + '?mode=download'} onClose={() => setPreview(undefined)} />}
  </Dialogo>;
}
