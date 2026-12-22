import { useState } from 'react';
import type { FoxyDiagram } from '../../src/core/domain/foxy/visual.ts';
import { FoxmindIcon } from './FoxmindIcon';
import { Boton } from './rediseno/formulario';
import { VistaPreviaPdf } from './rediseno/vista-previa-pdf';
import { useSubjectColor } from './subject-color-context';

/** Descarga la imagen o abre «Así queda el PDF» (10e); el módulo de exportación se carga sólo al pedirlo. */
export function ExportButtons({ diagram }: { diagram: FoxyDiagram }) {
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  async function downloadPng() {
    setPending(true);
    setError('');
    try {
      const files = await import('./diagram-export');
      await files.downloadDiagramPng(diagram);
    } catch {
      setError('No pudimos descargar la imagen. Volvé a intentarlo.');
    } finally {
      setPending(false);
    }
  }
  const subjectColor = useSubjectColor();
  const pdfBytes = async () => (await import('./diagram-export')).createDiagramPdfBytes(diagram, subjectColor);
  return <>
    <Boton disabled={pending} onClick={() => void downloadPng()}><FoxmindIcon name="download" />{pending ? 'Preparando…' : 'Descargar imagen'}</Boton>
    <Boton aria-haspopup="dialog" onClick={() => { setError(''); setPreview(true); }}><FoxmindIcon name="file" />Ver el PDF</Boton>
    {error && <p role="alert" className="fmr-esq-error">{error}</p>}
    {preview && <VistaPreviaPdf titulo={diagram.title} nombre={diagram.title} crear={pdfBytes} onClose={() => setPreview(false)} />}
  </>;
}
