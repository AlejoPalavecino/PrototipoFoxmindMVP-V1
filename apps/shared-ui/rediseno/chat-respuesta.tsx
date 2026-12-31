'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAvisosSiHay } from './Avisos';
import { AccionesMensaje } from './chat-resultado';
import { porcentajeUsado, type EstadoSaldo } from './saldo';

type Textos = { listo: string; fallo: string };
const TEXTOS: Textos = { listo: 'Copiamos la respuesta.', fallo: 'No pudimos copiar. Seleccioná el texto y copialo.' };

/** «Copiar» avisa si el portapapeles aceptó el texto: con un aviso emergente dentro del armazón, o junto a las acciones. */
function useCopiar(texto: string, { listo, fallo }: Textos) {
  const avisar = useAvisosSiHay();
  const [aviso, setAviso] = useState(''), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const decir = (titulo: string, tipo: 'ok' | 'error') => {
    if (avisar) { avisar({ tipo, titulo }); return; }
    setAviso(titulo);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAviso(''), 4000);
  };
  const copiar = () => {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clipboard?.writeText) { decir(fallo, 'error'); return; }
    void clipboard.writeText(texto).then(() => decir(listo, 'ok'), () => decir(fallo, 'error'));
  };
  return { aviso, copiar };
}

/** Al pie de una respuesta de Foxy: «Copiar», «Otra versión» y lo propio de cada pantalla. */
export function AccionesRespuesta({ texto, textos = TEXTOS, onOtra, otraDeshabilitada, children }: {
  texto: string; textos?: Textos; onOtra?: () => void; otraDeshabilitada?: boolean; children?: ReactNode;
}) {
  const { aviso, copiar } = useCopiar(texto, textos);
  return <>
    <AccionesMensaje onCopiar={copiar} escuchar onOtra={onOtra} otraDeshabilitada={otraDeshabilitada}>{children}</AccionesMensaje>
    <p className="fmr-acc-aviso" role="status" aria-live="polite">{aviso}</p>
  </>;
}

/** Antes de gastar saldo: si se agotó, abre su detalle, que dice cuándo se renueva, y no pide nada. */
export function siHaySaldo(saldo: { estado: EstadoSaldo; ver: () => void } | null | undefined, pedir: () => void) {
  if (saldo?.estado.snapshot && porcentajeUsado(saldo.estado.snapshot) >= 100) saldo.ver();
  else pedir();
}
