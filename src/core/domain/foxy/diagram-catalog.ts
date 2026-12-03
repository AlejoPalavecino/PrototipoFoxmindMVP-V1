import { invalidInput, strictObject } from '../curriculum/plan.ts';
import type { FoxyDiagram, FoxyDiagramCriterion, FoxyDiagramEdge, FoxyDiagramNode, FoxyDiagramType } from './visual.ts';

/** F4 (D1): tipos que se pueden pedir. «Proceso o ciclo» admite las dos variantes. */
export const requestableDiagramTypes = ['CONCEPT_MAP', 'TREE', 'PROCESS', 'TIMELINE', 'COMPARISON', 'CAUSE_EFFECT'] as const;
export type FoxyDiagramRequest = (typeof requestableDiagramTypes)[number] | 'AUTO';
export const diagramTypes: readonly FoxyDiagramType[] = ['CONCEPT_MAP', 'TREE', 'PROCESS', 'CYCLE', 'TIMELINE', 'COMPARISON', 'CAUSE_EFFECT'];

export const diagramTypeLabels: Record<FoxyDiagramType, string> = {
  CONCEPT_MAP: 'Mapa conceptual', TREE: 'Árbol desplegable', PROCESS: 'Proceso', CYCLE: 'Ciclo',
  TIMELINE: 'Línea de tiempo', COMPARISON: 'Cuadro comparativo', CAUSE_EFFECT: 'Causa y consecuencia',
};
export const diagramRequestLabels: Record<FoxyDiagramRequest, string> = {
  AUTO: 'Elegilo vos', CONCEPT_MAP: 'Mapa conceptual', TREE: 'Árbol desplegable', PROCESS: 'Proceso o ciclo',
  TIMELINE: 'Línea de tiempo', COMPARISON: 'Cuadro comparativo', CAUSE_EFFECT: 'Causa y consecuencia',
};
export const diagramRequestHints: Record<FoxyDiagramRequest, string> = {
  AUTO: 'Foxy elige el que mejor muestra el tema.', CONCEPT_MAP: 'Relaciones entre ideas.', TREE: 'Tema, subtemas y detalle.',
  PROCESS: 'Pasos en orden o que se repiten.', TIMELINE: 'Hechos y períodos.', COMPARISON: 'Semejanzas y diferencias.',
  CAUSE_EFFECT: 'Por qué pasa algo y qué provoca.',
};

export function diagramTypeOf(diagram: Pick<FoxyDiagram, 'type'>): FoxyDiagramType { return diagram.type ?? 'CONCEPT_MAP'; }

export function isDiagramRequest(value: unknown): value is FoxyDiagramRequest {
  return value === 'AUTO' || (requestableDiagramTypes as readonly unknown[]).includes(value);
}

/** El tipo devuelto cumple lo pedido; «proceso o ciclo» acepta las dos variantes. */
export function diagramMatchesRequest(diagram: Pick<FoxyDiagram, 'type'>, request: FoxyDiagramRequest): boolean {
  const type = diagramTypeOf(diagram);
  return request === 'AUTO' || type === request || (request === 'PROCESS' && type === 'CYCLE');
}

const requestPrefix = 'Tipo de esquema: ';
/** La primera línea del pedido docente lleva el tipo, como el formato de un quiz o de un material. */
export function diagramRequestLine(request: FoxyDiagramRequest, brief: string): string {
  return request === 'AUTO' ? brief : `${requestPrefix}${diagramRequestLabels[request].toLowerCase()}.\n${brief}`;
}
export function diagramRequestOf(prompt: string): FoxyDiagramRequest {
  const first = prompt.split('\n', 1)[0] ?? '';
  if (!first.startsWith(requestPrefix)) return 'AUTO';
  const label = first.slice(requestPrefix.length).replace(/\.$/u, '');
  return requestableDiagramTypes.find(type => diagramRequestLabels[type].toLowerCase() === label) ?? 'AUTO';
}
export function diagramBriefOf(prompt: string): string {
  return diagramRequestOf(prompt) === 'AUTO' ? prompt : prompt.slice(prompt.indexOf('\n') + 1);
}

const typeRules: Record<FoxyDiagramType, string> = {
  CONCEPT_MAP: 'CONCEPT_MAP: conceptos unidos por flechas con nombre; cada concepto participa de al menos una relación.',
  TREE: 'TREE: el primer nodo es la raíz; cada otro nodo tiene exactamente un padre (una flecha que llega desde él), hasta cuatro niveles. La flecha va del tema al subtema.',
  PROCESS: 'PROCESS: los nodos son pasos en orden y las flechas unen cada paso con el siguiente, sin saltos.',
  CYCLE: 'CYCLE: como PROCESS, con tres pasos o más, y una flecha más del último paso al primero.',
  TIMELINE: 'TIMELINE: los nodos son hechos o períodos en orden cronológico, cada uno con when (fecha, año o período breve); edges vacío.',
  COMPARISON: 'COMPARISON: de dos a cuatro nodos que se comparan; edges vacío; criteria con dos a ocho filas, cada una con label y un valor por nodo en el mismo orden.',
  CAUSE_EFFECT: 'CAUSE_EFFECT: flechas de la causa a la consecuencia, sin ciclos; cada nodo participa de al menos una relación.',
};

