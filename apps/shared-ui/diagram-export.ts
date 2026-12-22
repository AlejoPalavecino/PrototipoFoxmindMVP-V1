import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { diagramTypeOf } from '../../src/core/domain/foxy/diagram-catalog.ts';
import { createTypedDiagramSvg, diagramExportSize } from '../../src/core/domain/foxy/diagram-svg.ts';
import { diagramPaperSvg } from './diagram-paper-svg';
import { diagramSheet } from './diagram-sheet';
import { downloadBlob } from './text-document';

/** F4 (D1): exportación de un esquema v3 desde el navegador. «Descargar imagen» da el mismo dibujo que el PNG del servidor. */
async function svgToPng(svg: string, width: number, height: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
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
    return await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('No pudimos preparar la imagen.')), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function downloadDiagramPng(diagram: FoxyDiagram): Promise<void> {
  const { width, height } = diagramExportSize(diagram);
  downloadBlob(await svgToPng(createTypedDiagramSvg(diagram, width, height), width, height), diagram.title, 'png');
}

/** La Nunito de la página, para incrustarla en la figura. Sin ella la figura sale igual, con la tipografía del sistema. */
async function paperFont(): Promise<string | undefined> {
  try {
    const response = await fetch('/fonts/nunito-latin-wght-normal.woff2');
    if (!response.ok) return undefined;
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = '';
    for (let at = 0; at < bytes.length; at += 8192) binary += String.fromCharCode(...bytes.subarray(at, at + 8192));
    return btoa(binary);
  } catch { return undefined; }
}

async function paperPng(diagram: FoxyDiagram): Promise<Uint8Array> {
  const { svg, width, height } = diagramPaperSvg(diagram, await paperFont());
  return new Uint8Array(await (await svgToPng(svg, width, height)).arrayBuffer());
}

/** El PDF en la hoja FoxMind (10e): la figura numerada y su leyenda. Lo usan la vista previa, Imprimir y Descargar. */
export async function createDiagramPdfBytes(diagram: FoxyDiagram, subjectColor?: string): Promise<Uint8Array> {
  const png = diagramTypeOf(diagram) === 'COMPARISON' ? undefined : await paperPng(diagram);
  const files = await import('./foxmind-document-files');
  return files.createFoxMindPdfBytes(diagramSheet(diagram, png), { kindLabel: 'Esquema', trail: [], date: files.foxMindToday(), ...(subjectColor ? { subjectColor } : {}) });
}
