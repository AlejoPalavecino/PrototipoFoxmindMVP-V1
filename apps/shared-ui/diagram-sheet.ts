import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramTypeLabels, diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import type { FoxMindSheetBlock, FoxMindSheetDocument, FoxMindSheetSection } from './foxmind-pdf-sheet.ts';

/** El texto generado va en un solo renglón y sin marcas, para que no se lea como formato. */
const plain = (value: string | undefined) => (value ?? '').replace(/[*`_#>]/gu, '').replace(/\s+/gu, ' ').trim();
/** La letra de cada relación en la figura y en la leyenda: a, b… z, aa. */
export const relationMark = (index: number): string => (index >= 26 ? relationMark(Math.floor(index / 26) - 1) : '') + String.fromCharCode(97 + index % 26);

/**
 * Corte 10, parte 10e (REQ-005): el PDF de un esquema en la hoja FoxMind. La figura numerada abre la hoja y debajo va la leyenda
 * de la maqueta: «Qué dice cada parte» con los números de la figura y «Cómo se relacionan» con sus letras. El cuadro comparativo
 * va como tabla de la hoja (sin `png`), así ningún valor se recorta.
 */
export function diagramSheet(diagram: FoxyDiagram, png?: Uint8Array): FoxMindSheetDocument {
  const type = diagramTypeOf(diagram), label = (id: string) => plain(diagram.nodes.find(node => node.id === id)?.label);
  const section = (heading: string, ...blocks: FoxMindSheetBlock[]): FoxMindSheetSection => ({ heading, notes: [], blocks });
  const caption = `**Figura 1.** ${plain(diagram.title)}`;
  const figure: FoxMindSheetBlock[] = png ? [{ type: 'figure', png, caption }] : [{ type: 'table', columns: ['Criterio', ...diagram.nodes.map((node, index) => `${index + 1}. ${plain(node.label)}`)],
    rows: (diagram.criteria ?? []).map(criterion => [plain(criterion.label), ...criterion.values.map(plain)]) }];
  const criteria = (diagram.criteria ?? []).filter(criterion => plain(criterion.explanation));
  const sections = [
    section('', ...figure, { type: 'paragraph', text: `${png ? '' : `${caption}. `}**${diagramTypeLabels[type]}.** ${plain(diagram.description)}` }),
    section('Qué dice cada parte', { type: 'legend', items: diagram.nodes.map((node, index) => ({ mark: String(index + 1),
      title: `${plain(node.label)}${node.when ? ` *${plain(node.when)}*` : ''}`, text: plain(node.explanation), example: plain(node.example), source: plain(node.source) })) }),
  ];
  if (criteria.length) sections.push(section('Qué compara cada criterio', ...criteria.map(criterion => ({ type: 'paragraph' as const,
    text: `**${plain(criterion.label)}.** ${plain(criterion.explanation)}` }))));
  if (diagram.edges.length) sections.push(section('Cómo se relacionan', { type: 'legend', relations: true, items: diagram.edges.map((edge, index) => ({
    mark: relationMark(index), title: `${label(edge.from)} *${plain(edge.label) || '→'}* ${label(edge.to)}`, text: plain(edge.explanation) })) }));
  if (diagram.challenge) sections.push(section('Pregunta de repaso', { type: 'check', question: plain(diagram.challenge.question), answer: plain(diagram.challenge.answer) }));
  return { title: diagram.title, dek: '', objectives: [], checks: [], sources: [], sections,
    facts: [['Tipo', diagramTypeLabels[type]], ['Elementos', String(diagram.nodes.length)]] };
}
