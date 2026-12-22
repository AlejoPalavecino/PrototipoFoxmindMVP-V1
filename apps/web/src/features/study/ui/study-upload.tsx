import { Boton, FoxyTrabajando, ZonaSubida } from '../../../../../shared-ui/rediseno/index.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { useEffect, useId, useState } from 'react';
import type { StudyFolder } from '../model/study-contracts.ts';
import { Notice } from './estudio-nota.tsx';
import { studyUploadPolicy, validateStudyUpload } from '../model/study-file-policy';
import { studyUploadRequest as call, type StudyUploadStatus as Status } from '../api/study-upload-client';
import { studyCsrf } from '../model/study-csrf.ts';
const peso = (bytes: number) => bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1000))} kB`;

export function StudyUpload({
  purpose,
  ensureFolder,
  onReady,
  onSelect,
  onBusyChange,
}: {
  purpose: 'plan' | 'material';
  ensureFolder: () => Promise<StudyFolder>;
  onReady: (id: string, title: string) => void;
  onSelect?: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const policy = studyUploadPolicy(purpose);
  const [file, FileState] = useState<File>();
  const [status, Status] = useState<Status>();
  const [folderId, FolderId] = useState('');
  const [busy, Busy] = useState(false);
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  const [error, SetError] = useState('');
  const zona = useId();
  /** Un archivo que no se puede subir se avisa al elegirlo y no queda para cargar. */
  function elegir(elegido: File) {
    const invalid = validateStudyUpload(purpose, elegido);
    FileState(invalid ? undefined : elegido);
    SetError(invalid ?? '');
    Status(undefined);
    onSelect?.();
  }
  async function upload() {
    if (!file) return;
    const invalid = validateStudyUpload(purpose, file);
    if (invalid) {
      SetError(invalid);
      return;
    }
    Busy(true);
    SetError('');
    try {
      const folder = await ensureFolder();
      FolderId(folder.id);
      const begin = await call(
        `/${folder.id}/uploads`,
        'POST',
        JSON.stringify({ name: file.name, bytes: file.size, purpose }),
        undefined,
        studyCsrf,
      );
      const sent = await call(`/${folder.id}/uploads/${begin.id}`, 'PUT', file, undefined, studyCsrf);
      Status(sent);
      if (sent.ready) onReady(sent.id, sent.name);
    } catch (e) {
      SetError(e instanceof Error ? e.message : 'No pudimos cargar el archivo.');
    } finally {
      Busy(false);
    }
  }
  return (
    <section className="fmr-estudio-m-upload">
      <ZonaSubida
        id={zona}
        titulo={file ? 'Arrastrá otro archivo acá' : purpose === 'plan' ? 'Arrastrá el documento del plan acá' : 'Arrastrá tu material acá'}
        ayuda={policy.label}
        accept={policy.accept}
        maxBytes={policy.maxBytes}
        disabled={busy}
        onArchivos={([elegido]) => elegir(elegido)}
        onRechazo={rechazados => {
          const rechazado = rechazados.find(({ motivo }) => motivo !== 'cantidad');
          if (rechazado) elegir(rechazado.archivo);
        }}
      />
      {file && (
        <div className="fmr-res-elegido">
          <span className="fmr-res-glifo"><FoxmindIcon name="file" /></span>
          <p role="status">
            <strong>{file.name}</strong>
            {!status
              ? `${peso(file.size)} · ${busy ? 'cargando' : 'todavía no cargado'}`
              : status.ready
                ? 'Archivo listo'
                : status.rejectionCode
                  ? 'Archivo rechazado. Elegí otro documento.'
                  : 'Archivo en validación; todavía no se usa para estudiar.'}
          </p>
        </div>
      )}
      {purpose === 'material' && (
        <p>
          Podés guardar estos formatos. Foxy sólo usa los documentos que puede leer; si no hay un lector disponible para
          un archivo, te lo avisa.
        </p>
      )}
      {busy && (
        <FoxyTrabajando
          compacta
          titulo="Cargando y validando tu archivo"
          detalle="El documento estará disponible cuando termine la revisión."
        />
      )}
      {status && !status.ready && !status.rejectionCode && (
        <Boton
          disabled={busy}
          onClick={() => {
            Busy(true);
            void call(`/${folderId}/uploads/${status.id}`)
              .then(v => {
                Status(v);
                if (v.ready) onReady(v.id, v.name);
              })
              .catch(e => SetError(e.message))
              .finally(() => Busy(false));
          }}
        >
          Consultar validación
        </Boton>
      )}
      {error && <Notice error>{error}</Notice>}
      {!status && (
        <Boton variante="primario" ancho disabled={!file} ocupado={busy} onClick={() => void upload()}>
          {busy ? 'Cargando y validando…' : 'Cargar archivo'}
        </Boton>
      )}
    </section>
  );
}
