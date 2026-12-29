import { readableLine } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import { readTeacherLessonPhase, teacherTextSections } from './teacher-planning-model.ts';

// Qué parte de un plan de clase puede leer el alumno, sin IA. Se trae sólo lo rotulado para el grupo:
// lo que no se reconoce queda afuera, porque el resto del plan tiene notas del docente y respuestas.

export const rotulo = /^\s*(?:[-*+]|\d+[.)])?\s*\*\*([^*]+?)(?::\s*\*\*|\*\*\s*:)\s*(.*)$/u;
export const delGrupo = /^(?:qué hacen?\b|trabajo (?:individual|en (?:parejas?|grupos?|equipos?))|consignas?\b|actividad (?:del?|para) (?:el |la |los |las )?(?:grupo|estudiantes?|alumnos?))/iu;
export const soloDocente = /\bdocentes?\b|\bprofesora?\b|\b(?:respuestas?|soluci[oó]n(?:es)?|resultados?) (?:esperad|correct)/iu;

const textoSimple = (texto: string) => readableLine(texto).replace(/\s+/gu, ' ').trim();
/** Las aclaraciones entre paréntesis suelen traer la respuesta. Las cuentas, como 3 (x + 2), se conservan. */
export function sinAclaraciones(texto: string): string {
  return texto.replace(/\s*\(([^()]*)\)/gu, (entero, dentro: string) => ((dentro.match(/\p{L}{3,}/gu)?.length ?? 0) >= 3 ? '' : entero));
}
function lineaDelAlumno(linea: string): string {
  const [, marca = '', texto = ''] = /^\s*(?:([-*+]|\d+[.)])\s+)?(.*)$/u.exec(linea)!;
  const limpio = sinAclaraciones(textoSimple(texto)).split(/(?<=[.!?])\s+(?=[\p{Lu}¿¡«"])/u).filter(oracion => !soloDocente.test(oracion)).join(' ').trim();
  if (!limpio) return '';
  return /^\d/u.test(marca) ? `${marca} ${limpio}` : marca ? `• ${limpio}` : limpio;
}

export function esPlanDeClase(markdown: string, purpose?: string): boolean {
  return purpose === 'PLAN' || teacherTextSections(markdown).some(({ heading }) => !!heading && !!readTeacherLessonPhase(heading));
}

/** Lo que hace el grupo en cada momento, en texto simple. Vacío si el plan no lo rotula. */
export function consignaDelPlan(markdown: string): string {
  const momentos: string[] = [];
  for (const { heading, body } of teacherTextSections(markdown)) {
    const momento = heading && readTeacherLessonPhase(heading);
    if (!momento) continue;
    const lineas: string[] = [];
    let sirve = false;
    for (const linea of body.split('\n')) {
      const marcado = rotulo.exec(linea);
      if (marcado) sirve = delGrupo.test(marcado[1]!) && !soloDocente.test(marcado[1]!);
      const limpia = sirve ? lineaDelAlumno(marcado ? marcado[2]! : linea) : '';
      if (limpia && !/^[-—]{3,}$/u.test(limpia)) lineas.push(limpia);
    }
    if (lineas.length) momentos.push([momento.title, ...lineas].join('\n'));
  }
  return momentos.join('\n\n');
}

const maximoObjetivo = 1400;
/** El objetivo escrito en el recurso, con título propio o como «**Objetivo:** …». Vacío si no está o no entra en el campo. */
export function objetivoDelRecurso(markdown: string): string {
  const secciones = teacherTextSections(markdown);
  const propia = secciones.find(({ heading }) => /^objetivos?\b/iu.test(textoSimple(heading)))?.body;
  const enLinea = secciones.flatMap(({ body }) => body.split('\n')).map(linea => rotulo.exec(linea)).find(marcado => marcado && /^objetivos?\b/iu.test(marcado[1]!))?.[2];
  const objetivo = (propia || enLinea || '').split('\n').filter(linea => !/^\s*-{3,}\s*$/u.test(linea)).map(linea => textoSimple(linea)).filter(Boolean).join('\n');
  return [...objetivo].length <= maximoObjetivo ? objetivo : '';
}
