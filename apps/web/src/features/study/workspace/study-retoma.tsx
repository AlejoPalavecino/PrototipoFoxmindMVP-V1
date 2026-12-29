import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import type { CreacionHistorial } from '../../../../../shared-ui/rediseno/index.ts';
import { fichaEstudio } from '../tools/study-tool-catalog.ts';

/** Qué es y cómo quedó: «Práctica, para repasar». */
const detalle = (item: CreacionHistorial) => [item.tipo, (item.etiqueta?.texto ?? item.estado)?.toLocaleLowerCase('es')].filter(Boolean).join(', ');

/** «Retomá» en la bienvenida: lo último que hiciste en la carpeta, para seguir desde ahí. */
export function StudyRetoma({ items, deshabilitado, onAbrir }: { items: readonly CreacionHistorial[]; deshabilitado?: boolean; onAbrir: (id: string) => void }) {
  return <section className="fmr-foxy-retoma" aria-labelledby="estudio-retoma">
    <h3 id="estudio-retoma">Retomá</h3>
    <div>{items.map(item => <button key={item.id} type="button" className="fmr-renglon" disabled={deshabilitado} onClick={() => onAbrir(item.id)}>
      <span className="fmr-foxy-sello" data-tono={fichaEstudio(item.tipoId)?.tono ?? 'naranja'} aria-hidden="true"><FoxmindIcon name={item.icono ?? 'file-text'} /></span>
      <span className="fmr-renglon-t"><strong>{item.titulo}</strong><small>{detalle(item)}</small></span>
    </button>)}</div>
  </section>;
}
