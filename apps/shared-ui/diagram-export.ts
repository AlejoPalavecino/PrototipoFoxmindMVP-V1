import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { createTypedDiagramSvg, diagramExportSize } from '../../src/core/domain/foxy/diagram-svg.ts';
import { diagramSheet } from './diagram-sheet';
import { downloadBlob } from './text-document';

/** F4 (D1): exportación de un esquema v3 desde el navegador, con el mismo dibujo que el PNG del servidor. */
async function diagramCanvas(diagram: FoxyDiagram): Promise<HTMLCanvasElement> {
  const { width, height } = diagramExportSize(diagram);
  const url = URL.createObjectURL(new Blob([createTypedDiagramSvg(diagram, width, height)], { type: 'image/svg+xml' }));
  try {
    const image = new Image(width, height);
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No pudimos preparar la imagen.');
    context.drawImage(image, 0, 0, width, height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function diagramPng(diagram: FoxyDiagram): Promise<Blob> {
  const canvas = await diagramCanvas(diagram);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('No pudimos preparar la imagen.')), 'image/png'));
}

export async function downloadDiagramPng(diagram: FoxyDiagram): Promise<void> {
  downloadBlob(await diagramPng(diagram), diagram.title, 'png');
}

/** El PDF en la hoja FoxMind (10e): la figura numerada y el texto del esquema. Lo usan la vista previa, Imprimir y Descargar. */
export async function createDiagramPdfBytes(diagram: FoxyDiagram, subjectColor?: string): Promise<Uint8Array> {
  const png = new Uint8Array(await (await diagramPng(diagram)).arrayBuffer());
  const files = await import('./foxmind-document-files');
  return files.createFoxMindPdfBytes(diagramSheet(diagram, png), { kindLabel: 'Esquema', trail: [], date: files.foxMindToday(), ...(subjectColor ? { subjectColor } : {}) });
}
