import { PDFDocument } from 'pdf-lib';
import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { createTypedDiagramSvg, diagramExportSize } from '../../src/core/domain/foxy/diagram-svg.ts';
import { diagramMarkdown } from '../../src/core/domain/foxy/diagram-text.ts';
import { createPrivateDocumentPdf } from './document-pdf';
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

/** Primera hoja: el esquema, apaisado si es más ancho que alto. Después, el texto de cada nodo. */
export async function downloadDiagramPdf(diagram: FoxyDiagram): Promise<void> {
  const png = new Uint8Array(await (await diagramPng(diagram)).arrayBuffer());
  const pdf = await PDFDocument.create();
  pdf.setTitle(diagram.title);
  pdf.setAuthor('FoxMind');
  pdf.setLanguage('es-AR');
  const image = await pdf.embedPng(png);
  const [width, height] = image.width > image.height ? [842, 595] : [595, 842];
  const page = pdf.addPage([width, height]);
  const size = image.scaleToFit(width - 64, height - 64);
  page.drawImage(image, { x: (width - size.width) / 2, y: (height - size.height) / 2, ...size });
  const text = await PDFDocument.load(await createPrivateDocumentPdf({ title: diagram.title, markdown: diagramMarkdown(diagram), kind: 'Esquema' }));
  for (const copied of await pdf.copyPages(text, text.getPageIndices())) pdf.addPage(copied);
  downloadBlob(new Blob([await pdf.save() as BlobPart], { type: 'application/pdf' }), diagram.title, 'pdf');
}