/** Guía de generación v3: catálogo, reglas por tipo y el tipo pedido. */
export function diagramGuidance(request: FoxyDiagramRequest): string {
  const chosen = request === 'AUTO'
    ? 'Elegí en type el tipo que mejor muestre el contenido: ' + diagramTypes.join(', ') + '.'
    : request === 'PROCESS' ? 'Usá type PROCESS o CYCLE, según los pasos terminen o se repitan.' : `Usá type ${request}.`;
  return 'Generá un esquema interactivo en español con schemaVersion "foxy-diagram-v3". ' + chosen + ' '
    + diagramTypes.map(type => typeRules[type]).join(' ') + ' '
    + 'Usá de dos a doce nodos con IDs únicos y etiquetas breves. Cada nodo explica en una o dos frases qué es o qué pasa. '
    + 'Si ayuda, agregá example con un ejemplo concreto y source con el nombre del material del que sale; no inventes fuentes. '
    + 'Nombrá cada flecha con un verbo o hasta cuatro palabras y explicá por qué existe en explanation. '
    + 'Incluí una descripción accesible del esquema en una oración. Si hay una pregunta útil de recuperación, agregá challenge con question y answer. '
    + 'No incluyas HTML ni enlaces.';
}

function text(value: unknown, max: number): string {
  if (typeof value !== 'string' || !value.trim() || [...value].length > max
    || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u.test(value)) return invalidInput();
  return value;
}
const optional = <T>(value: unknown, parse: (value: unknown) => T) => value === undefined ? undefined : parse(value);
function list(value: unknown, min: number, max: number): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) return invalidInput();
  return value;
}
function node(value: unknown): FoxyDiagramNode {
  const keys = ['id', 'label', 'explanation', 'example', 'source', 'when'].filter(key => key === 'id' || key === 'label' || key === 'explanation'
    || (!!value && typeof value === 'object' && Object.hasOwn(value, key)));
  const v = strictObject(value, keys);
  const example = optional(v.example, item => text(item, 600)), source = optional(v.source, item => text(item, 200)),
    when = optional(v.when, item => text(item, 80));
  return { id: text(v.id, 80), label: text(v.label, 120), explanation: text(v.explanation, 1000),
    ...(example ? { example } : {}), ...(source ? { source } : {}), ...(when ? { when } : {}) };
}
function edge(value: unknown): FoxyDiagramEdge {
  const v = strictObject(value, ['from', 'to', 'label', 'explanation']);
  return { from: text(v.from, 80), to: text(v.to, 80), label: text(v.label, 120), explanation: text(v.explanation, 1000) };
}
function criterion(value: unknown, columns: number): FoxyDiagramCriterion {
  const has = !!value && typeof value === 'object' && Object.hasOwn(value, 'explanation');
  const v = strictObject(value, has ? ['label', 'values', 'explanation'] : ['label', 'values']);
  const values = list(v.values, columns, columns).map(item => text(item, 300));
  return { label: text(v.label, 120), values, ...(has ? { explanation: text(v.explanation, 600) } : {}) };
}

const pair = (from: string, to: string) => `${from}\u0000${to}`;
function acyclic(nodes: FoxyDiagramNode[], edges: FoxyDiagramEdge[]): boolean {
  const indegree = new Map(nodes.map(item => [item.id, 0]));
  for (const item of edges) indegree.set(item.to, indegree.get(item.to)! + 1);
  const queue = nodes.filter(item => !indegree.get(item.id)).map(item => item.id);
  let seen = 0;
  while (queue.length) {
    const id = queue.shift()!; seen += 1;
    for (const item of edges.filter(candidate => candidate.from === id)) {
      indegree.set(item.to, indegree.get(item.to)! - 1);
      if (!indegree.get(item.to)) queue.push(item.to);
    }
  }
  return seen === nodes.length;
}
function sequence(nodes: FoxyDiagramNode[], closed: boolean): Set<string> {
  const steps = nodes.slice(1).map((item, index) => pair(nodes[index]!.id, item.id));
  return new Set(closed ? [...steps, pair(nodes.at(-1)!.id, nodes[0]!.id)] : steps);
}
function treeDepth(nodes: FoxyDiagramNode[], edges: FoxyDiagramEdge[]): number {
  const depth = new Map([[nodes[0]!.id, 1]]), queue = [nodes[0]!.id];
  while (queue.length) {
    const id = queue.shift()!;
    for (const item of edges.filter(candidate => candidate.from === id)) {
      if (depth.has(item.to)) return Infinity;
      depth.set(item.to, depth.get(id)! + 1); queue.push(item.to);
    }
  }
  return depth.size === nodes.length ? Math.max(...depth.values()) : Infinity;
}

