'use client';
import { useState } from 'react';
import { formatAccessCode } from '../../../../../../src/core/domain/classrooms/access-code.ts';
import { FoxmindIcon } from '../../../../../shared-ui/FoxmindIcon.tsx';
import { useAvisosSiHay } from '../../../../../shared-ui/rediseno/index.ts';

/**
 * El código del aula en su caja punteada: la caja entera copia. Se muestra agrupado y se copia tal como lo guarda la API.
 * Si el navegador no deja copiar, lo dice y el código sigue a la vista.
 */
export function CodigoAula({ codigo, chico = false, accion = 'Copiar' }: { codigo: string; chico?: boolean; accion?: string }) {
  const avisar = useAvisosSiHay();
  const [estado, setEstado] = useState<'copiado' | 'error' | null>(null);
  const visible = formatAccessCode(codigo);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigo);
      setEstado('copiado');
      avisar?.({ titulo: 'Código copiado', texto: 'Ya lo podés pegar donde lo compartas con tu grupo.' });
    } catch {
      setEstado('error');
      avisar?.({ tipo: 'error', titulo: 'No pudimos copiar el código', texto: `Copialo a mano: ${visible}` });
    }
  };
  const dicho = estado === 'copiado' ? 'Copiado' : estado === 'error' ? 'Copialo a mano' : accion;
  const nombre = `${dicho === 'Copiar' ? 'Copiar el código' : `${dicho}, código`} de acceso ${visible.replace('-', ' ')}`;
  return <button type="button" className={`fmr-codigo${chico ? ' fmr-codigo-ch' : ''}`} onClick={() => void copiar()}
    aria-label={nombre}>
    <b>{visible}</b>
    <span><FoxmindIcon name={estado === 'copiado' ? 'check' : 'copy'} />{dicho}</span>
  </button>;
}
