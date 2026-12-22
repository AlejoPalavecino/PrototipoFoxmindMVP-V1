import type { ReactNode } from 'react';
import { FoxmindIcon } from '../FoxmindIcon';
import { claseBoton } from './formulario';

export const extensionDe = (nombre: string) => /\.([a-z0-9]{1,5})$/iu.exec(nombre)?.[1]?.toLowerCase();
const esImagen = (extension?: string | null) => ['png', 'jpg', 'jpeg'].includes(extension?.toLowerCase() ?? '');
export const seVeEnPantalla = (extension?: string | null) => extension?.toLowerCase() === 'pdf' || esImagen(extension);

/** El tipo de archivo dibujado como una hoja con su extensión (aula.css: .tipo-mini de la maqueta). */
export function HojaTipo({ extension, nombre = '' }: { extension?: string | null; nombre?: string }) {
  const tipo = extension?.toLowerCase() || extensionDe(nombre);
  return <span className="fmr-hoja-tipo" data-ext={tipo} aria-hidden="true">{tipo?.toUpperCase() ?? 'DOC'}</span>;
}

/** El archivo a la vista: las hojas de un PDF o la imagen. */
export function VistaArchivo({ titulo, extension, href, clase }: { titulo: string; extension?: string | null; href: string; clase?: string }) {
  return extension?.toLowerCase() === 'pdf'
    ? <iframe className={['fmr-pdf-hojas', clase].filter(Boolean).join(' ')} title={`Vista previa: ${titulo}`} src={href} />
    : <img className={['fmr-archivo-imagen', clase].filter(Boolean).join(' ')} src={href} alt={`Vista previa: ${titulo}`} />;
}

/** Un archivo en su renglón: tipo, nombre, estado y, si se puede leer, «Ver» y descargar. Sin enlace dice por qué. */
export function FilaArchivo({ nombre, extension, detalle, href, vista, children }: {
  nombre: string; extension?: string | null; detalle?: ReactNode; href?: string; vista?: string; children?: ReactNode;
}) {
  return <li className="fmr-archivo">
    <HojaTipo extension={extension} nombre={nombre} />
    <span className="fmr-archivo-txt"><strong>{nombre}</strong>{detalle ? <small>{detalle}</small> : null}</span>
    <span className="fmr-archivo-acciones">
      {vista ? <a className={claseBoton({ tamano: 'ch' })} href={vista} target="_blank" rel="noreferrer" aria-label={`Ver ${nombre}`}><FoxmindIcon name="eye" />Ver</a> : null}
      {href ? <a className="fmr-icono fmr-archivo-bajar" href={href} target="_blank" rel="noreferrer" aria-label={`Descargar ${nombre}`}><FoxmindIcon name="download" /></a> : null}
      {children}
    </span>
  </li>;
}
