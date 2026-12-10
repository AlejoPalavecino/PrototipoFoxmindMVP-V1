import { rgb } from 'pdf-lib';
import type { FoxMindBlock, FoxMindDocument, FoxMindSection } from '../../src/core/domain/documents/foxmind-document.ts';

// Geometría de la hoja FoxMind (A4, en puntos) y la hoja armada desde otros recursos (corte 10).

/**
 * Tabla de la hoja (corte 10, parte 10c): la rúbrica y los momentos del plan. Vive sólo en el PDF,
 * fuera del formato que devuelve la IA. Una fila no se parte entre hojas y la cabecera se repite.
 */
export type FoxMindSheetTable = { type: 'table'; columns: string[]; rows: string[][]; widths?: number[] };
export type FoxMindSheetBlock = FoxMindBlock | FoxMindSheetTable;
export type FoxMindSheetSection = Omit<FoxMindSection, 'blocks'> & { blocks: FoxMindSheetBlock[]; /** Junto al título, p. ej. los minutos de un momento. */ aside?: string };
/** Un documento FoxMind o una hoja armada desde otro recurso; `facts` reemplaza «Lectura» en la fila de datos. */
export type FoxMindSheetDocument = Omit<FoxMindDocument, 'sections'> & { sections: FoxMindSheetSection[]; facts?: [string, string][] };

export const pageWidth = 595.28;
export const pageHeight = 841.89;
export const left = 62;
export const right = 62;
export const contentWidth = pageWidth - left - right;
export const top = 74;
export const bottom = 70;

export const bandHeight = 48; // 17 mm, la franja de la maqueta
export const marginColumn = 150; // columna de notas al margen, con su separación
export const noteWidth = 130;
/** Curvas de nivel de la franja (maqueta, viewBox 400×120): se dibujan en blanco, tenues. */
export const bandTopoPaths = [
  'M180 130c20-50 70-40 90-70s60-50 140-40', 'M210 130c18-36 60-32 82-58s52-40 118-32', 'M244 130c14-24 46-24 66-44s46-30 100-24',
  'M282 130c10-14 30-16 46-28s40-20 82-16', 'M324 130c8-8 18-8 30-14s28-10 56-8',
];

export const substitutes: Readonly<Record<string, string>> = { ' ': ' ', ' ': ' ', ' ': ' ', '‑': '-', '→': '->', '←': '<-', '­': '' };

export function color(value: string) {
  const channels = [1, 3, 5].map(index => Number.parseInt(value.slice(index, index + 2), 16) / 255);
  return rgb(channels[0]!, channels[1]!, channels[2]!);
}