/** Reglas de forma de cada tipo; las comparte el servidor, el lector y las pruebas. */
function structureFits(type: FoxyDiagramType, nodes: FoxyDiagramNode[], edges: FoxyDiagramEdge[], criteria: FoxyDiagramCriterion[] | undefined): boolean {
  const covered = new Set(edges.flatMap(item => [item.from, item.to]));
  const keys = new Set(edges.map(item => pair(item.from, item.to)));
  if (keys.size !== edges.length || edges.some(item => item.from === item.to)) return false;
  if ((type === 'COMPARISON') !== !!criteria) return false;
  if (nodes.some(item => item.when) && type !== 'TIMELINE') return false;
  switch (type) {
    case 'CONCEPT_MAP': return edges.length > 0 && covered.size === nodes.length;
    case 'CAUSE_EFFECT': return edges.length > 0 && covered.size === nodes.length && acyclic(nodes, edges);
    case 'TREE': {
      const parents = new Map<string, number>();
      for (const item of edges) parents.set(item.to, (parents.get(item.to) ?? 0) + 1);
      return edges.length === nodes.length - 1 && !parents.has(nodes[0]!.id)
        && nodes.slice(1).every(item => parents.get(item.id) === 1) && treeDepth(nodes, edges) <= 4;
    }
    case 'PROCESS': case 'CYCLE': {
      if (type === 'CYCLE' && nodes.length < 3) return false;
      const expected = sequence(nodes, type === 'CYCLE');
      return expected.size === keys.size && [...keys].every(key => expected.has(key));
    }
    case 'TIMELINE': return edges.length === 0 && nodes.every(item => item.when);
    case 'COMPARISON': return edges.length === 0 && nodes.length <= 4;
  }
}

/** Lee un esquema v3. Las versiones anteriores las sigue leyendo `parseFoxyDiagram`. */
export function parseDiagramV3(value: unknown): FoxyDiagram {
  const has = (key: string) => !!value && typeof value === 'object' && Object.hasOwn(value, key);
  const v = strictObject(value, ['schemaVersion', 'type', 'title', 'description', 'direction', 'nodes', 'edges',
    ...(has('challenge') ? ['challenge'] : []), ...(has('criteria') ? ['criteria'] : [])]);
  if (v.schemaVersion !== 'foxy-diagram-v3' || !diagramTypes.includes(v.type as FoxyDiagramType)
    || (v.direction !== 'TOP_DOWN' && v.direction !== 'LEFT_RIGHT')) return invalidInput();
  const type = v.type as FoxyDiagramType;
  const nodes = list(v.nodes, 2, 12).map(node), edges = list(v.edges, 0, 24).map(edge);
  const ids = new Set(nodes.map(item => item.id));
  if (ids.size !== nodes.length || edges.some(item => !ids.has(item.from) || !ids.has(item.to))) return invalidInput();
  const criteria = v.criteria === undefined ? undefined : list(v.criteria, 2, 8).map(item => criterion(item, nodes.length));
  if (!structureFits(type, nodes, edges, criteria)) return invalidInput();
  const challenge = v.challenge === undefined ? undefined : strictObject(v.challenge, ['question', 'answer']);
  return { schemaVersion: 'foxy-diagram-v3', type, title: text(v.title, 200), description: text(v.description, 5000),
    direction: v.direction, nodes, edges, ...(criteria ? { criteria } : {}),
    ...(challenge ? { challenge: { question: text(challenge.question, 600), answer: text(challenge.answer, 1000) } } : {}) };
}

const bounded = (maxLength: number) => ({ type: 'string', minLength: 1, maxLength });
/** Esquema de respuesta v3 para el proveedor. Los campos opcionales dependen del tipo. */
export const diagramSchemaV3 = {
  type: 'object', additionalProperties: false,
  required: ['schemaVersion', 'type', 'title', 'description', 'direction', 'nodes', 'edges'],
  properties: {
    schemaVersion: { type: 'string', enum: ['foxy-diagram-v3'] },
    type: { type: 'string', enum: [...diagramTypes] },
    title: bounded(200), description: bounded(5000),
    direction: { type: 'string', enum: ['TOP_DOWN', 'LEFT_RIGHT'] },
    nodes: { type: 'array', minItems: 2, maxItems: 12, items: { type: 'object', additionalProperties: false,
      required: ['id', 'label', 'explanation'],
      properties: { id: bounded(80), label: bounded(120), explanation: bounded(1000), example: bounded(600), source: bounded(200), when: bounded(80) } } },
    edges: { type: 'array', minItems: 0, maxItems: 24, items: { type: 'object', additionalProperties: false,
      required: ['from', 'to', 'label', 'explanation'],
      properties: { from: bounded(80), to: bounded(80), label: bounded(120), explanation: bounded(1000) } } },
    criteria: { type: 'array', minItems: 2, maxItems: 8, items: { type: 'object', additionalProperties: false, required: ['label', 'values'],
      properties: { label: bounded(120), values: { type: 'array', minItems: 2, maxItems: 4, items: bounded(300) }, explanation: bounded(600) } } },
    challenge: { type: 'object', additionalProperties: false, required: ['question', 'answer'],
      properties: { question: bounded(600), answer: bounded(1000) } },
  },
};
