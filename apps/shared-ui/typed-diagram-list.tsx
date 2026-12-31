import type { FoxyDiagram, FoxyDiagramNode } from '../../src/core/domain/foxy/visual.ts';
import { diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';

/** Una parte con su explicación y, adentro, adónde lleva cada una de sus relaciones. */
function Parte({ diagram, node, conRelaciones }: { diagram: FoxyDiagram; node: FoxyDiagramNode; conRelaciones: boolean }) {
  const salen = conRelaciones ? diagram.edges.filter(edge => edge.from === node.id) : [];
  return <><strong>{node.when ? `${node.when}: ` : ''}{node.label}</strong>{node.explanation && `. ${node.explanation}`}{node.example && ` Ejemplo: ${node.example}`}
    {salen.length > 0 && <ul>{salen.map((edge, index) => <li key={index}>
      {edge.label || 'lleva a'} <strong>{diagram.nodes.find(item => item.id === edge.to)?.label}</strong>{edge.explanation && `. ${edge.explanation}`}
    </li>)}</ul>}</>;
}

/** Un árbol se lee anidado: cada rama con lo suyo adentro. `vistas` corta un esquema mal armado que vuelve sobre sí mismo. */
function Rama({ diagram, node, vistas }: { diagram: FoxyDiagram; node: FoxyDiagramNode; vistas: readonly string[] }) {
  const hijas = diagram.edges.filter(edge => edge.from === node.id && !vistas.includes(edge.to));
  return <li><Parte diagram={diagram} node={node} conRelaciones={false} />
    {hijas.length > 0 && <ul>{hijas.map(edge => {
      const hija = diagram.nodes.find(item => item.id === edge.to);
      return hija && <Rama key={hija.id} diagram={diagram} node={hija} vistas={[...vistas, hija.id]} />;
    })}</ul>}</li>;
}

/**
 * El mismo esquema como lista (etapa 2 de accesibilidad): todo lo que el dibujo dice con posición y flechas, en orden de
 * lectura. Está a la vista de cualquiera, cerrado; no se ofrece en «Ponete a prueba», donde daría las respuestas.
 */
export function DiagramList({ diagram }: { diagram: FoxyDiagram }) {
  const type = diagramTypeOf(diagram), Lista = type === 'PROCESS' || type === 'CYCLE' || type === 'TIMELINE' ? 'ol' : 'ul';
  const raices = type === 'TREE' ? diagram.nodes.filter(node => !diagram.edges.some(edge => edge.to === node.id)) : [];
  return <details className="fmr-esq-lista"><summary>Leer como lista</summary>
    {diagram.description && <p>{diagram.description}</p>}
    {raices.length ? <ul>{raices.map(node => <Rama key={node.id} diagram={diagram} node={node} vistas={[node.id]} />)}</ul>
      : <Lista>{diagram.nodes.map(node => <li key={node.id}><Parte diagram={diagram} node={node} conRelaciones /></li>)}</Lista>}
    {!!diagram.criteria?.length && <ul>{diagram.criteria.map((criterion, index) => <li key={index}>
      <strong>{criterion.label}</strong>{criterion.explanation && `. ${criterion.explanation}`}
      <ul>{diagram.nodes.map((node, column) => <li key={node.id}>{node.label}: {criterion.values[column]}</li>)}</ul>
    </li>)}</ul>}
  </details>;
}
