import type { FoxySelection } from './foxy-ai.ts';

export type FoxyVisualKind = 'DIAGRAM' | 'IMAGE';
export type FoxyAspectRatio = '1:1' | '4:3' | '3:4' | '16:9';
export interface StartFoxyVisual {
  requestId: string;
  revision: string;
  kind: FoxyVisualKind;
  prompt: string;
  selection: FoxySelection;
  aspectRatio: FoxyAspectRatio;
}
/** F4 (D1): catálogo de esquemas que dibuja FoxMind. CYCLE es la variante circular de «proceso o ciclo». */
export type FoxyDiagramType = 'CONCEPT_MAP' | 'TREE' | 'PROCESS' | 'CYCLE' | 'TIMELINE' | 'COMPARISON' | 'CAUSE_EFFECT';
export interface FoxyDiagramNode { id: string; label: string; explanation?: string; example?: string; source?: string; when?: string }
export interface FoxyDiagramEdge { from: string; to: string; label: string; explanation?: string }
/** Fila de un cuadro comparativo: un valor por cada nodo, en el orden de los nodos. */
export interface FoxyDiagramCriterion { label: string; values: string[]; explanation?: string }
export interface FoxyDiagram {
  schemaVersion: 'foxy-diagram-v1' | 'foxy-diagram-v2' | 'foxy-diagram-v3';
  /** Sólo en v3. Sin tipo, el esquema es un mapa conceptual. */
  type?: FoxyDiagramType;
  criteria?: FoxyDiagramCriterion[];
  title: string;
  nodes: FoxyDiagramNode[];
  edges: FoxyDiagramEdge[];
  direction: 'TOP_DOWN' | 'LEFT_RIGHT';
  description: string;
  challenge?: { question: string; answer: string };
}
