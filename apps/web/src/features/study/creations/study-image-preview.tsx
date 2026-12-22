import { Boton, Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { ImagenEstudio, rutaImagen } from '../conversations/presentation/study-resultado.tsx';
import type { StudyCreation } from '../model/study-contracts.ts';

export function StudyImagePreview({ folderId, creation, onClose, onRepeat }: {
  folderId: string;
  creation: StudyCreation;
  onClose: () => void;
  onRepeat?(): void;
}) {
  return (
    <Dialogo titulo={creation.title} sub="Ilustración" ancho onClose={onClose} pie={<>
      <Boton onClick={onClose}>Volver al chat</Boton>
      {onRepeat && <Boton onClick={onRepeat}><FoxmindIcon name="refresh" />Volver a preparar</Boton>}
      <a className={claseBoton()} href={`${rutaImagen(folderId, creation.id)}?mode=download`} download><FoxmindIcon name="download" />Descargar imagen</a>
    </>}>
      <ImagenEstudio folderId={folderId} creation={creation} />
    </Dialogo>
  );
}
