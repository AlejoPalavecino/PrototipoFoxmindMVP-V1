import type { ActivitySummary, GradingMode } from '../../../../../../../src/core/contracts/activities.ts';
import type { CriterioPeso, Detail, FoxyVentanaId, ParteParaAlumnos, TextoConsigna } from '../../../../features/foxy/index.ts';
import { criteriosDelRecurso, objetivoDelRecurso, partesParaAlumnos, textoDeConsignas } from '../../../../features/foxy/index.ts';
import { readableLine } from '../../../../../../../src/core/domain/documents/resource-markdown.ts';
import type { ActivityContent } from './llevar-envio.ts';
import type { FoxyQuiz } from '../../../../../../../src/core/domain/foxy/foxy-quiz.ts';

export type Destino = 'act' | 'mat';
export type Correccion = 'rubrica' | 'nota' | 'sin';
export const modoDe: Readonly<Record<Correccion, GradingMode>> = { rubrica: 'RUBRIC', nota: 'GRADE', sin: 'UNGRADED' };
export type ConsignaEditable = TextoConsigna & { id: number };
/** Lo que se lleva: cada parte guarda su propio texto, así cambiar de idea no borra lo escrito. */
export type Texto = { escrito: boolean; titulo: string; objetivo: string; intro: string; items: ConsignaEditable[] };
export type AulaCargada = { detalle: Detail; entregas: { fecha: string; titulo: string }[] };
export type Llevar = {
  parte: number; destino: Destino; pieza: string; aulas: string[]; temas: Record<string, string[]>; abre: { id: string; que: 'tema' | 'fecha' } | null;
  fecha: string; modo: '7' | '14' | 'otro' | 'sin'; fechas: Record<string, string>; corr: Correccion; criterios: CriterioPeso[];
  textos: Record<string, Texto>; tituloMaterial: string; mira: string; confirma: boolean;
};
export type Creacion = { id: string; revision: string; titulo: string; markdown: string; herramienta: FoxyVentanaId | null; quiz: FoxyQuiz | null };

const dosCifras = (n: number) => String(n).padStart(2, '0');
export const isoDe = (fecha: Date) => `${fecha.getFullYear()}-${dosCifras(fecha.getMonth() + 1)}-${dosCifras(fecha.getDate())}`;
export const isoEn = (dias: number, hoy = new Date()) => isoDe(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + dias));
const dia = (iso: string) => new Date(`${iso}T12:00`);
export const fechaLarga = (iso: string) => dia(iso).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
export const fechaCorta = (iso: string) => (iso ? dia(iso).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/gu, '') : 'Sin fecha');
/** Los días de un mes, con los huecos del principio (la semana empieza el lunes). */
export function mesDe(mes: string) {
  const [anio, numero] = mes.split('-').map(Number) as [number, number], cuantos = new Date(anio, numero, 0).getDate();
  return { hueco: (new Date(anio, numero - 1, 1).getDay() + 6) % 7, dias: Array.from({ length: cuantos }, (_, i) => `${mes}-${dosCifras(i + 1)}`),
    nombre: new Date(anio, numero - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }) };
}
export const otroMes = (mes: string, paso: number) => { const [anio, numero] = mes.split('-').map(Number) as [number, number]; return isoDe(new Date(anio, numero - 1 + paso, 1)).slice(0, 7); };
/** Las entregas que el aula ya tiene, por día, para no juntarlas sin darse cuenta. */
export const entregasDe = (actividades: readonly ActivitySummary[]) => actividades.filter(item => item.status === 'PUBLISHED' && item.deadlineAt)
  .map(item => ({ fecha: isoDe(new Date(item.deadlineAt!)), titulo: item.title ?? 'otra actividad' }));

let siguiente = 1;
export const consignaNueva = (texto: TextoConsigna = { t: '', d: '' }): ConsignaEditable => ({ ...texto, id: siguiente++ });
const rotulo = new RegExp('^(?:plan(?: de clase)?|propuesta(?: de actividad)?|actividad(?: de aula| para el aula)?|actividades de aprendizaje|materiales(?: (?:para la|de) clase)?'
  + '|r[uú]brica(?: de evaluaci[oó]n)?|quiz(?: interactivo)?)\\s*:\\s*', 'iu');
/** Un plan se llama «Plan de clase: Exposición»; los alumnos ven el tema. */
export const tituloParaAlumnos = (titulo: string) => readableLine(titulo).replace(rotulo, '')
  .replace(/^./u, letra => letra.toLocaleUpperCase('es')).slice(0, 200);

export const partesDe = (creacion: Creacion): ParteParaAlumnos[] => (creacion.quiz ? [] : partesParaAlumnos(creacion.markdown, creacion.herramienta));
export function textoInicial(creacion: Creacion, pieza: ParteParaAlumnos | undefined): Texto {
  const titulo = tituloParaAlumnos(creacion.titulo);
  if (creacion.quiz) return { escrito: true, titulo, objetivo: readableLine(creacion.quiz.objective), intro: readableLine(creacion.quiz.instructions), items: [] };
  const objetivo = objetivoDelRecurso(creacion.markdown);
  return { escrito: !!pieza, titulo, objetivo, intro: pieza?.intro ?? '', items: (pieza?.items ?? []).map(consignaNueva) };
}
/** Por qué una opción no corresponde a esta creación. */
export const noVa = (creacion: Creacion): Partial<Record<Destino, string>> => (creacion.quiz ? { mat: 'Un quiz lleva las respuestas correctas. En la biblioteca quedarían a la vista.' }
  : creacion.herramienta === 'PLAN' ? { mat: 'El plan es una guía para vos. Tus alumnos verían lo que vas a decir y las respuestas.' } : {});

