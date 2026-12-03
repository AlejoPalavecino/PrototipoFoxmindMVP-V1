import { foxMindDocumentInstructions, foxMindFormatLabels } from '../documents/foxmind-document.ts';

/**
 * F3: material teórico del docente en el formato FoxMind. El formulario «Preparar un apunte» antepone una línea con el formato;
 * un pedido sin esa línea (anterior a F3 o escrito en el chat) sigue devolviendo Markdown libre, así que su respuesta no cambia.
 */
export const teacherMaterialFormats = ['apunte', 'guia-teorica', 'guia-lectura', 'ficha'] as const;
export type TeacherMaterialFormat = typeof teacherMaterialFormats[number];

/** Lo que dice el formulario y la línea del pedido. */
export const teacherMaterialLabels: Readonly<Record<TeacherMaterialFormat, string>> = {
  apunte: 'Apunte', 'guia-teorica': 'Material teórico por secciones', 'guia-lectura': 'Guía de lectura', ficha: 'Ficha',
};
/** La etiqueta de la cabecera del documento, la misma que usa Mi Estudio. */
export const teacherMaterialKindLabel = (format: TeacherMaterialFormat) => foxMindFormatLabels[format];

const linePrefix = 'Formato del material: ';
const formatLine = new RegExp(`^${linePrefix}(${teacherMaterialFormats.map(format => teacherMaterialLabels[format].toLocaleLowerCase('es')).join('|')})\\.(?:\\n|$)`, 'u');

export function foxyMaterialRequest(format: TeacherMaterialFormat, brief: string) {
  return `${linePrefix}${teacherMaterialLabels[format].toLocaleLowerCase('es')}.\n${brief}`;
}

export function foxyMaterialFormat(message: string): TeacherMaterialFormat | null {
  const match = formatLine.exec(message);
  return match ? teacherMaterialFormats.find(format => teacherMaterialLabels[format].toLocaleLowerCase('es') === match[1]) ?? null : null;
}

export function foxyMaterialBrief(message: string) {
  return message.replace(formatLine, '').trim();
}

const formatInstructions: Readonly<Record<TeacherMaterialFormat, string>> = {
  apunte: 'Formato apunte: una explicación continua del tema en dos a cuatro secciones, con al menos una idea clave y ejemplos situados en el curso.',
  'guia-teorica': 'Formato material teórico por secciones: de cuatro a ocho secciones que avanzan de lo básico a lo complejo. Cada sección tiene su idea clave, define los términos nuevos con definition y cierra con un bloque check.',
  'guia-lectura': 'Formato guía de lectura: acompaña la lectura de la fuente que indica el docente. Primero una sección para antes de leer, con el propósito y los conceptos previos. Después una sección por cada parte de la fuente, con bloques check y un bloque source con la cita exacta. Al final, una sección para después de leer con un bloque connection.',
  ficha: 'Formato ficha: una síntesis breve para repasar. Dos o tres secciones con definiciones, una lista de puntos esenciales y bloques warning para los errores frecuentes. Sin párrafos largos.',
};

/** Instrucciones del documento para el proveedor; el contenido y las fuentes los fija la instrucción del apunte docente. */
export function foxyMaterialInstruction(format: TeacherMaterialFormat) {
  return [
    'Este pedido usa el formato FoxMind. Completá document con el documento y dejá markdown vacío. En INSUFFICIENT_CONTENT, document es null.',
    'El documento es para los estudiantes del docente: respetá el registro, el nivel y la profundidad que pide.',
    formatInstructions[format],
    foxMindDocumentInstructions,
  ].join('\n');
}
