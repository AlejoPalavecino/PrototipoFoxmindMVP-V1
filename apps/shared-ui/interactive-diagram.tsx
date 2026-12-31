import { Dialogo } from './rediseno/capas';
import { Boton, claseBoton } from './rediseno/formulario';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { FoxmindIcon } from './FoxmindIcon';
import { DiagramChallenge, TypedDiagram } from './typed-diagram';
import { DiagramList } from './typed-diagram-list';

type Selection = { kind: 'node' | 'edge'; index: number };

export function VisualFocusPage({ children, onClose, disabled }: {
  children: ReactNode;
  onClose(): void;
  disabled?: boolean;
}) {
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => back.current?.focus({ preventScroll: true }), []);
  return <section className="fmr-esq-pagina" aria-label="Esquema interactivo"
    onKeyDown={event => {
      if (event.key !== 'Escape' || event.defaultPrevented || disabled
        || event.target instanceof Element && event.target.closest('dialog')) return;
      event.preventDefault();
      if (!event.repeat) onClose();
    }}>
    <div>
      <nav aria-label="Navegación del esquema">
        <button ref={back} type="button" className={claseBoton({ variante: 'plano' })} onClick={onClose} disabled={disabled}><FoxmindIcon name="arrow-left" />Volver al chat</button>
      </nav>
      {children}
    </div>
  </section>;
}

export function VisualCreationCover({ title, label, description, image, action }: {
  title: string;
  label: string;
  description?: string;
  image?: boolean;
  action?: ReactNode;
}) {
  return <header className="fmr-esq-tapa">
    <span><FoxmindIcon name={image ? 'spark' : 'layers'} /></span>
    <div>
      <p>{label}</p>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </div>
    {action}
  </header>;
}

/** v1 y v2 conservan su lector; v3 se dibuja según su tipo (F4). */
export function InteractiveDiagram({ diagram, teacher = false }: {
  diagram: FoxyDiagram;
  teacher?: boolean;
}) {
  return diagram.schemaVersion === 'foxy-diagram-v3' ? <TypedDiagram diagram={diagram} teacher={teacher} />
    : <ClassicDiagram diagram={diagram} teacher={teacher} />;
}

/** Lector de v1 y v2: las mismas partes del dibujo nuevo, en una secuencia o en una lista de relaciones. */
export function ClassicDiagram({ diagram, teacher = false }: {
  diagram: FoxyDiagram;
  teacher?: boolean;
}) {
  const detailId = useId();
  const [selection, setSelection] = useState<Selection>({ kind: 'node', index: 0 });
  const [revealed, setRevealed] = useState(false);
  const [projected, setProjected] = useState(false);
  const nodes = new Map(diagram.nodes.map(node => [node.id, node]));
  const selectedNode = selection.kind === 'node' ? diagram.nodes[selection.index] : undefined;
  const selectedEdge = selection.kind === 'edge' ? diagram.edges[selection.index] : undefined;
  const selectedTitle = selectedNode?.label ?? selectedEdge?.label;
  const selectedExplanation = selectedNode?.explanation ?? selectedEdge?.explanation ?? diagram.description;
  const orderedEdges = diagram.nodes.slice(1).map((node, index) =>
    diagram.edges.findIndex(edge => edge.from === diagram.nodes[index].id && edge.to === node.id));
  const linear = orderedEdges.length === diagram.edges.length && orderedEdges.every(index => index !== -1);

  function select(kind: Selection['kind'], index: number) {
    setSelection({ kind, index });
    setRevealed(false);
  }

  function concept(index: number, target: string) {
    const node = diagram.nodes[index], on = selection.kind === 'node' && selection.index === index;
    return <button key={node.id} type="button" className={`fmr-esq-n ${on ? 'fmr-esq-on' : ''}`} aria-pressed={on} aria-controls={target}
      onClick={() => select('node', index)}><span className="fmr-esq-t"><strong>{node.label}</strong></span></button>;
  }
  function relationship(index: number, target: string) {
    const edge = diagram.edges[index], on = selection.kind === 'edge' && selection.index === index;
    return <button key={index} type="button" className={`fmr-esq-rel ${on ? 'fmr-esq-on' : ''}`} aria-pressed={on} aria-controls={target}
      aria-label={`${nodes.get(edge.from)?.label}: ${edge.label || 'relación'} → ${nodes.get(edge.to)?.label}`}
      onClick={() => select('edge', index)}>{edge.label || 'Relación'}<i><FoxmindIcon name="arrow-right" /></i></button>;
  }

  function atlas(projection = false) {
    const target = projection ? `${detailId}-projection` : detailId;
    return <section className="fmr-esq-tablero" aria-label="Esquema de conceptos">
      <div className="fmr-esq-arriba">
        <h4>{linear ? 'Recorrido de conceptos' : 'Mapa de conceptos'}</h4>
        {teacher && !projection && <Boton tamano="ch" onClick={() => setProjected(true)}><FoxmindIcon name="presentation" />Proyectar</Boton>}
      </div>
      <div className="fmr-esq-lienzo"><div className="fmr-esq-dibujo">
        {linear ? <div className="fmr-esq-secuencia" role="group" aria-label="Conceptos y relaciones">
          {diagram.nodes.flatMap((_, index) => index < orderedEdges.length
            ? [concept(index, target), relationship(orderedEdges[index], target)] : [concept(index, target)])}
        </div> : <>
          <div className="fmr-esq-secuencia" role="group" aria-label="Conceptos">{diagram.nodes.map((_, index) => concept(index, target))}</div>
          {diagram.edges.length > 0 && <ul className="fmr-esq-lista" aria-label="Relaciones">
            {diagram.edges.map((edge, index) => <li key={index}>
              <span>{nodes.get(edge.from)?.label}</span>
              {relationship(index, target)}
              <span>{nodes.get(edge.to)?.label}</span>
            </li>)}
          </ul>}
        </>}
      </div></div>
      <div className="fmr-esq-detalle" id={target} aria-live="polite" aria-atomic="true">
        <b className="fmr-esq-sello">{selectedEdge ? <FoxmindIcon name="link" /> : selection.index + 1}</b>
        <div>
          <small>{selectedEdge ? 'Relación' : `Concepto ${selection.index + 1} de ${diagram.nodes.length}`}</small>
          <strong>{selectedEdge ? <>{nodes.get(selectedEdge.from)?.label} <em>{selectedTitle || '→'}</em> {nodes.get(selectedEdge.to)?.label}</> : selectedTitle}</strong>
          <p>{selectedExplanation}</p>
        </div>
      </div>
    </section>;
  }
  return <div className="fmr-esq">
    {atlas()}
    <DiagramList diagram={diagram} />
    {diagram.challenge && <DiagramChallenge challenge={diagram.challenge} teacher={teacher} revealed={revealed} onToggle={() => setRevealed(value => !value)} />}
    {projected && <Dialogo muy clase="fmr-esq-presenta" titulo={diagram.title} onClose={() => setProjected(false)}
      pie={<Boton variante="primario" onClick={() => setProjected(false)}>Terminar la proyección</Boton>}>
      <div className="fmr-esq">{atlas(true)}</div>
    </Dialogo>}
  </div>;
}
