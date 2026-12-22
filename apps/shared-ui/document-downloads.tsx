import { useId, useState } from 'react';
import { FoxmindIcon } from './FoxmindIcon';
import { downloadTextDocument } from './text-document';
import { claseBoton } from './rediseno/formulario';
import { Desplegable } from './rediseno/capas';
import { VistaPreviaPdf } from './rediseno/vista-previa-pdf';
import { useSubjectColor } from './subject-color-context';
import type { DocumentIllustration } from './document-pdf';
import type { FoxMindSheetDocument } from './foxmind-pdf';
import { isFoxMindMarkdown, markdownToFoxMindDocument, type FoxMindDocumentMeta } from '../../src/core/domain/documents/foxmind-document.ts';

export function DocumentDownloads({ title, markdown, kind, sheet, illustrations, availableIllustrations, meta, botonClase = claseBoton() }: {
  title: string;
  markdown: string;
  kind: string;
  /** Hoja FoxMind armada desde otro recurso (plan de clase, rúbrica): el PDF la usa en lugar de la plantilla anterior. */
  sheet?: FoxMindSheetDocument;
  illustrations?: readonly DocumentIllustration[];
  availableIllustrations?: readonly DocumentIllustration[];
  /** Cabecera del formato FoxMind (ruta en el plan, destinatario, color de la materia). */
  meta?: Partial<FoxMindDocumentMeta>;
  /** Clase de los botones: el tamaño o la variante que pide el pie donde van. */
  botonClase?: string;
}) {
  const pickerId = useId();
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  const subjectColor = useSubjectColor();
  const [illustrationUrl, setIllustrationUrl] = useState('');
  // Los documentos en formato FoxMind usan la plantilla propia; los anteriores conservan su salida.
  const foxMind = isFoxMindMarkdown(markdown);
  async function foxMindFiles() {
    const files = await import('./foxmind-document-files');
    return { files, document: markdownToFoxMindDocument(title, markdown),
      meta: { kindLabel: kind, trail: [], date: files.foxMindToday(), ...(subjectColor ? { subjectColor } : {}), ...meta } };
  }
  /** El mismo PDF para la vista previa, Imprimir y Descargar (DO-1). Siempre la revisión guardada (DO-5). */
  async function pdfBytes(): Promise<Uint8Array> {
    if (foxMind || sheet) {
      const { files, document, meta: header } = await foxMindFiles();
      return files.createFoxMindPdfBytes(sheet ?? document, header);
    }
    const { createPrivateDocumentPdf } = await import('./document-pdf');
    const illustration = availableIllustrations?.find(image => image.url === illustrationUrl);
    const included = illustrations ?? [];
    return createPrivateDocumentPdf({ title, markdown, kind,
      illustrations: illustration && !included.some(image => image.url === illustration.url)
        ? [...included, illustration] : included });
  }
  async function downloadWord() {
    setError('');
    try {
      if (foxMind) {
        const { files, document, meta: header } = await foxMindFiles();
        await files.downloadFoxMindDocx(document, header);
        return;
      }
      downloadTextDocument(title, markdown);
    } catch {
      setError('No pudimos descargar el Word. Revisá el título y el contenido guardado.');
    }
  }
  return <>
    {availableIllustrations?.length && !foxMind && !sheet ? <div className="fmr-doc-elegir">
      <span aria-hidden="true">Ilustración para el PDF</span>
      <Desplegable id={pickerId} label="Ilustración para el PDF" compacto value={illustrationUrl} onChange={setIllustrationUrl}
        options={[{ value: '', label: 'Sin ilustración adicional' }, ...availableIllustrations.map(image => ({ value: image.url, label: image.caption }))]} />
    </div> : null}
    <button type="button" className={botonClase} aria-haspopup="dialog" onClick={() => { setError(''); setPreview(true); }}>
      <FoxmindIcon name="file"/>Ver el PDF
    </button>
    <button type="button" className={botonClase} onClick={() => void downloadWord()}><FoxmindIcon name="download"/>Descargar Word</button>
    {error && <small role="alert" className="fmr-doc-error">{error}</small>}
    {preview && <VistaPreviaPdf titulo={title} nombre={title} crear={pdfBytes} onClose={() => setPreview(false)} />}
  </>;
}

/** Sólo PDF, en la hoja FoxMind: el plan de repaso y la práctica de Mi estudio (corte 10, parte 10d). */
export function SheetPdfButton({ sheet, kind, meta, botonClase = claseBoton() }: { botonClase?: string; sheet: () => FoxMindSheetDocument; kind: string; meta?: Partial<FoxMindDocumentMeta> }) {
  const [preview, setPreview] = useState<FoxMindSheetDocument>();
  const subjectColor = useSubjectColor();
  async function pdfBytes(): Promise<Uint8Array> {
    const files = await import('./foxmind-document-files');
    return files.createFoxMindPdfBytes(preview!, { kindLabel: kind, trail: [], date: files.foxMindToday(), ...(subjectColor ? { subjectColor } : {}), ...meta });
  }
  return <>
    <button type="button" className={botonClase} aria-haspopup="dialog" onClick={() => setPreview(sheet())}><FoxmindIcon name="file" />Ver el PDF</button>
    {preview && <VistaPreviaPdf titulo={preview.title} nombre={preview.title} crear={pdfBytes} onClose={() => setPreview(undefined)} />}
  </>;
}