export function empezar(creacion: Creacion, aula: string | null, temas: readonly string[], corr: Correccion, destino: Destino = 'act'): Llevar {
  const piezas = partesDe(creacion);
  return { parte: 0, destino: noVa(creacion)[destino] ? 'act' : destino, pieza: piezas[0]?.id ?? 'todo', aulas: aula ? [aula] : [], temas: aula && temas.length ? { [aula]: [...temas] } : {},
    abre: null,
    fecha: isoEn(7), modo: '7', fechas: {}, corr: creacion.herramienta === 'RUBRIC' ? 'rubrica' : creacion.quiz ? 'nota' : corr,
      criterios: criteriosDelRecurso(creacion.markdown, creacion.herramienta),
    textos: Object.fromEntries((piezas.length ? piezas : [undefined]).map(pieza => [pieza?.id ?? 'todo', textoInicial(creacion, pieza)])),
    tituloMaterial: readableLine(creacion.titulo).slice(0, 200), mira: aula ?? '', confirma: false };
}
export const textoDe = (l: Llevar): Texto => l.textos[l.pieza]!;
export const fechaDe = (l: Llevar, aula: string) => (aula in l.fechas ? l.fechas[aula]! : l.fecha);
export const pesoTotal = (l: Llevar) => l.criterios.reduce((suma, { weight }) => suma + weight, 0);
export const temasDelAula = (detalle: Detail) => detalle.units.flatMap(unidad => unidad.topics.map(tema => ({ id: tema.id!, name: tema.name, unitId: unidad.id!, unitName: unidad.name })));

/** Los mismos temas en otra aula, por nombre y dentro de una sola unidad: si coinciden, llegan elegidos. */
export function temasParecidos(l: Llevar, id: string, cargadas: Readonly<Record<string, AulaCargada>>): string[] {
  const nombre = (texto: string) => texto.normalize('NFC').trim().toLocaleLowerCase('es');
  const otra = l.aulas.find(aula => aula !== id && l.temas[aula]?.length && cargadas[aula]);
  if (!otra || !cargadas[id]) return [];
  const buscados = new Set(temasDelAula(cargadas[otra]!.detalle).filter(tema => l.temas[otra]!.includes(tema.id)).map(tema => nombre(tema.name)));
  const iguales = temasDelAula(cargadas[id]!.detalle).filter(tema => buscados.has(nombre(tema.name)));
  return iguales.filter(tema => tema.unitId === iguales[0]!.unitId).map(tema => tema.id);
}

export function contenidoActividad(l: Llevar, creacion: Creacion): ActivityContent {
  const texto = textoDe(l), base = { title: texto.titulo.trim(), objective: texto.objetivo.trim(), teacherComment: '' };
  if (creacion.quiz) return { ...base, instructions: texto.intro.trim(), evaluationRubric: [], activityKind: 'QUESTIONNAIRE' };
  // El alta pide al menos un criterio aunque se corrija con nota o sin nota.
  return { ...base, instructions: textoDeConsignas(texto), evaluationRubric: l.corr === 'rubrica' ? l.criterios.map(c => ({ ...c, name: c.name.trim() }))
    : [{ name: 'Resolución de la consigna', description: '', weight: 100 }] };
}

export type Falta = { parte: number; campo: string; texto: string };
/** Lo primero que falta para enviar, con la parte y el campo donde se completa. */
export function faltaPara(l: Llevar, creacion: Creacion, nombreAula: (id: string) => string): Falta | null {
  if (!l.aulas.length) return { parte: 1, campo: 'aulas', texto: 'Elegí al menos un aula.' };
  const sinTema = l.destino === 'act' && l.aulas.find(id => !l.temas[id]?.length);
  if (sinTema) return { parte: 1, campo: `tema-${sinTema}`, texto: `Elegí en qué tema va en ${nombreAula(sinTema)}.` };
  if (l.destino === 'mat') return l.tituloMaterial.trim() ? null : { parte: 2, campo: 'titulo', texto: 'Falta el título.' };
  const texto = textoDe(l), aca = (campo: string, falta: string): Falta => ({ parte: 2, campo, texto: falta });
  if (!texto.escrito) return aca('escribe', 'Falta la consigna.');
  if (!texto.titulo.trim()) return aca('titulo', 'Falta el título.');
  if (!texto.objetivo.trim()) return aca('objetivo', 'Falta decir qué van a aprender.');
  if (creacion.quiz) return null;
  const vacia = texto.items.findIndex(({ d }) => !d.trim());
  if (vacia >= 0 || !texto.items.length) return aca(`d-${Math.max(0, vacia)}`, `La consigna ${Math.max(0, vacia) + 1} está vacía.`);
  if ([...textoDeConsignas(texto)].length > 5000) return aca('d-0', 'Las consignas son muy largas para una actividad. Acortalas o quitá alguna.');
  if (l.corr !== 'rubrica') return null;
  const nombres = l.criterios.map(({ name }) => name.trim().toLocaleLowerCase('es'));
  if (nombres.some(nombre => !nombre)) return aca('criterios', 'Hay un criterio sin nombre.');
  if (new Set(nombres).size !== nombres.length) return aca('criterios', 'Hay dos criterios con el mismo nombre.');
  return pesoTotal(l) === 100 ? null : aca('criterios', `Los pesos suman ${pesoTotal(l)} %. Tienen que sumar 100 %.`);
}
