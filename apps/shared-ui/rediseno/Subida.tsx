'use client';
import { useState, type DragEvent } from 'react';
import { FoxmindIcon } from '../FoxmindIcon';

export type ReglasSubida = { accept: string; maxBytes: number; multiple?: boolean };
export type ArchivoRechazado<T> = { archivo: T; motivo: 'tipo' | 'tamano' | 'cantidad' };

function coincide(archivo: { name: string; type?: string }, accept: string) {
  const nombre = archivo.name.toLowerCase(), tipo = (archivo.type ?? '').toLowerCase();
  return accept.split(',').map(regla => regla.trim().toLowerCase()).filter(Boolean).some(regla =>
    regla.startsWith('.') ? nombre.endsWith(regla) : regla.endsWith('/*') ? tipo.startsWith(regla.slice(0, -1)) : tipo === regla);
}

/** Separa lo que se puede subir de lo que no. Es un primer filtro para avisar rápido: la API valida de nuevo. */
export function filtrarArchivos<T extends { name: string; size: number; type?: string }>(archivos: readonly T[], reglas: ReglasSubida) {
  const aceptados: T[] = [], rechazados: ArchivoRechazado<T>[] = [];
  for (const archivo of archivos) {
    if (!coincide(archivo, reglas.accept)) rechazados.push({ archivo, motivo: 'tipo' });
    else if (archivo.size > reglas.maxBytes) rechazados.push({ archivo, motivo: 'tamano' });
    else if (!reglas.multiple && aceptados.length) rechazados.push({ archivo, motivo: 'cantidad' });
    else aceptados.push(archivo);
  }
  return { aceptados, rechazados };
}

/**
 * Zona única para elegir o arrastrar archivos. No sube nada ni muestra el progreso: eso es de cada pantalla.
 * El tamaño máximo, los tipos y el texto de ayuda no tienen valor por defecto: los da la regla vigente de cada flujo.
 */
export function ZonaSubida({ id, titulo, ayuda, accept, maxBytes, multiple = false, disabled = false, onArchivos, onRechazo }: ReglasSubida & {
  id: string; titulo: string; ayuda: string; disabled?: boolean; onArchivos: (archivos: File[]) => void; onRechazo: (rechazados: ArchivoRechazado<File>[]) => void;
}) {
  const [sobre, setSobre] = useState(false);
  function recibir(lista: FileList | null) {
    const { aceptados, rechazados } = filtrarArchivos([...(lista ?? [])], { accept, maxBytes, multiple });
    if (rechazados.length) onRechazo(rechazados);
    if (aceptados.length) onArchivos(aceptados);
  }
  const arrastre = (encima: boolean) => (event: DragEvent) => { event.preventDefault(); if (!disabled) setSobre(encima); };
  return (
    <label htmlFor={id} className={sobre ? 'fmr-subida fmr-subida-sobre' : 'fmr-subida'} onDragEnter={arrastre(true)} onDragOver={arrastre(true)} onDragLeave={arrastre(false)}
      onDrop={event => { arrastre(false)(event); if (!disabled) recibir(event.dataTransfer.files); }}>
      <input id={id} type="file" accept={accept} multiple={multiple} disabled={disabled} aria-describedby={`${id}-ayuda`}
        onChange={event => { recibir(event.currentTarget.files); event.currentTarget.value = ''; }} />
      <span className="fmr-subida-bandeja" aria-hidden="true"><FoxmindIcon name="upload" /></span>
      <span><strong>{titulo}</strong><small>o <u>elegilo desde tu equipo</u> · <span id={`${id}-ayuda`}>{ayuda}</span></small></span>
    </label>
  );
}
