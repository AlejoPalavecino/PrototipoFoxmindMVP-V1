import { useState } from 'react';
import { Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import { Notice } from '../ui/estudio-nota.tsx';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { VisualCreationCover } from '../../../../../shared-ui/interactive-diagram';
import type { StudyCreation } from '../model/study-contracts.ts';

export function StudyImagePreview({ folderId, creation, onClose, onRepeat }: {
  folderId: string;
  creation: StudyCreation;
  onClose: () => void;
  onRepeat?(): void;
}) {
  const [failed, setFailed] = useState(false);
  const src = `/api/v1/study-folders/${encodeURIComponent(folderId)}/images/${encodeURIComponent(creation.id)}`;

  return (
    <Dialogo titulo="Tu imagen" ancho onClose={onClose}>
      <div className="fmr-estudio-reading-dialog fmr-estudio-image-dialog">
      <article className="fmr-estudio-reader-content">
        <VisualCreationCover title={creation.title} label="Mi Estudio · Ilustración" image />
        {failed ? <Notice error>No pudimos cargar la imagen. Volvé a abrirla para intentar de nuevo.</Notice> : (
          <img className="fmr-estudio-image-preview" src={src} alt={creation.title} onError={() => setFailed(true)} />
        )}
      </article>
      <footer className="fmr-estudio-dialog-footer">
        <button type="button" onClick={onClose}>Volver al chat</button>
        {onRepeat && <button type="button" onClick={onRepeat}><FoxmindIcon name="refresh" />Volver a preparar</button>}
        <a href={`${src}?mode=download`} download><FoxmindIcon name="download" />Descargar imagen</a>
      </footer>
      </div>
    </Dialogo>
  );
}
