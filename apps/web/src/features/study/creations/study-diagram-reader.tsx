import { useState } from 'react';
import type { FoxyDiagram } from '../../../../../../src/core/domain/foxy/visual.ts';
import { Dialogo, claseBoton } from '../../../../../shared-ui/rediseno/index.ts';
import { Notice } from '../ui/estudio-nota.tsx';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { InteractiveDiagram, VisualCreationCover, VisualFocusPage } from '../../../../../shared-ui/interactive-diagram';
import type { StudySource } from '../model/study-contracts.ts';
import { StudyReferencedMaterialsDialog } from '../ui/study-referenced-materials-dialog';

export function StudyDiagramReader({ diagram, title, sourceUnavailable, sources, onClose, onRepeat, inline = false }: {
  diagram: FoxyDiagram;
  title: string;
  sourceUnavailable?: boolean;
  sources?: { folderId: string; items: StudySource[] };
  inline?: boolean;
  onClose(): void;
  onRepeat?(): void;
}) {
  const [showSources, setShowSources] = useState(false);
  const materials = sources?.items ?? [];
  const body = <>
    <VisualCreationCover title={title} label="Mi Estudio · Esquema interactivo" description={diagram.description}
      action={materials.length ? <button className={claseBoton({ tamano: 'ch' })} type="button" onClick={() => setShowSources(true)}>
        <FoxmindIcon name="book" />{materials.length === 1 ? 'Ver material' : 'Ver fuentes'}
      </button> : undefined} />
    {sourceUnavailable && <Notice>Una fuente ya no está disponible. Esta creación se conserva como historial.</Notice>}
    <InteractiveDiagram diagram={diagram} />
    <footer className={inline ? 'fmr-esq-pie-pagina' : 'fmr-estudio-dialog-footer'}>
      {!inline && <button type="button" className={claseBoton()} onClick={onClose}>Volver al chat</button>}
      {onRepeat && <button type="button" className={claseBoton()} onClick={onRepeat}><FoxmindIcon name="refresh" />Volver a preparar</button>}
    </footer>
    {showSources && sources && <StudyReferencedMaterialsDialog {...sources} onClose={() => setShowSources(false)} />}
  </>;
  return inline ? <VisualFocusPage onClose={onClose}>{body}</VisualFocusPage> :
    <Dialogo titulo="Tu creación" ancho onClose={onClose}><div className="fmr-estudio-reading-dialog">{body}</div></Dialogo>;
}
