'use client';
import { useEffect, useRef, useState } from 'react';
import { FoxmindIcon } from '../FoxmindIcon';
import { downloadBlob } from '../text-document';
import { rediseñoScope } from './assets';
import { Dialogo } from './capas';
import { Boton } from './formulario';

// Corte 10, parte 10b (DO-1): «Así queda el PDF» muestra el mismo archivo que se descarga, sin un segundo dibujo.
// El PDF se arma una sola vez al abrir; Imprimir y Descargar usan esos bytes.

type Estado = { tipo: 'preparando' } | { tipo: 'listo'; url: string; bytes: Uint8Array } | { tipo: 'error' };

export function VistaPreviaPdf({ titulo, nombre, crear, onClose }: {
  /** Título del diálogo y del documento. */
  titulo: string;
  /** Nombre del archivo, sin extensión. */
  nombre: string;
  crear: () => Promise<Uint8Array>;
  onClose: () => void;
}) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'preparando' });
  const [hojas, setHojas] = useState(0);
  const [aviso, setAviso] = useState('');
  const marco = useRef<HTMLIFrameElement>(null);
  const crearRef = useRef(crear);
  useEffect(() => {
    let vivo = true, url = '';
    crearRef.current().then(bytes => {
      if (!vivo) return;
      url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
      setEstado({ tipo: 'listo', url, bytes });
      // Las hojas se cuentan en el mismo archivo; si no se puede, la vista previa sigue igual.
      import('pdf-lib').then(({ PDFDocument }) => PDFDocument.load(bytes, { updateMetadata: false }))
        .then(pdf => { if (vivo) setHojas(pdf.getPageCount()); }, () => undefined);
    }, () => { if (vivo) setEstado({ tipo: 'error' }); });
    return () => { vivo = false; if (url) URL.revokeObjectURL(url); };
  }, []);
  const descargar = () => {
    if (estado.tipo !== 'listo') return;
    downloadBlob(new Blob([estado.bytes as BlobPart], { type: 'application/pdf' }), nombre, 'pdf');
    setAviso('Descargamos el PDF.');
  };
  const imprimir = () => {
    if (estado.tipo !== 'listo') return;
    try { marco.current?.contentWindow?.focus(); marco.current?.contentWindow?.print(); }
    catch { setAviso('Tu navegador no deja imprimir desde acá: descargá el PDF e imprimilo.'); }
  };
  const listo = estado.tipo === 'listo';
  return <div className={rediseñoScope} style={{ display: 'contents' }}>
    <Dialogo muy titulo="Así queda el PDF" sub={hojas ? `${titulo} · ${hojas} ${hojas === 1 ? 'hoja' : 'hojas'} A4` : titulo} onClose={onClose} pie={<>
      <p className="fmr-pdf-aviso" role="status" aria-live="polite">{aviso}</p>
      <Boton disabled={!listo} onClick={imprimir}><FoxmindIcon name="printer" />Imprimir</Boton>
      <Boton variante="primario" disabled={!listo} onClick={descargar}><FoxmindIcon name="download" />Descargar PDF</Boton>
    </>}>
      {estado.tipo === 'preparando' && <p className="fmr-pdf-estado" role="status">Armando las hojas…</p>}
      {estado.tipo === 'error' && <p className="fmr-pdf-estado" role="alert">No pudimos preparar el PDF. Cerrá y volvé a intentarlo.</p>}
      {listo && <iframe ref={marco} className="fmr-pdf-hojas" title={`Vista previa: ${titulo}`} src={estado.url} />}
      {listo && <p className="fmr-pdf-nota">Tamaño A4. Es la versión guardada. Si no ves las hojas, descargá el PDF.</p>}
    </Dialogo>
  </div>;
}
