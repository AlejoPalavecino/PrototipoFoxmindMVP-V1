import type { FoxMindDocument, FoxMindDocumentMeta } from '../../src/core/domain/documents/foxmind-document.ts';
import type { FoxMindSheetDocument } from './foxmind-pdf';
import { createFoxMindDocx } from '../../src/core/domain/documents/foxmind-docx.ts';
import { downloadBlob } from './text-document';

/** Descargas del formato FoxMind en el navegador: trae tipografías e imágenes alojadas en FoxMind. */

async function asset(path: string): Promise<Uint8Array> {
  const response = await fetch(path);
  if (!response.ok) throw new Error('No pudimos cargar los recursos del documento.');
  return new Uint8Array(await response.arrayBuffer());
}

async function pngFrom(path: string): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const image = new Image();
  image.src = new URL(path, location.origin).href;
  await image.decode();
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 600 / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No pudimos preparar la imagen.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('No pudimos preparar la imagen.');
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
}

export function foxMindToday(): string {
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
}

/** Los bytes del PDF FoxMind: los usan la vista previa y la descarga (DO-1, un solo dibujo). */
export async function createFoxMindPdfBytes(document_: FoxMindSheetDocument, meta: FoxMindDocumentMeta): Promise<Uint8Array> {
  const { createFoxMindPdf } = await import('./foxmind-pdf');
  const [nunitoRegular, nunitoHeavy, literataRegular, literataSemibold, literataItalic, watermarkPng, logo] = await Promise.all([
    asset('/foxmind/nunito-regular.woff'), asset('/foxmind/nunito-extrabold.woff'),
    asset('/foxmind/literata-regular.woff'), asset('/foxmind/literata-semibold.woff'), asset('/foxmind/literata-italic.woff'),
    asset('/foxmind/foxmind-trazo-marca.png'), pngFrom('/foxmind/logo.webp'),
  ]);
  return createFoxMindPdf(document_, meta, { nunitoRegular, nunitoHeavy, literataRegular, literataSemibold, literataItalic, watermarkPng, logoPng: logo.bytes },
    undefined, { sideLabels: true });
}

export async function downloadFoxMindPdf(document_: FoxMindDocument, meta: FoxMindDocumentMeta): Promise<void> {
  const bytes = await createFoxMindPdfBytes(document_, meta);
  downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), document_.title, 'pdf');
}

export async function downloadFoxMindDocx(document_: FoxMindDocument, meta: FoxMindDocumentMeta): Promise<void> {
  const watermark = await asset('/foxmind/foxmind-trazo-marca.png').catch(() => undefined);
  const bytes = createFoxMindDocx(document_, meta, watermark ? { watermarkPng: watermark, watermarkSize: { width: 490, height: 550 } } : {});
  downloadBlob(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), document_.title, 'docx');
}
