import type { PlanSourceProps } from '../academic-plan';
import { FoxmindIcon } from '../FoxmindIcon';

/** Carga del programa en los asistentes del rediseño: el de aulas y el de carpetas de estudio. */
export function FuentePrograma(props: PlanSourceProps) {
  const { file, disabled } = props;
  return (
    <section
      aria-label="Archivo del plan de estudio"
      aria-busy={props.uploading}
      className={`program-file fmr-asist-programa${file?.ready ? ' ready fmr-asist-listo' : ''}`}
      onDragOver={event => {
        if (event.dataTransfer.types.includes('Files')) event.preventDefault();
      }}
      onDrop={event => {
        event.preventDefault();
        if (disabled) return;
        if (event.dataTransfer.files.length !== 1) {
          props.onError('Elegí un solo archivo por vez.');
          return;
        }
        void props.onFile(event.dataTransfer.files[0]);
      }}
    >
      <FoxmindIcon name={file?.ready ? 'check' : 'file'} />
      <div>
        <h4>{file?.ready ? 'Tu programa está listo' : 'Empezá por tu programa'}</h4>
        <p>{file?.name ?? 'PDF, Word o PowerPoint · Hasta 20 MB'}</p>
        {file && !file.ready ? <p>El archivo debe aprobar la revisión antes de continuar.</p> : null}
      </div>
      <label className="program-picker fmr-asist-elegir">
        {file ? 'Cambiar archivo' : 'Elegir archivo'}
        <input
          ref={props.inputRef}
          type="file"
          aria-label="Archivo del plan de estudio"
          accept=".pdf,.doc,.docx,.ppt,.pptx"
          disabled={disabled}
          onChange={event => {
            const target = event.target;
            void props.onFile(target.files?.[0]).finally(() => {
              target.value = '';
            });
          }}
        />
      </label>
      {file && !file.ready ? (
        <button type="button" disabled={disabled} onClick={props.onRefresh}>
          Consultar estado
        </button>
      ) : null}
    </section>
  );
}
