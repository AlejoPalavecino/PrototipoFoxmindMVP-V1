import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramMarkdown } from '../../src/core/domain/foxy/diagram-text.ts';
import { diagramTypeLabels, diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import { markdownToFoxMindDocument } from '../../src/core/domain/documents/foxmind-document.ts';
import type { FoxMindSheetDocument, FoxMindSheetSection } from './foxmind-pdf-sheet.ts';

/**
 * Corte 10, parte 10e (REQ-005): el PDF de un esquema en la hoja FoxMind.
 * La figura numerada con su leyenda abre la hoja; después va el texto del esquema (diagramMarkdown).
 */
export function diagramSheet(diagram: FoxyDiagram, png: Uint8Array): FoxMindSheetDocument {
  const text = markdownToFoxMindDocument(diagram.title, diagramMarkdown(diagram));
  const figure = { type: 'figure' as const, png, caption: `**Figura 1.** ${diagram.title}` };
  const [first, ...rest] = text.sections;
  const sections: FoxMindSheetSection[] = first && !first.heading
    ? [{ ...first, blocks: [figure, ...first.blocks] }, ...rest]
    : [{ heading: '', notes: [], blocks: [figure] }, ...text.sections];
  return { ...text, sections, facts: [['Tipo', diagramTypeLabels[diagramTypeOf(diagram)]], ['Elementos', String(diagram.nodes.length)]] };
}
