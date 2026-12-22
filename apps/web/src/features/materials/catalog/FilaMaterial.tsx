import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import type { Material } from '../../../../../../src/core/contracts/materials.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { HojaTipo } from '../../../../../shared-ui/rediseno/index.ts';
import { materialSize } from '../model/material-presentation.ts';
import { temasRelacionados, textoLugar, tipoMaterial, usoMaterial } from './biblioteca.ts';

/** Un material de la biblioteca: toda la fila lo abre. El que no se puede abrir dice por qué y no invita a tocarlo. */
export function FilaMaterial({ material, room, actual, nuevo, onAbrir }: {
  material: Material; room: Pick<Detail, 'units'>; actual: boolean; nuevo: boolean; onAbrir: () => void;
}) {
  const relacionados = temasRelacionados(material, room).length, vinculadas = material.activityIds?.length ?? 0;
  const motivo = material.deleted ? material.deletionPending
    ? 'Material eliminado. El borrado del archivo está pendiente; su espacio sigue reservado hasta confirmarlo.'
    : 'Material y archivo eliminados. El espacio fue liberado.'
    : material.ready ? null : 'Archivo no disponible: la revisión de seguridad no permite descargarlo.';
  const detalle = [textoLugar(material, room), material.contentKind === 'TEXT' ? 'Apunte' : materialSize(material.sizeBytes),
    material.resourceUse && material.resourceUse !== 'STUDY' ? usoMaterial[material.resourceUse] : null,
    relacionados ? `También en ${relacionados} ${relacionados === 1 ? 'tema' : 'temas'}` : null,
    vinculadas ? `${vinculadas} ${vinculadas === 1 ? 'actividad vinculada' : 'actividades vinculadas'}` : null].filter(Boolean).join(' · ');
  const cuerpo = <>
    <HojaTipo extension={tipoMaterial(material)} />
    <span className="fmr-ren-txt" id={`material-${material.id}`}><strong>{material.title}</strong><small>{detalle}</small>
      {material.description ? <small className="fmr-bib-desc">{material.description}</small> : null}
      {motivo ? <small className="fmr-bib-estado">{motivo}</small> : null}</span>
  </>;
  return <li>
    <article aria-label={material.title} data-material-id={material.id} data-actual={actual || undefined} data-nuevo={nuevo || undefined} tabIndex={actual ? -1 : undefined}>
      {motivo ? <div className="fmr-ren">{cuerpo}</div>
        : <button type="button" className="fmr-ren" aria-label={`Abrir material: ${material.title}`} aria-describedby={`material-${material.id}`}
          onClick={onAbrir}>{cuerpo}<FoxmindIcon name="chevron-right" /></button>}
    </article>
  </li>;
}
