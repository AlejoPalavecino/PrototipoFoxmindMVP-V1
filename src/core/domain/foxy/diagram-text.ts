import type { FoxyDiagram } from './visual.ts';
import { diagramTypeLabels, diagramTypeOf } from './diagram-catalog.ts';

/**
 * F4 (D1): el contenido de un esquema como texto, para el PDF exportado.
 * Cada línea va en un solo renglón y sin marcas, para que el texto generado no se lea como formato.
 */
const plain = (value: string) => value.replace(/[*`_#>]/gu, '').replace(/\s+/gu, ' ').trim();

export function diagramMarkdown(diagram: FoxyDiagram): string {
  const type = diagramTypeOf(diagram), label = (id: string) => plain(diagram.nodes.find(node => node.id === id)?.label ?? '');
  const lines = [`**${diagramTypeLabels[type]}.** ${plain(diagram.description)}`, ''];
  if (type === 'COMPARISON') {
    for (const criterion of diagram.criteria ?? []) {
      lines.push(`## ${plain(criterion.label)}`, '');
      if (criterion.explanation) lines.push(plain(criterion.explanation), '');
      diagram.nodes.forEach((node, column) => lines.push(`- **${plain(node.label)}:** ${plain(criterion.values[column] ?? '')}`));
      lines.push('');
    }
  }
  lines.push(`## ${type === 'TIMELINE' ? 'Hechos' : type === 'PROCESS' || type === 'CYCLE' ? 'Pasos' : 'Conceptos'}`, '');
  for (const node of diagram.nodes) {
    lines.push(`**${node.when ? `${plain(node.when)} · ` : ''}${plain(node.label)}.** ${plain(node.explanation ?? '')}`.trimEnd());
    if (node.example) lines.push(`- **Ejemplo:** ${plain(node.example)}`);
    if (node.source) lines.push(`- **Fuente:** ${plain(node.source)}`);
    lines.push('');
  }
  if (diagram.edges.length) {
    lines.push('## Relaciones', '');
    for (const edge of diagram.edges) {
      const explanation = edge.explanation ? `: ${plain(edge.explanation)}` : '';
      lines.push(`- **${label(edge.from)}** ${plain(edge.label)} **${label(edge.to)}**${explanation}`);
    }
    lines.push('');
  }
  if (diagram.challenge) lines.push('## Pregunta de repaso', '', plain(diagram.challenge.question), '', `**Respuesta:** ${plain(diagram.challenge.answer)}`, '');
  return lines.join('\n').trimEnd();
}
