import type { Detail } from '../../../../../../src/core/contracts/classrooms.ts';
import { learningCoverKey } from '../../../../../shared-ui/covers.ts';
import { COVER_COLORS } from '../../../../../shared-ui/subject-color.ts';
import { palabra } from '../../../../../shared-ui/rediseno/texto.ts';

/**
 * Color de la cabecera según la portada (AU-2: se deriva, no se guarda). Matemática, Arte y Literatura usan los de la
 * maqueta; Biología, Sociedad, Ciencia y General los eligió la parte 5c.1 dentro de la paleta. Las claves viejas pasan por
 * la misma equivalencia que la ilustración. La tabla vive en shared-ui/subject-color.ts, que también usa la hoja (DO-2).
 */
export const COLORES_PORTADA: Readonly<Record<string, string>> = COVER_COLORS;
export const TEXTO_OSCURO = '#202C3D';
export const TEXTO_CLARO = '#FFFFFF';

const luminancia = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
export const contraste = (a: string, b: string) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};
/** El extremo derecho del degradado: 82 % del color con negro, como `color-mix` en la hoja. */
export const colorOscurecido = (hex: string) =>
  `#${[1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.82).toString(16).padStart(2, '0')).join('')}`;

/** Fondo y texto de la cabecera: el texto que más contrasta con el color de la portada. */
export function colorAula(coverKey?: string) {
  const fondo = COLORES_PORTADA[learningCoverKey(coverKey)] ?? COLORES_PORTADA.general!;
  const texto = contraste(fondo, TEXTO_OSCURO) >= contraste(fondo, TEXTO_CLARO) ? TEXTO_OSCURO : TEXTO_CLARO;
  return { fondo, texto, oscuro: texto === TEXTO_CLARO };
}

export const colorTextura = (claro: boolean) => claro ? '#fff' : '#000';

export type Forma = { x: number; y: number; giro: number; tam: number; tipo: 0 | 1 | 2 | 3 | 4; opacidad: number; trazo: number };
/**
 * Formas sueltas del fondo, como `textura` de la maqueta: siempre las mismas para un aula (la semilla es su id) y más densas
 * hacia la derecha. Sobre un color claro son blancas (`colorTextura`) y se notan más; sobre uno oscuro, negras y suaves.
 */
export function texturaAula(id: string, claro: boolean): Forma[] {
  let semilla = [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) >>> 0;
  const azar = () => ((semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0) / 4294967296);
  return Array.from({ length: 54 }, () => {
    const x = Math.round(1000 * (1 - azar() ** 1.9)), y = Math.round(240 * azar()), tam = Math.round(7 + 20 * azar()), giro = Math.round(360 * azar());
    const tipo = Math.floor(5 * azar()) as Forma['tipo'];
    const opacidad = Number(((claro ? 0.14 : 0.07) + (claro ? 0.26 : 0.14) * azar() * (x > 480 ? 1 : 0.35)).toFixed(2));
    return { x, y, tam, giro, tipo, opacidad, trazo: Number((2 + 2 * azar()).toFixed(1)) };
  });
}

/** Las tres cifras de la cabecera. `pendientes` es lo que hoy calcula el aula: por corregir o por hacer. */
export function cifrasAula(room: Detail, pendientes?: number): { valor: string; texto: string }[] {
  const temas = room.units.flatMap(unit => unit.topics), dados = temas.filter(topic => topic.status === 'TAUGHT').length;
  const temasDados = { valor: `${dados} de ${temas.length}`, texto: 'temas dados' };
  const espera = pendientes === undefined ? '—' : String(pendientes);
  if (room.role === 'teacher') return [
    ...(room.studentCount === undefined ? [] : [{ valor: String(room.studentCount), texto: palabra(room.studentCount, 'estudiante', 'estudiantes') }]),
    temasDados,
    { valor: espera, texto: palabra(pendientes ?? 0, 'entrega por corregir', 'entregas por corregir') },
  ];
  return [
    { valor: room.teacher, texto: 'docente' },
    temasDados,
    { valor: espera, texto: palabra(pendientes ?? 0, 'actividad abierta', 'actividades abiertas') },
  ];
}
