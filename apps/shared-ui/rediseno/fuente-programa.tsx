import type { PlanSourceProps } from '../academic-plan';
import { FoxmindIcon } from '../FoxmindIcon';
import { Boton } from './formulario';
import { ZonaSubida, type ArchivoRechazado } from './Subida';

const MOTIVOS: Record<ArchivoRechazado<File>['motivo'], string> = {
  tipo: 'Elegí un PDF, Word o PowerPoint.',
  tamano: 'El archivo supera los 20 MB.',
  cantidad: 'Elegí un solo archivo por vez.',
};

/** Carga del programa en los asistentes del rediseño: el de aulas y el de carpetas de estudio. */
export function FuentePrograma({ file, disabled, uploading, inputRef, onFile, onError, onRefresh }: PlanSourceProps) {
  return <section aria-label="Archivo del plan de estudio" aria-busy={uploading} className="fmr-asist-programa">
    {file && <div className="fmr-asist-archivo" data-listo={file.ready || undefined}>
      <FoxmindIcon name={file.ready ? 'check' : 'file'} />
      <div><h4>{file.ready ? 'Tu programa está listo' : 'Estamos revisando tu programa'}</h4>
        <p>{file.name}</p>
        {!file.ready && <p>El archivo debe aprobar la revisión antes de continuar.</p>}</div>
      {!file.ready && <Boton tamano="ch" disabled={disabled} onClick={onRefresh}>Consultar estado</Boton>}
    </div>}
    <ZonaSubida id="programa-archivo" etiqueta="Archivo del plan de estudio" inputRef={inputRef} alta={!file} disabled={disabled}
      titulo={file ? 'Arrastrá otro para cambiarlo' : 'Arrastrá tu programa acá'} ayuda="PDF, Word o PowerPoint, hasta 20 MB"
      accept=".pdf,.doc,.docx,.ppt,.pptx" maxBytes={20_000_000}
      onArchivos={([elegido]) => void onFile(elegido)} onRechazo={([{ motivo }]) => onError(MOTIVOS[motivo])} />
  </section>;
}
