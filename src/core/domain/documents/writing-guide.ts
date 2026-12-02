import { foxMindInlineRuns, type FoxMindDocument } from './foxmind-document.ts';

/**
 * Control de la guía de redacción FoxMind (propuesta, sección 6). Detecta frases
 * de relleno y marcas de texto «hecho con IA». Devuelve hallazgos con su ruta para
 * pedir una corrección o rechazar; no reescribe el contenido. Las tríadas de
 * adjetivos quedan sólo en las instrucciones: detectarlas por sufijo da demasiados
 * falsos positivos en español.
 */
export type WritingIssueCode =
  | 'GREETING' | 'ANNOUNCEMENT' | 'CLOSING' | 'EMOJI' | 'LABEL_HEADING'
  | 'TOO_MANY_TERMS' | 'CHAINED_DASHES' | 'SELF_REFERENCE';
export type WritingIssue = { code: WritingIssueCode; path: string; excerpt: string };

const greeting = /^(?:¡\s*)?(?:claro|por supuesto|excelente pregunta|buena pregunta|hola|perfecto|genial|¡?qué buena)\b/iu;
const announcement = /^(?:a continuación|en este (?:apunte|documento|material|texto)|vamos a (?:ver|repasar|explorar|analizar)|te (?:presento|comparto|dejo)|aquí (?:tenés|tienes|está|te dejo))\b/iu;
const closing = /^(?:en conclusión|en resumen|para (?:concluir|finalizar|terminar|resumir)|como (?:hemos|vimos) visto|espero que|no dudes en|si tenés (?:más )?(?:dudas|preguntas)|¡?(?:mucha|buena) suerte|¡?éxitos)\b/iu;
const selfReference = /\b(?:como (?:modelo|ia|inteligencia artificial)|soy (?:una|un) (?:ia|asistente))\b/iu;
const emoji = /\p{Extended_Pictographic}/u;
const labelHeading = /^(?:introducci[oó]n|desarrollo|conclusi[oó]n(?:es)?|resumen|cierre|consideraciones finales|ideas principales|contenido)$/iu;

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?…])\s+|\n+/u).map(value => value.replace(/^[«"“*_\s]+/u, '').trim()).filter(Boolean);
}

function checkProse(text: string, path: string, issues: WritingIssue[], { terms = true } = {}) {
  const parts = sentences(text);
  const first = parts[0] ?? '';
  const last = parts.at(-1) ?? '';
  if (greeting.test(first)) issues.push({ code: 'GREETING', path, excerpt: first.slice(0, 80) });
  for (const sentence of parts) {
    if (announcement.test(sentence)) issues.push({ code: 'ANNOUNCEMENT', path, excerpt: sentence.slice(0, 80) });
    if (selfReference.test(sentence)) issues.push({ code: 'SELF_REFERENCE', path, excerpt: sentence.slice(0, 80) });
  }
  if (closing.test(last) || (parts.length > 1 && closing.test(parts.at(-2)!))) issues.push({ code: 'CLOSING', path, excerpt: last.slice(0, 80) });
  if (emoji.test(text)) issues.push({ code: 'EMOJI', path, excerpt: text.match(emoji)![0] });
  if (/—[^—\n]{1,60}—[^—\n]{1,60}—/u.test(text) || /(?:\s—\s.*){3,}/u.test(text)) issues.push({ code: 'CHAINED_DASHES', path, excerpt: text.slice(0, 80) });
  if (terms) {
    for (const paragraph of text.split(/\n{2,}/u)) {
      if (foxMindInlineRuns(paragraph).filter(run => run.style === 'term').length > 1) issues.push({ code: 'TOO_MANY_TERMS', path, excerpt: paragraph.slice(0, 80) });
    }
  }
}

export function foxMindWritingIssues(document: FoxMindDocument): WritingIssue[] {
  const issues: WritingIssue[] = [];
  if (labelHeading.test(document.title.trim())) issues.push({ code: 'LABEL_HEADING', path: 'title', excerpt: document.title });
  checkProse(document.dek, 'dek', issues);
  document.sections.forEach((section, index) => {
    const path = `sections[${index}]`;
    if (labelHeading.test(section.heading.replace(/[.:]$/u, '').trim())) issues.push({ code: 'LABEL_HEADING', path: `${path}.heading`, excerpt: section.heading });
    if (emoji.test(section.heading)) issues.push({ code: 'EMOJI', path: `${path}.heading`, excerpt: section.heading });
    section.blocks.forEach((block, at) => {
      const blockPath = `${path}.blocks[${at}]`;
      if (block.type === 'list') block.items.forEach((item, i) => checkProse(item, `${blockPath}.items[${i}]`, issues));
      else if (block.type === 'check') { checkProse(block.question, `${blockPath}.question`, issues); checkProse(block.answer, `${blockPath}.answer`, issues); }
      else checkProse(block.text, `${blockPath}.text`, issues);
    });
  });
  document.checks.forEach((check, index) => checkProse(`${check.question}\n${check.answer}`, `checks[${index}]`, issues, { terms: false }));
  return issues;
}

export const writingIssueMessages: Readonly<Record<WritingIssueCode, string>> = {
  GREETING: 'Empieza con un saludo o una muletilla.',
  ANNOUNCEMENT: 'Anuncia lo que va a hacer en lugar de hacerlo.',
  CLOSING: 'Cierra con un resumen o una despedida genérica.',
  EMOJI: 'Usa emojis.',
  LABEL_HEADING: 'Usa un rótulo («Introducción», «Conclusión») en lugar de un título que afirma algo.',
  TOO_MANY_TERMS: 'Marca más de un término en negrita en el mismo párrafo.',
  CHAINED_DASHES: 'Encadena rayas.',
  SELF_REFERENCE: 'Habla de sí mismo como IA.',
};

/** Texto breve para pedirle al proveedor que corrija la forma, sin repetir el contenido. */
export function writingCorrectionRequest(issues: readonly WritingIssue[]): string {
  const unique = [...new Map(issues.map(issue => [`${issue.code}:${issue.path}`, issue])).values()].slice(0, 12);
  return ['Corregí la forma sin cambiar el contenido ni las fuentes:', ...unique.map(issue => `- ${issue.path}: ${writingIssueMessages[issue.code]}`)].join('\n');
}
