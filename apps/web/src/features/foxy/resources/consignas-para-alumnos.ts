import { readableLine, readableText } from '../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { FoxyVentanaId } from '../tools/foxy-ventanas.ts';
import { consignaDelPlan, sinAclaraciones, soloDocente } from './plan-para-alumnos.ts';
import { readTeacherRubric, teacherTextSections } from './teacher-planning-model.ts';

// Lo que una creación de Foxy lleva al aula, sin IA: las consignas sueltas para poder ordenarlas y corregirlas, y los criterios.
// Sólo se trae lo escrito para el alumno. Lo que no se reconoce queda afuera y se escribe a mano.

export type TextoConsigna = { t: string; d: string };
export type ParaAlumnos = { intro: string; items: TextoConsigna[] };
export type ParteParaAlumnos = ParaAlumnos & { id: string; nombre: string; desc: string };
export type CriterioPeso = { name: string; description: string; weight: number };

/** Títulos y rótulos que son del docente: ahí termina lo que puede leer el alumno. */
const delDocente = new RegExp('^(?:s[oó]lo para (?:el |la )?docente|para (?:el |la |tu )?(?:docente|profe)|notas? (?:del?|para)|respuestas?\\b|soluci[oó]n'
  + '|clave de|correcci[oó]n|r[uú]brica|criterios?\\b|dificultad(?:es)? (?:probable|posible)|ajustes?\\b|puesta en com[uú]n'
  + '|errores? (?:probable|frecuente|com[uú]n)|materiales necesarios)', 'iu');
