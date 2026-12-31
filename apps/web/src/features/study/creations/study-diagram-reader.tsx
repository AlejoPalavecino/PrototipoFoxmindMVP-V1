import { useState } from 'react';
import type { FoxyDiagram } from '../../../../../../src/core/domain/foxy/visual.ts';
import { Boton, ConEscuchar, Dialogo } from '../../../../../shared-ui/rediseno/index.ts';
import { Notice } from '../ui/estudio-nota.tsx';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon';
import { InteractiveDiagram, VisualFocusPage } from '../../../../../shared-ui/interactive-diagram';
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
  const acciones = <>
    {materials.length > 0 && <Boton onClick={() => setShowSources(true)}><FoxmindIcon name="book" />{materials.length === 1 ? 'Ver material' : 'Ver fuentes'}</Boton>}
    {onRepeat && <Boton onClick={onRepeat}><FoxmindIcon name="refresh" />Volver a preparar</Boton>}
  </>;
  const body = <>
    {sourceUnavailable && <Notice>Una fuente ya no está disponible. Esta creación se conserva como historial.</Notice>}
    <ConEscuchar que="el esquema"><InteractiveDiagram diagram={diagram} /></ConEscuchar>
    {showSources && sources && <StudyReferencedMaterialsDialog {...sources} onClose={() => setShowSources(false)} />}
  </>;
  if (!inline) return <Dialogo titulo={title} sub="Esquema interactivo" ancho onClose={onClose} pie={<><Boton onClick={onClose}>Volver al chat</Boton>{acciones}</>}>{body}</Dialogo>;
  return <VisualFocusPage onClose={onClose}>
    <header className="fmr-estudio-lado-cab"><h2>{title}</h2><p>{diagram.description}</p></header>
    {body}
    <footer className="fmr-esq-pie-pagina">{acciones}</footer>
  </VisualFocusPage>;
}
