import type { ReactNode } from 'react';
import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import { FoxmindIcon } from './FoxmindIcon';
import { chainOf, childrenOf, type DiagramSelection } from './diagram-figure.ts';

/** Lo que dice la parte elegida (esq-det de la maqueta): explicación, ejemplo, con qué se une y la fuente. */
function Etiquetas({ titulo, valores, enCadena = false }: { titulo: string; valores: string[]; enCadena?: boolean }) {
  if (!valores.length) return null;
  return <p className="fmr-esq-chips"><b>{titulo}</b>{valores.map((valor, index) => [
    enCadena && index > 0 && <FoxmindIcon key={`f${index}`} name="arrow-right" />, <span key={index}>{valor}</span>])}</p>;
}

/** Las flechas que en este dibujo no se tocan: se leen acá, con su porqué. */
function Relaciones({ diagram, indices }: { diagram: FoxyDiagram; indices: number[] }) {
  const label = (id: string) => diagram.nodes.find(node => node.id === id)?.label ?? '';
  return <>{indices.map(index => {
    const edge = diagram.edges[index]!;
    return <p key={index} className="fmr-esq-porque"><FoxmindIcon name="link" /><span>
      <strong>{label(edge.from)}</strong> <em>{edge.label || '→'}</em> <strong>{label(edge.to)}</strong>{edge.explanation && `. ${edge.explanation}`}</span></p>;
  })}</>;
}

function extras(diagram: FoxyDiagram, index: number): ReactNode {
  const type = diagramTypeOf(diagram), node = diagram.nodes[index]!, label = (id: string) => diagram.nodes.find(item => item.id === id)?.label ?? '';
  const into = diagram.edges.flatMap((edge, at) => edge.to === node.id ? [at] : []), out = diagram.edges.flatMap((edge, at) => edge.from === node.id ? [at] : []);
  switch (type) {
    case 'CONCEPT_MAP':
      return <Etiquetas titulo="Se relaciona con" valores={[...new Set([...out.map(at => diagram.edges[at]!.to), ...into.map(at => diagram.edges[at]!.from)])].map(label)} />;
    case 'TREE':
      return <><Etiquetas titulo="Adentro" valores={childrenOf(diagram, node.id).map(at => diagram.nodes[at]!.label)} /><Relaciones diagram={diagram} indices={into} /></>;
    case 'PROCESS': case 'CYCLE':
      return <Relaciones diagram={diagram} indices={out} />;
    case 'COMPARISON':
      return <Etiquetas titulo="En cada criterio" valores={(diagram.criteria ?? []).map(criterion => `${criterion.label}: ${criterion.values[index]}`)} />;
    case 'CAUSE_EFFECT': {
      // Con una sola cadena se muestra entera; si se abre o se junta, qué hay antes y qué viene después.
      const chain = chainOf(diagram, node.id), inside = diagram.edges.filter(edge => chain.has(edge.from) && chain.has(edge.to));
      const single = [...chain].every(id => inside.filter(edge => edge.from === id).length < 2 && inside.filter(edge => edge.to === id).length < 2);
      const path: string[] = [];
      for (let id = [...chain].find(item => !inside.some(edge => edge.to === item)); single && id && !path.includes(id); id = inside.find(edge => edge.from === id)?.to) path.push(id);
      return <>{single ? <Etiquetas titulo="La cadena completa" valores={path.length > 1 ? path.map(label) : []} enCadena />
        : <><Etiquetas titulo="Viene de" valores={into.map(at => label(diagram.edges[at]!.from))} /><Etiquetas titulo="Lleva a" valores={out.map(at => label(diagram.edges[at]!.to))} /></>}
      <Relaciones diagram={diagram} indices={into.length ? into : out} /></>;
    }
    default: return null;
  }
}

export function DiagramDetail({ diagram, selection }: { diagram: FoxyDiagram; selection: DiagramSelection }) {
  const label = (id: string) => diagram.nodes.find(node => node.id === id)?.label ?? '';
  if (selection.kind === 'edge') {
    const edge = diagram.edges[selection.index]!;
    return <div className="fmr-esq-detalle"><b className="fmr-esq-sello"><FoxmindIcon name="link" /></b><div>
      <strong>{label(edge.from)} <em>{edge.label || '→'}</em> {label(edge.to)}</strong>
      {edge.explanation && <p>{edge.explanation}</p>}
    </div></div>;
  }
  if (selection.kind === 'row') {
    const criterion = diagram.criteria![selection.index]!;
    return <div className="fmr-esq-detalle"><b className="fmr-esq-sello"><FoxmindIcon name="lightbulb" /></b><div>
      <strong>{criterion.label}</strong>
      {criterion.explanation && <p>{criterion.explanation}</p>}
      <Etiquetas titulo="En cada columna" valores={diagram.nodes.map((node, column) => `${node.label}: ${criterion.values[column]}`)} />
    </div></div>;
  }
  const node = diagram.nodes[selection.index]!, type = diagramTypeOf(diagram);
  return <div className="fmr-esq-detalle">
    <b className="fmr-esq-sello">{type === 'TIMELINE' && node.when ? node.when : type === 'PROCESS' || type === 'CYCLE' ? selection.index + 1 : <FoxmindIcon name="lightbulb" />}</b>
    <div>
      <strong>{node.label}</strong>
      {node.explanation && <p>{node.explanation}</p>}
      {node.example && <p className="fmr-esq-ejemplo"><b>Ejemplo</b>{node.example}</p>}
      {extras(diagram, selection.index)}
      {node.source && <p className="fmr-esq-fuente"><FoxmindIcon name="file" /><span>Fuente: {node.source}</span></p>}
    </div>
  </div>;
}
