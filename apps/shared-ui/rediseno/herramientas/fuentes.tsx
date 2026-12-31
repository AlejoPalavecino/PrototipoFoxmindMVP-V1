import { useId, useState } from 'react';
import { FoxmindIcon } from '../../FoxmindIcon';
import type { IconKey } from '../../foxmind-assets.ts';
import { EstadoCarga, Nota, ZonaSubida } from '../index.ts';

export const SUBIDA = { accept: '.pdf,.doc,.docx,.ppt,.pptx', maxBytes: 20_000_000 };
const icono = (detalle: string): IconKey => (/PPT|PowerPoint/u.test(detalle) ? 'presentation' : 'file');

/** Un material para elegir, con su tapa. Radio o casilla según cuántos se puedan usar. */
export function TarjetaFuente({ id, titulo, detalle, tipo = 'checkbox', name, elegida, frenada = false, onChange }: {
  id: string; titulo: string; detalle: string; tipo?: 'radio' | 'checkbox'; name: string; elegida: boolean; /** No se puede elegir ahora. */ frenada?: boolean; onChange: () => void;
}) {
  return <label className="fmr-foxy-fuente" data-no={frenada ? '' : undefined}>
    <input type={tipo} name={name} value={id} checked={elegida} disabled={frenada} onChange={onChange} />
    <i className="fmr-foxy-tapa" aria-hidden="true"><FoxmindIcon name={icono(detalle)} /></i>
    <span><b>{titulo}</b><small>{detalle}</small></span>
    <em aria-hidden="true"><FoxmindIcon name="check" /></em>
  </label>;
}

/** Sumar un archivo sin salir de la ventana. `onListo` recibe el identificador del que se subió. */
export function SubidaFuente({ onSubir, onListo, titulo = 'Sumá un archivo', ayuda = 'PDF, Word o PowerPoint, hasta 20 MB', disabled }: {
  onSubir: (id: string, archivo: File) => Promise<void>; onListo?: (id: string) => void; titulo?: string; ayuda?: string; disabled?: boolean;
}) {
  const campo = useId(), [subiendo, setSubiendo] = useState(false), [falla, setFalla] = useState('');
  async function subir(archivo: File) {
    const nuevo = crypto.randomUUID();
    setSubiendo(true); setFalla('');
    try { await onSubir(nuevo, archivo); onListo?.(nuevo); }
    catch (failure) { setFalla(failure instanceof Error ? failure.message : 'No pudimos sumar el archivo. Volvé a intentar.'); }
    finally { setSubiendo(false); }
  }
  return <>
    {subiendo ? <EstadoCarga texto="Subiendo y comprobando el archivo" />
      : <ZonaSubida id={`${campo}-subida`} titulo={titulo} ayuda={ayuda} {...SUBIDA} disabled={disabled}
        onArchivos={([archivo]) => void subir(archivo)} onRechazo={() => setFalla('Elegí un PDF, Word o PowerPoint de hasta 20 MB.')} />}
    {falla && <Nota tono="error" rol="alert">{falla}</Nota>}
  </>;
}
