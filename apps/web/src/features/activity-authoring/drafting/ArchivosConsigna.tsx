'use client';
import { useState } from 'react';
import type { FileState } from '../../../../../../src/core/contracts/materials.ts';
import { FoxmindIcon } from '../../../../../shared-ui/index.ts';
import { Boton, Nota, ZonaSubida, type ArchivoRechazado } from '../../../../../shared-ui/rediseno/index.ts';

const motivos: Record<ArchivoRechazado<File>['motivo'], string> = {
  tipo: 'Adjuntá un PDF o un Word (.docx).', tamano: 'El archivo supera el máximo de 20 MB.', cantidad: 'Elegí un solo archivo por vez.',
};

/**
 * «Archivo de la actividad» (opcional) en Crear a mano: el docente adjunta la actividad que ya tiene armada. La API guarda el
 * archivo con la actividad, así que subirlo crea primero el borrador; sólo admite PDF y Word aprobados por la revisión.
 */
export function ArchivosConsigna({ archivos, disabled, onSubir, onConsultar, onQuitar }: {
  archivos: readonly { id: string; name: string }[]; disabled: boolean;
  onSubir: (file: File) => Promise<FileState>; onConsultar: (id: string) => Promise<FileState>; onQuitar: (id: string) => void;
}) {
  const [revision, setRevision] = useState<FileState | null>(null);
  const [ocupado, setOcupado] = useState(false), [error, setError] = useState('');
  async function esperar(tarea: () => Promise<FileState>) {
    setOcupado(true);
    setError('');
    try {
      const estado = await tarea();
      const rechazado = estado.rejectionCode || estado.validation === 'REJECTED' || ['ERROR', 'REJECTED'].includes(estado.scan);
      setRevision(estado.ready || rechazado ? null : estado);
      if (rechazado) setError('La revisión de seguridad no aprobó ese archivo. Probá con otro.');
    } catch (problema) { setError((problema as Error).message); } finally { setOcupado(false); }
  }
  return <div className="fmr-campo">
    <span className="fmr-crear-rotulo">Archivo de la actividad <span className="fmr-opc">· opcional</span></span>
    {archivos.length ? <ul className="fmr-crear-archivos">{archivos.map(archivo => <li key={archivo.id}>
      <FoxmindIcon name="file-text" /><strong>{archivo.name}</strong>
      <button type="button" className="fmr-icono" disabled={disabled} aria-label={`Quitar el archivo ${archivo.name}`} onClick={() => onQuitar(archivo.id)}><FoxmindIcon name="close" /></button>
    </li>)}</ul> : null}
    {revision ? <Nota como="div">«{revision.name}» está en revisión. Se suma a la actividad cuando la aprueben.
      <Boton tamano="ch" disabled={ocupado} onClick={() => void esperar(() => onConsultar(revision.id))}>Consultar revisión</Boton></Nota> : null}
    {error ? <Nota tono="error">{error}</Nota> : null}
    {!archivos.length && !revision ? <ZonaSubida id="crear-archivo" etiqueta="Archivo de la actividad" titulo={ocupado ? 'Subiendo el archivo…' : 'Arrastrá el archivo acá'}
      ayuda="PDF o Word (.docx) · hasta 20 MB" accept=".pdf,.docx" maxBytes={20_000_000} disabled={disabled || ocupado}
      onArchivos={([archivo]) => void esperar(() => onSubir(archivo!))} onRechazo={([rechazado]) => setError(motivos[rechazado!.motivo])} /> : null}
  </div>;
}
