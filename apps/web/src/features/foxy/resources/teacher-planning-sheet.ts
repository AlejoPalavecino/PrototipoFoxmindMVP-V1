import type { FoxMindSheetBlock, FoxMindSheetDocument, FoxMindSheetSection } from '../../../../../shared-ui/foxmind-pdf';
import { readTeacherLessonPhase, readTeacherLessonTime, readTeacherRubric, teacherTextSections } from './teacher-planning-model';

// Corte 10, parte 10c (REQ-003, DO-8): el plan de clase y la rúbrica se descargan en la hoja FoxMind.
// Se arma desde el Markdown guardado (DO-5), sin IA. Si la rúbrica no se puede leer como tabla, se conserva la plantilla anterior (DO-9).

const listItem = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/u;

/** Párrafos y listas de un cuerpo en Markdown; los subtítulos internos quedan como texto destacado. */
export function teacherSheetBlocks(body: string): FoxMindSheetBlock[] {
  const blocks: FoxMindSheetBlock[] = [];
  for (const chunk of body.split(/\n\s*\n/u).map(part => part.trim()).filter(Boolean)) {
    const lines = chunk.split('\n').map(line => line.trim()).filter(Boolean);
    let paragraph: string[] = [], items: string[] = [], ordered = false;
    const flush = () => {
      if (paragraph.length) blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
      if (items.length === 1) blocks.push({ type: 'paragraph', text: items[0]! });
      else if (items.length) blocks.push({ type: 'list', ordered, items });
      paragraph = []; items = [];
    };
    for (const line of lines) {
      const item = listItem.exec(line);
      if (item) {
        if (paragraph.length) flush();
        if (!items.length) ordered = /^\d/u.test(line);
        items.push(item[1]!.trim());
      } else {
        if (items.length) flush();
        paragraph.push(line.replace(/^#{1,6}\s+/u, ''));
      }
    }
    flush();
  }
  return blocks;
}

const base = (title: string): Omit<FoxMindSheetDocument, 'sections' | 'facts'> => ({ title, dek: '', objectives: [], checks: [], sources: [] });

export function teacherLessonSheet(title: string, markdown: string): FoxMindSheetDocument | undefined {
  const parts = teacherTextSections(markdown);
  if (!parts.some(part => part.heading)) return;
  const time = readTeacherLessonTime(markdown);
  const sections: FoxMindSheetSection[] = [];
  const intro = parts[0]!.heading ? '' : parts[0]!.body;
  if (intro) sections.push({ heading: '', notes: [], blocks: teacherSheetBlocks(intro) });
  if (time) sections.push({ heading: 'Momentos y tiempos', notes: [], blocks: [{ type: 'table', columns: ['Momento', 'Minutos'], widths: [4, 1],
    rows: [...time.segments.map(segment => [segment.label, `${segment.minutes} min`]), ['**Total**', `**${time.total} min**`]] }] });
  for (const part of parts) {
    if (!part.heading) continue;
    const phase = readTeacherLessonPhase(part.heading);
    sections.push({ heading: phase?.title ?? part.heading, ...(phase ? { aside: phase.minutes } : {}), notes: [], blocks: teacherSheetBlocks(part.body) });
  }
  return { ...base(title), sections,
    facts: time ? [['Duración', `${time.total} min`], ['Momentos', String(time.segments.length)]] : [['Secciones', String(parts.filter(part => part.heading).length)]] };
}

export function teacherRubricSheet(title: string, markdown: string): FoxMindSheetDocument | undefined {
  const rubric = readTeacherRubric(markdown);
  if (!rubric?.criteria.length) return;
  const sections: FoxMindSheetSection[] = teacherTextSections(rubric.introduction)
    .filter(part => part.heading || part.body)
    .map(part => ({ heading: part.heading, notes: [], blocks: teacherSheetBlocks(part.body) }));
  const labels = rubric.criteria[0]!.levels.map(level => level.label);
  const same = rubric.criteria.every(criterion => criterion.levels.length === labels.length
    && criterion.levels.every((level, at) => level.label.toLocaleLowerCase('es') === labels[at]!.toLocaleLowerCase('es')));
  // Con los mismos niveles en todos los criterios, una fila por criterio; si no, una fila por nivel.
  const table: FoxMindSheetBlock = same
    ? { type: 'table', columns: ['Criterio', ...labels], widths: [1.15, ...labels.map(() => 1.6)],
      rows: rubric.criteria.map(criterion => [criterion.title, ...criterion.levels.map(level => level.description)]) }
    : { type: 'table', columns: ['Criterio', 'Nivel', 'Descripción'], widths: [1.2, 1, 3],
      rows: rubric.criteria.flatMap(criterion => criterion.levels.map((level, at) => [at ? '' : criterion.title, level.label, level.description])) };
  sections.push({ heading: 'Criterios y niveles', notes: [], blocks: [table] });
  const levels = new Set(rubric.criteria.flatMap(criterion => criterion.levels.map(level => level.label.toLocaleLowerCase('es')))).size;
  return { ...base(title), sections, facts: [['Criterios', String(rubric.criteria.length)], ['Niveles', String(same ? labels.length : levels)]] };
}

/** La hoja del recurso docente según su propósito, o nada si se conserva la plantilla anterior. */
export function teacherPlanningSheet(purpose: string | undefined, title: string, markdown: string): FoxMindSheetDocument | undefined {
  if (purpose === 'RUBRIC') return teacherRubricSheet(title, markdown);
  // La tarjeta del chat trae el propósito del turno (LESSON_PLAN); el editor, el suyo (PLAN).
  if (purpose === 'PLAN' || purpose === 'LESSON_PLAN') return teacherLessonSheet(title, markdown);
  return;
}