const datos = /^(?:duraci[oó]n|dificultad|tema|unidad|nombre|fecha|curso|modalidad|objetivos?)\b/iu;
const numero = /^(?:#{1,6}\s+)?(\*\*)?\s*(?:(?:consigna|pregunta|actividad|ejercicio)\s+)?(\d{1,2})\s*[.):]\s*(.*)$/iu;
/** La respuesta pegada debajo de una consigna: se saltea hasta la consigna siguiente, sin cortar las que faltan. */
const respuestaSuelta = /^respuesta(?:\s+(?:correcta|esperada))?\s*:\s*\S/iu;
/** «### Consigna 2», con el texto recién en la línea siguiente. */
const soloNumero = /^(?:#{1,6}\s+)?(?:\*\*)?\s*(?:consigna|pregunta|actividad|ejercicio)\s+\d{1,2}\s*[.):]?\s*(?:\*\*)?\s*[.):]?\s*$/iu;
const espacioPedido = /^espacio para (?:responder|escribir|resolver|dibujar)/iu;
/** Una fila de tabla como renglón. Una consigna es texto: van sus casillas escritas; las vacías las completa el alumno. */
function filaDeTabla(cruda: string): string | null {
  const celdas = /^\s*\|(.+)\|\s*$/u.exec(cruda)?.[1]?.split('|').map(celda => celda.trim());
  if (!celdas) return null;
  const escritas = celdas.filter(Boolean);
  return escritas.every(celda => /^:?-{2,}:?$/u.test(celda)) ? '' : `- ${escritas.join(' · ')}`;
}
const linea = (texto: string) => readableLine(texto).replace(/\s+/gu, ' ').trim();
const sinMinutos = (texto: string) => texto.replace(/\s*\(\s*\d+\s*(?:min\.?|minutos)\s*\)/giu, '').replace(/[\s:.]+$/u, '').trim();
const soloRayas = (texto: string) => /^[\s_.…\-–—]*$/u.test(texto);
/** Lo que una línea le dice al alumno: sin la respuesta que a veces viene pegada al final. */
const visible = (texto: string) => linea(sinAclaraciones(texto)).replace(/\s*(?:→\s*)?(?:respuestas?|soluci[oó]n)(?:\s+(?:correcta|esperada)s?)?\s*:.*$/iu, '').trim();

function tituloYTexto(resto: string, negrita: boolean, titulo: boolean): TextoConsigna {
  if (titulo) return { t: sinMinutos(linea(resto)), d: '' };
  const partes = (negrita ? /^(.+?)\*\*\s*[:.]?\s*(.*)$/u : /^\*\*(.+?)\*\*\s*[:.]?\s*(.*)$/u).exec(resto);
  return partes ? { t: sinMinutos(linea(partes[1]!)), d: visible(partes[2]!) } : { t: '', d: visible(resto) };
}

/** Separa un texto en su indicación general y sus consignas numeradas. */
export function leerConsignas(markdown: string): ParaAlumnos {
  const intro: string[] = [], items: TextoConsigna[] = [];
  let salteando = false;
  for (const original of markdown.replace(/\r\n?/gu, '\n').split('\n')) {
    if (soloNumero.test(original)) { salteando = false; items.push({ t: '', d: '' }); continue; }
    const cruda = (filaDeTabla(original) ?? original).replace(/\s*_{6,}\s*$/u, '');
    const limpia = linea(cruda.replace(/^\s*(?:[-*+]|#{1,6})\s+/u, ''));
    if (!limpia || soloRayas(limpia) || espacioPedido.test(limpia)) continue;
    const alMargen = !/^\s/u.test(cruda), nueva = alMargen ? numero.exec(cruda) : null;
    if (nueva && !delDocente.test(linea(nueva[3]!))) { salteando = false; items.push(tituloYTexto(nueva[3]!, !!nueva[1], cruda.startsWith('#'))); continue; }
    if (items.length && !cruda.startsWith('#') && respuestaSuelta.test(limpia)) { salteando = true; continue; }
    if (delDocente.test(limpia)) { if (alMargen || nueva) break; continue; }
    if (salteando || soloDocente.test(limpia)) continue;
    const texto = visible(cruda.replace(/^\s*(?:[-*+]|#{1,6})\s+/u, ''));
    if (!texto || soloRayas(texto)) continue;
    const vineta = /^\s*[-*+]\s/u.test(cruda) ? `• ${texto}` : texto, ultima = items.at(-1);
    if (ultima) ultima.d = [ultima.d, vineta].filter(Boolean).join('\n');
    else if (!cruda.startsWith('#') && !datos.test(limpia)) intro.push(vineta);
  }
  return { intro: intro.join('\n'), items: items.map(({ t, d }) => (d ? { t, d } : { t: '', d: t })).filter(({ d }) => d) };
}

/** El texto de una sección con las que cuelgan de ella. */
function seccion(markdown: string, titulo: RegExp): string | null {
  const todas = teacherTextSections(markdown), desde = todas.findIndex(({ heading }) => !!heading && titulo.test(linea(heading)));
  if (desde < 0) return null;
  const hasta = todas.findIndex(({ depth }, i) => i > desde && depth <= todas[desde]!.depth);
  return todas.slice(desde, hasta < 0 ? undefined : hasta).map(({ heading, body, depth }, i) => (i ? `${'#'.repeat(depth)} ${heading}\n${body}` : body)).join('\n');
}

function deActividad(markdown: string): ParaAlumnos {
  const propia = seccion(markdown, /^(?:consignas?|qu[eé] (?:ten[eé]s|tienen) que hacer|actividad(?:es)?$|ejercicios?|pasos?\b)/iu);
  const leida = propia ? leerConsignas(propia) : null;
  if (leida?.items.length) return leida;
  // Sin una sección propia: la que tenga más consignas numeradas.
  const mejor = teacherTextSections(markdown).filter(({ heading }) => !heading || !delDocente.test(linea(heading)))
    .map(({ body }) => leerConsignas(body)).reduce<ParaAlumnos>((a, b) => (b.items.length > a.items.length ? b : a), { intro: '', items: [] });
  if (mejor.items.length) return mejor;
  const corte = markdown.split('\n').findIndex(cruda => delDocente.test(linea(cruda.replace(/^#{1,6}\s+/u, ''))));
  const texto = readableText(corte < 0 ? markdown : markdown.split('\n').slice(0, corte).join('\n')).trim();
  return { intro: '', items: texto ? [{ t: '', d: texto }] : [] };
}

const cuantas = (n: number) => `${n} ${n === 1 ? 'consigna' : 'consignas'}`;
const piezas = {
  PLAN: [['ficha', /^ficha\b/iu, 'La ficha del alumno'], ['ticket', /^ticket\b/iu, 'El ticket de salida']],
  MATERIALS: [['ficha', /\bficha\b/iu, 'La ficha del alumno'], ['ticket', /\bticket\b/iu, 'El ticket de salida']],
  ADAPT: [['guiada', /\bguiad[ao]\b/iu, 'Más guiada'], ['estandar', /\best[aá]ndar\b/iu, 'Estándar'], ['desafio', /\bdesaf[ií]o\b/iu, 'Con desafío']],
} as const;

/** Qué se puede llevar de cada creación. Vacío cuando no trae nada escrito para el alumno. */
export function partesParaAlumnos(markdown: string, herramienta: FoxyVentanaId | null): ParteParaAlumnos[] {
  if (herramienta === 'NOTE' || herramienta === 'RUBRIC' || herramienta === 'QUIZ') return [];
  const partes: ParteParaAlumnos[] = [];
  if (herramienta === 'PLAN') {
    const items = consignaDelPlan(markdown).split('\n\n').filter(Boolean).map(momento => { const [t = '', ...resto] = momento.split('\n'); return { t, d: resto.join('\n') }; }).filter(({ d }) => d);
    if (items.length) partes.push({ id: 'clase', nombre: 'El trabajo de la clase', desc: 'Lo que hace el grupo en cada momento', intro: '', items });
  }
  if (herramienta === 'PLAN' || herramienta === 'MATERIALS' || herramienta === 'ADAPT') {
    for (const [id, titulo, nombre] of piezas[herramienta]) {
      const texto = seccion(markdown, titulo), leida = texto === null ? null : leerConsignas(texto);
      if (leida?.items.length) partes.push({ id, nombre, desc: cuantas(leida.items.length), ...leida });
    }
    return partes;
  }
  const leida = deActividad(markdown);
  return leida.items.length ? [{ id: 'todo', nombre: 'Actividad', desc: cuantas(leida.items.length), ...leida }] : [];
}

/** Reparte 100 % en partes iguales; lo que sobra va a los primeros. */
export function repartirIgual<T extends { weight: number }>(criterios: readonly T[]): T[] {
  const n = criterios.length, base = Math.floor(100 / n);
  return criterios.map((criterio, i) => ({ ...criterio, weight: base + (i < 100 - base * n ? 1 : 0) }));
}
const pesoEscrito = /\(?\s*(\d{1,3})\s*%\s*\)?/u;
function conPesos(crudos: readonly { name: string; description: string }[]): CriterioPeso[] {
  const vistos = new Set<string>();
  const criterios = crudos.map(({ name, description }) => {
    const limpio = linea(name).replace(/^(?:criterio\s*)?\d+\s*[.):]\s*/iu, '');
    return { name: [...sinMinutos(limpio.replace(pesoEscrito, ''))].slice(0, 120).join('').trim(), description: [...readableText(description).trim()].slice(0, 1000).join(''),
      weight: Number(pesoEscrito.exec(limpio)?.[1] ?? 0) };
  }).filter(({ name }) => { const clave = name.toLocaleLowerCase('es'); if (!name || vistos.has(clave)) return false; vistos.add(clave); return true; }).slice(0, 12);
  return criterios.length && (criterios.some(({ weight }) => !weight) || criterios.reduce((suma, { weight }) => suma + weight, 0) !== 100) ? repartirIgual(criterios) : criterios;
}

/** Los criterios de una rúbrica o de la sección de criterios de una actividad; si no hay, tres para empezar. */
export function criteriosDelRecurso(markdown: string, herramienta: FoxyVentanaId | null): CriterioPeso[] {
  if (herramienta === 'RUBRIC') {
    const rubrica = readTeacherRubric(markdown);
    const leidos = conPesos((rubrica?.criteria ?? []).map(({ title, levels }) => ({ name: title, description: levels.map(({ label, description }) => `${label}: ${description}`).join('\n') })));
    if (leidos.length) return leidos;
  }
  const texto = herramienta === 'ACTIVITY' ? seccion(markdown, /r[uú]brica|criterios/iu) ?? '' : '';
  const filas = texto.split('\n').flatMap(cruda => {
    const celdas = /^\s*\|(.+)\|\s*$/u.exec(cruda)?.[1]?.split('|').map(celda => celda.trim());
    if (celdas) return /^[:\-\s]+$/u.test(celdas[0]!) || /^criterios?$/iu.test(linea(celdas[0]!)) ? [] : [{ name: celdas[0]!, description: '' }];
    const rotulada = /^\s*(?:[-*+]|\d+[.)])\s+\*\*(.+?)\*\*\s*:?\s*(.*)$/u.exec(cruda);
    return rotulada ? [{ name: `${rotulada[1]!.replace(/:\s*$/u, '')}${pesoEscrito.test(rotulada[1]!) ? '' : ` ${pesoEscrito.exec(rotulada[2]!)?.[0] ?? ''}`}`,
      description: rotulada[2]!.replace(pesoEscrito, '').replace(/^[\s:.–—-]+/u, '') }] : [];
  });
  const leidos = conPesos(filas);
  return leidos.length >= 2 ? leidos : repartirIgual(['Comprende el tema', 'Resuelve lo que se pide', 'Explica cómo lo pensó'].map(name => ({ name, description: '', weight: 0 })));
}

/** La consigna como la guarda la actividad: un solo texto, numerado y sin símbolos. */
export function textoDeConsignas({ intro, items }: ParaAlumnos): string {
  const una = ({ t, d }: TextoConsigna) => [t.trim(), d.trim()].filter(Boolean).join('\n');
  const cuerpo = items.length === 1 ? una(items[0]!) : items.map((item, i) => `${i + 1}. ${una(item)}`).join('\n\n');
  return [intro.trim(), cuerpo].filter(Boolean).join('\n\n');
}
