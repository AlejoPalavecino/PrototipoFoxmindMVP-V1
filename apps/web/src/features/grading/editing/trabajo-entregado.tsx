import type { GradingData } from '../../../../../../src/core/contracts/grading.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { claseBoton, EstadoVacio, extensionDe, FilaArchivo, HojaTipo, Segmentado, seVeEnPantalla, VistaArchivo } from '../../../../../shared-ui/rediseno/index.ts';

/**
 * Lo que entregó el estudiante, a la vista: el archivo elegido con su vista previa (PDF o imagen) y su respuesta escrita.
 * Lo que no se puede ver en pantalla se descarga. Se llama como función: el archivo elegido vive en el editor.
 */
export function trabajoEntregado({ data, fileUrl, elegido, onElegir }: {
  data: GradingData; fileUrl: (id: string, preview?: boolean) => string; elegido: string | null; onElegir: (id: string) => void;
}) {
  const { attachments, practicalResponse, firstName } = data.attempt;
  const visibles = attachments.filter(file => file.ready);
  const archivo = visibles.find(file => file.id === elegido) ?? visibles.find(file => seVeEnPantalla(extensionDe(file.name))) ?? visibles[0];
  const noDisponibles = attachments.filter(file => !file.ready);
  if (!attachments.length && !practicalResponse) return data.activity.type === 'ASSIGNMENT'
    ? <EstadoVacio foxy="libros" titulo="Sin texto ni archivos adjuntos">La entrega llegó vacía.</EstadoVacio> : null;
  return <div className="fmr-cor-entregado">
    {visibles.length > 1 && archivo ? <Segmentado etiqueta="Archivos de la entrega" clase="fmr-acts-filtros" valor={archivo.id} onElegir={onElegir}
      opciones={visibles.map(file => ({ valor: file.id, contenido: file.name }))} /> : null}
    {archivo ? <>
      <div className="fmr-cor-doc-cab"><HojaTipo nombre={archivo.name} /><strong>{archivo.name}</strong>
        <a className={claseBoton({ tamano: 'ch' })} href={fileUrl(archivo.id)} target="_blank" rel="noreferrer"
          aria-label={`Descargar ${archivo.name}`}><FoxmindIcon name="download" />Descargar</a></div>
      <div className="fmr-cor-doc">{seVeEnPantalla(extensionDe(archivo.name))
        ? <VistaArchivo key={archivo.id} titulo={archivo.name} extension={extensionDe(archivo.name)} href={fileUrl(archivo.id, true)} />
        : <p className="fmr-cor-sin-vista">Este tipo de archivo no se puede ver acá. Descargalo para leerlo.</p>}</div>
    </> : null}
    {noDisponibles.length ? <ul className="fmr-archivos">{noDisponibles.map(file => <FilaArchivo key={file.id} nombre={file.name} detalle="No disponible" />)}</ul> : null}
    {practicalResponse ? attachments.length
      ? <p className="fmr-h-multiline"><strong>Comentario de {firstName}:</strong> {practicalResponse}</p>
      : <div className="fmr-cor-doc fmr-cor-respuesta"><small>Respuesta escrita</small><p className="fmr-h-multiline">{practicalResponse}</p></div> : null}
  </div>;
}
