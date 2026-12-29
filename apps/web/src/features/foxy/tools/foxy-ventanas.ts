import type { ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import { plural } from '../../../../../shared-ui/rediseno/texto.ts';
import type { IconKey } from '../../../../../shared-ui/index.ts';
import type { FoxyPurpose } from '../../../../../../src/core/domain/foxy/foxy-ai.ts';
import {
  foxyMaterialBrief, foxyMaterialFormat, foxyMaterialRequest, teacherMaterialFormats, teacherMaterialLabels, type TeacherMaterialFormat,
} from '../../../../../../src/core/domain/foxy/foxy-material.ts';
import { foxyQuizBrief, foxyQuizFormat, foxyQuizQuestionCount, foxyQuizRequest, type FoxyQuizFormat } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import {
  foxyDetailLine, toolShape, foxyHeadRequest, foxyPlanOptions, foxyPlanRequest, foxyRubricOptions, foxyRubricRequest, foxyToolBrief, foxyToolDetails, foxyToolHead,
  planModeLabels, planModes, planRange, rubricCriteria, rubricTargetLabels, rubricTargets, sinDetalles, toolDetails,
  type FoxyDetailField, type FoxyToolDetails, type PlanInclude, type PlanMinutes, type PlanMode, type RubricLevels, type RubricTarget,
} from '../../../../../../src/core/domain/foxy/foxy-tool-lines.ts';

// Las ventanas de las herramientas de Foxy, tomadas de FH.H en design/foxy-herramientas/js/herramientas.js.
// Cada una arma el pedido con la línea de su herramienta (FX-1), «Cómo tiene que quedar», los temas y lo que escribió el docente.

export type FoxyVentanaId = 'NOTE' | 'PLAN' | 'RUBRIC' | 'QUIZ' | 'ACTIVITY' | 'MATERIALS' | 'ADAPT';
export type FoxyTono = 'lago' | 'sol' | 'cielo' | 'violeta' | 'naranja' | 'pino' | 'corteza' | 'brasa';
export type OpcionFoxy = readonly [valor: string, label: string, desc?: string];
export type CampoFoxy = { k: string; rotulo: string; opcional?: boolean } & (
  | { tipo: 'una' | 'varias'; ops: readonly OpcionFoxy[]; falta?: string }
  | { tipo: 'num'; min: number; max: number; paso?: number; ayuda?: string }
  | { tipo: 'minutos'; min: number; max: number; atajos: readonly number[]; reparto?: boolean }
  | { tipo: 'nota'; ejemplo: string });
type Ventana = {
  nombre: string; corto: string; sub: string; icono: IconKey; tono: FoxyTono; parte: string; ok: string; purpose: FoxyPurpose;
  /** Con el tema: para quién es. */
  quien: readonly CampoFoxy[];
  /** La tercera parte: lo propio de la herramienta. */
  como: readonly CampoFoxy[];
  /** Parte de un solo material, que hay que elegir. */
  baseUnica?: boolean;
};

/** El texto libre de cada ventana. Es opcional: los temas ya dicen sobre qué trabajar. */
export const notaMaxima = 1500;
const nota = (ejemplo: string): CampoFoxy => ({ k: 'nota', tipo: 'nota', opcional: true, rotulo: '¿Algo más que Foxy tenga que saber?', ejemplo });
const grupo: CampoFoxy = { k: 'grupo', tipo: 'una', rotulo: 'Cómo viene el grupo con este tema', ops: [
  ['cuesta', 'Le está costando', 'Más pasos y apoyo'], ['bien', 'Viene bien', 'Ritmo habitual'], ['adelante', 'Va adelantado', 'Menos ayuda, más desafío']] };
const dificultad: CampoFoxy = { k: 'dificultad', tipo: 'una', rotulo: 'Dificultad', ops: [
  ['facil', 'Inicial', 'Con pasos guiados'], ['medio', 'Intermedia', 'Lo que pide el programa'], ['alto', 'Desafiante', 'Combina más de una idea']] };
const materialDesc: Readonly<Record<TeacherMaterialFormat, string>> = {
  apunte: 'Lo esencial, en orden', 'guia-teorica': 'Por secciones', 'guia-lectura': 'Antes, durante y después', ficha: 'Para repasar rápido',
};
const materialNombre: Readonly<Record<TeacherMaterialFormat, string>> = { ...teacherMaterialLabels, 'guia-teorica': 'Guía teórica' };
// FX-3: «Mixto» combina los cuatro formatos y es el que se propone; el mixto anterior (opción única y verdadero o falso) ya no se ofrece.
export const quizFormats: readonly (readonly [FoxyQuizFormat, string, string])[] = [
  ['ALL_FORMATS', 'Mixto', 'Combina los cuatro tipos'], ['CHOICE', 'Opción única', 'Una correcta'], ['MULTIPLE', 'Selección múltiple', 'Varias correctas'],
  ['TRUE_FALSE', 'Verdadero o falso', 'Rápidas de responder'], ['DEVELOPMENT', 'Desarrollo', 'Con qué esperar'],
];

export const foxyVentanas: Readonly<Record<FoxyVentanaId, Ventana>> = {
  PLAN: { nombre: 'Planificar una clase', corto: 'Plan de clase', sub: 'Con lo que vas a decir, preguntar y repartir', icono: 'calendar', tono: 'lago', parte: 'La clase', ok: 'Armar el plan',
    purpose: 'LESSON_PLAN',
    quien: [{ k: 'momento', tipo: 'una', rotulo: 'En qué momento del tema están', ops: [
      ['presentar', 'Presentarlo', 'Primera vez'], ['practicar', 'Practicarlo', 'Ya lo vieron'], ['repasar', 'Repasarlo', 'Antes de evaluar'], ['cerrar', 'Cerrarlo', 'Última clase']] }, grupo],
    como: [
      { k: 'dur', tipo: 'minutos', rotulo: 'Cuánto dura', ...planRange, atajos: [40, 60, 80, 120], reparto: true },
      { k: 'modo', tipo: 'una', rotulo: 'Cómo trabaja el grupo', ops: planModes.map(modo => [modo, planModeLabels[modo]] as const) },
      { k: 'incluye', tipo: 'varias', rotulo: 'Qué te deja listo', ops: [['ficha', 'Ficha del alumno', 'Cuatro consignas para repartir'],
        ['ticket', 'Ticket de salida', 'Dos preguntas para el cierre'],
        ['puesta', 'Puesta en común', 'Preguntas y respuestas esperadas'], ['adaptacion', 'Apoyo para quien se traba', 'Otra forma de entrar al tema']] },
      { k: 'recursos', tipo: 'varias', rotulo: 'Con qué contás en el aula', ops: [['pizarron', 'Pizarrón'], ['proyector', 'Proyector'], ['celulares', 'Celulares'], ['fotocopias', 'Fotocopias']] },
      nota('Ej.: vienen de una evaluación floja en la unidad 1')] },
  MATERIALS: { nombre: 'Materiales para la clase', corto: 'Materiales para la clase', sub: 'Fichas, tarjetas y tickets listos para imprimir', icono: 'copy', tono: 'sol', parte: 'Materiales',
    ok: 'Preparar los materiales', purpose: 'STUDY_MATERIAL',
    quien: [grupo], como: [
      { k: 'piezas', tipo: 'varias', rotulo: 'Qué necesitás', falta: 'Elegí al menos un material.', ops: [
        ['ficha', 'Ficha del alumno', 'Consignas con espacio para resolver'], ['tarjetas', 'Tarjetas para recortar', 'Para emparejar'],
          ['ticket', 'Ticket de salida', 'Dos preguntas para el cierre']] },
      { k: 'tarjetas', tipo: 'num', rotulo: 'Cuántas tarjetas por juego', min: 4, max: 16, paso: 2 },
      nota('Ej.: que la ficha entre en una sola hoja')] },
  NOTE: { nombre: 'Preparar un apunte', corto: 'Apunte', sub: 'Un texto para leer, estudiar y volver a consultar', icono: 'notebook-text', tono: 'cielo', parte: 'El apunte',
    ok: 'Preparar el apunte', purpose: 'STUDY_MATERIAL',
    quien: [grupo], como: [
      { k: 'formato', tipo: 'una', rotulo: 'Qué tipo de texto', ops: teacherMaterialFormats.map(f => [f, materialNombre[f], materialDesc[f]] as const) },
      { k: 'extension', tipo: 'una', rotulo: 'Qué tan largo', ops: [['1', 'Una hoja', 'Sólo lo central'], ['2', 'Dos hojas', 'Lo habitual'], ['3', 'Tres hojas', 'Con casos más difíciles']] },
      { k: 'contenido', tipo: 'varias', rotulo: 'Qué querés que tenga', ops: [['ejemplo', 'Ejemplo resuelto', 'Paso a paso'], ['errores', 'Errores comunes', 'Y cómo evitarlos'],
        ['glosario', 'Glosario', 'Palabras del tema'], ['preguntas', 'Preguntas', 'Para comprobar']] },
      nota('Ej.: que tenga un ejemplo con plata')] },
  ADAPT: { nombre: 'Adaptar un material', corto: 'Material adaptado', sub: 'El mismo objetivo, con distinta ayuda', icono: 'sliders-horizontal', tono: 'violeta', parte: 'Versiones',
    ok: 'Adaptar el material', purpose: 'STUDY_MATERIAL', baseUnica: true,
    quien: [], como: [
      { k: 'versiones', tipo: 'varias', rotulo: 'Qué versiones querés', falta: 'Elegí al menos una versión.', ops: [
        ['guiada', 'Más guiada', 'Con pasos para completar'], ['estandar', 'Estándar', 'Como tu material'], ['desafio', 'Con desafío', 'Con un salto más']] },
      nota('Ej.: que las tres se vean igual por fuera')] },
  ACTIVITY: { nombre: 'Crear una actividad', corto: 'Actividad', sub: 'Consignas para entregar en el aula', icono: 'pencil', tono: 'naranja', parte: 'La actividad', ok: 'Crear la actividad',
    purpose: 'ACTIVITY_IDEAS',
    quien: [grupo], como: [dificultad,
      { k: 'minutos', tipo: 'minutos', rotulo: 'Cuánto les lleva', min: 5, max: 240, atajos: [20, 40, 60, 90] },
      { k: 'corr', tipo: 'una', rotulo: 'Cómo la vas a corregir', ops: [['rubrica', 'Con rúbrica', 'Criterios y niveles'], ['nota', 'Con nota', 'De 0 a 10'], ['sin', 'Sin nota', 'Sólo devolución']] },
      nota('Ej.: que inventen un problema propio')] },
  QUIZ: { nombre: 'Crear un quiz', corto: 'Quiz', sub: 'Preguntas con respuesta y devolución', icono: 'list-checks', tono: 'pino', parte: 'El quiz', ok: 'Crear el quiz', purpose: 'ACTIVITY_IDEAS',
    quien: [grupo], como: [
      { k: 'uso', tipo: 'una', rotulo: 'Para qué lo vas a usar', ops: [['diagnostico', 'Diagnóstico', 'Ver de dónde parten'], ['repaso', 'Repaso', 'Con ayuda en cada opción'],
        ['evaluacion', 'Evaluación', 'Para poner nota']] },
      { k: 'preguntas', tipo: 'una', rotulo: 'Qué tipo de preguntas', ops: quizFormats },
      { k: 'cantidad', tipo: 'num', rotulo: 'Cuántas preguntas', min: 1, max: 10 },
      dificultad, nota('Ej.: quiero detectar las confusiones de siempre')] },
  RUBRIC: { nombre: 'Pensar una rúbrica', corto: 'Rúbrica', sub: 'Criterios que se entienden al corregir', icono: 'scale', tono: 'corteza', parte: 'La rúbrica', ok: 'Pensar la rúbrica',
    purpose: 'RUBRIC',
    quien: [{ k: 'para', tipo: 'una', rotulo: 'Qué vas a evaluar', ops: rubricTargets.map(t => [t, rubricTargetLabels[t]] as const) }], como: [
      { k: 'niveles', tipo: 'una', rotulo: 'Cuántos niveles', ops: [['3', 'Tres niveles', 'Los que usás al corregir en FoxMind'], ['4', 'Cuatro niveles', 'Suma uno más alto, para el papel']] },
      { k: 'criterios', tipo: 'num', rotulo: 'Cuántos criterios', ...rubricCriteria },
      nota('Ej.: que valore el procedimiento además del resultado')] },
};

/** El material del que parte «Adaptar un material». */
const baseLinea = /^Material de partida: «(.+)»\.(?:\n|$)/mu;
const temasLinea = /^Temas: (.+)\.(?:\n|$)/mu;
const texto = (valor: ValoresHerramienta[string] | undefined) => (typeof valor === 'string' ? valor.trim() : '');
const lista = (valor: ValoresHerramienta[string] | undefined) => (Array.isArray(valor) ? valor : []);
const numero = (valor: ValoresHerramienta[string] | undefined) => Number(valor) || 0;

/** Los minutos de cada momento, en pasos de 5 y con 5 como mínimo; el desarrollo se queda con lo que sobra. */
export function repartoInicial(dur: number, momento: string): number[] {
  const [a, c] = ({ presentar: [.2, .15], practicar: [.12, .18], repasar: [.15, .2], cerrar: [.15, .3] } as Record<string, number[]>)[momento] ?? [.2, .15];
  const cinco = (parte: number) => Math.max(5, Math.round(dur * parte / 5) * 5);
  return [cinco(a), dur - cinco(a) - cinco(c), cinco(c)];
}
/** El reparto elegido, si todavía suma lo que dura la clase. */
export function repartoDe(v: ValoresHerramienta): number[] {
  const elegido = lista(v.reparto).map(Number), dur = numero(v.dur);
  return elegido.length === 3 && elegido.reduce((a, b) => a + b, 0) === dur ? elegido : repartoInicial(dur, texto(v.momento));
}

/** De qué herramienta es un pedido guardado; sin línea, por lo que creó. */
export function herramientaDePedido(pedido: string, kind?: string): FoxyVentanaId | null {
  if (foxyMaterialFormat(pedido)) return 'NOTE';
  if (foxyPlanOptions(pedido)) return 'PLAN';
  if (foxyRubricOptions(pedido)) return 'RUBRIC';
  if (foxyQuizQuestionCount(pedido) !== null) return 'QUIZ';
  return foxyToolHead(pedido) ?? (kind === 'NOTE' || kind === 'PLAN' || kind === 'RUBRIC' || kind === 'ACTIVITY' ? kind : null);
}

/**
 * Los valores con que abre la ventana. «Volver a preparar» recupera la línea de la herramienta, los temas escritos y la nota;
 * los temas del plan llegan por `temaIds`.
 */
export function valoresIniciales(id: FoxyVentanaId, pedido: string, temaIds: readonly string[], conPlan: boolean): ValoresHerramienta {
  const plan = foxyPlanOptions(pedido), rubrica = foxyRubricOptions(pedido), cantidad = foxyQuizQuestionCount(pedido), d = foxyToolDetails(pedido);
  const { temas, nota: escrita } = separarPedido(pedidoSinLineas(pedido));
  const base = { temas: conPlan ? [...temaIds] : temas, nota: escrita }, uno = (k: FoxyDetailField, si: string) => d[k]?.[0] ?? si;
  const varios = (k: FoxyDetailField, si: string[]) => (pedido ? [...(d[k] ?? [])] : si);
  if (id === 'NOTE') return { ...base, grupo: uno('grupo', 'bien'), formato: foxyMaterialFormat(pedido) ?? 'apunte', extension: uno('extension', '2'), contenido: varios('contenido',
    ['ejemplo', 'errores', 'preguntas']) };
  if (id === 'PLAN') {
    const ofrecidos = plan?.include.filter(item => !['act', 'exp', 'din'].includes(item));
    return { ...base, momento: uno('momento', 'presentar'), grupo: uno('grupo', 'bien'), dur: Number(plan?.minutes ?? 80), modo: plan?.mode ?? 'parejas', incluye: ofrecidos ?? ['ficha', 'ticket'],
      recursos: varios('recursos', ['pizarron', 'fotocopias']), reparto: (d.reparto ?? []).map(String) };
  }
  if (id === 'RUBRIC') return { ...base, para: rubrica?.target ?? 'tp', niveles: rubrica?.levels ?? '3', criterios: rubrica?.criteria ?? 4 };
  if (id === 'MATERIALS') return { ...base, grupo: uno('grupo', 'bien'), piezas: varios('piezas', ['ficha', 'tarjetas', 'ticket']), tarjetas: d.tarjetas ?? 12 };
  if (id === 'ADAPT') return { ...base, versiones: varios('versiones', ['guiada', 'estandar', 'desafio']) };
  if (id === 'ACTIVITY') return { ...base, grupo: uno('grupo', 'bien'), dificultad: uno('dificultad', 'medio'), minutos: d.minutos ?? 60, corr: uno('corr', 'rubrica') };
  // Un quiz con el mixto anterior vuelve como «Mixto»: el que se ofrece ahora.
  const formato = cantidad === null ? 'ALL_FORMATS' : foxyQuizFormat(pedido);
  return { ...base, grupo: uno('grupo', 'bien'), uso: uno('uso', 'repaso'), preguntas: formato === 'MIXED' ? 'ALL_FORMATS' : formato, cantidad: cantidad ?? 6, dificultad: uno('dificultad', 'medio') };
}

/** La regla propia de las ventanas: la nota no pasa del largo de un pedido. */
export const validaVentana = (valores: ValoresHerramienta) =>
  [...texto(valores.nota)].length > notaMaxima ? `Lo que le contás a Foxy puede tener hasta ${notaMaxima} caracteres.` : null;

/** Lo que falta elegir, con el campo donde se resuelve. */
export function faltasVentana(id: FoxyVentanaId, valores: ValoresHerramienta): { campo: string; texto: string }[] {
  const temas = Array.isArray(valores.temas) ? valores.temas.length : texto(valores.temas).length, largo = validaVentana(valores);
  const faltas = temas ? [] : [{ campo: 'temas', texto: Array.isArray(valores.temas) ? 'Elegí al menos un tema.' : 'Escribí sobre qué tema trabajar.' }];
  for (const campo of foxyVentanas[id].como) if (campo.tipo === 'varias' && campo.falta && !lista(valores[campo.k]).length) faltas.push({ campo: campo.k, texto: campo.falta });
  return largo ? [...faltas, { campo: 'nota', texto: largo }] : faltas;
}

/** Un pedido guardado sin las líneas de su herramienta. */
const pedidoSinLineas = (pedido: string) => (foxyMaterialFormat(pedido) ? sinDetalles(foxyMaterialBrief(pedido))
  : foxyQuizQuestionCount(pedido) !== null ? sinDetalles(foxyQuizBrief(pedido)) : foxyToolBrief(pedido)).replace(baseLinea, '').trim();
/** Separa un pedido guardado, sin la línea de su herramienta, en los temas escritos y la nota. */
export function separarPedido(sinLinea: string) {
  return { temas: temasLinea.exec(sinLinea)?.[1] ?? '', nota: sinLinea.replace(temasLinea, '').trim() };
}
export const partesPedido = (pedido: string) => separarPedido(pedidoSinLineas(pedido));
/** Los temas y la nota, como van en el pedido. */
export function unirPedido(valores: ValoresHerramienta, nombresTemas: (ids: readonly string[]) => string[]) {
  const temas = Array.isArray(valores.temas) ? nombresTemas(valores.temas) : [texto(valores.temas).replace(/\.+$/u, '')].filter(Boolean);
  return [temas.length ? `Temas: ${temas.join(', ')}.` : '', texto(valores.nota)].filter(Boolean).join('\n');
}

const propios: Readonly<Record<FoxyVentanaId, readonly FoxyDetailField[]>> = {
  PLAN: ['momento', 'grupo', 'recursos'], NOTE: ['grupo', 'extension', 'contenido'], MATERIALS: ['grupo', 'piezas'], ADAPT: ['versiones'],
  ACTIVITY: ['grupo', 'dificultad', 'corr'], QUIZ: ['grupo', 'uso', 'dificultad'], RUBRIC: [],
};
function detalles(id: FoxyVentanaId, v: ValoresHerramienta): FoxyToolDetails {
  const d: FoxyToolDetails = {};
  for (const k of propios[id]) { const elegido = Array.isArray(v[k]) ? lista(v[k]) : [texto(v[k])]; d[k] = elegido.filter(item => Object.hasOwn(toolDetails[k], item)); }
  if (id === 'PLAN') d.reparto = repartoDe(v);
  if (id === 'MATERIALS' && lista(v.piezas).includes('tarjetas')) d.tarjetas = numero(v.tarjetas);
  if (id === 'ACTIVITY') d.minutos = numero(v.minutos);
  return d;
}

/** El pedido que se envía: la línea de la herramienta, cómo tiene que quedar, los temas y la nota. `nombresTemas` traduce los ids del plan. */
export function pedidoVentana(id: FoxyVentanaId, valores: ValoresHerramienta, nombresTemas: (ids: readonly string[]) => string[], base?: string) {
  const cuerpo = [foxyDetailLine(detalles(id, valores), id in toolShape ? toolShape[id as keyof typeof toolShape] : []), base ? `Material de partida: «${base}».` : '',
    unirPedido(valores, nombresTemas)].filter(Boolean).join('\n');
  if (id === 'NOTE') return foxyMaterialRequest(texto(valores.formato) as TeacherMaterialFormat, cuerpo);
  if (id === 'PLAN') return foxyPlanRequest({ minutes: String(numero(valores.dur)) as PlanMinutes, mode: texto(valores.modo) as PlanMode, include: lista(valores.incluye) as PlanInclude[] }, cuerpo);
  if (id === 'RUBRIC') return foxyRubricRequest({ target: texto(valores.para) as RubricTarget, levels: texto(valores.niveles) as RubricLevels, criteria: numero(valores.criterios) }, cuerpo);
  if (id === 'QUIZ') return foxyQuizRequest(numero(valores.cantidad), cuerpo, texto(valores.preguntas) as FoxyQuizFormat);
  return foxyHeadRequest(id, cuerpo);
}

/** Lo elegido en la parte propia de la herramienta, en pocas palabras. */
export function resumenVentana(id: FoxyVentanaId, v: ValoresHerramienta): string {
  if (id === 'PLAN') return `${numero(v.dur)} min, ${(planModeLabels[texto(v.modo) as PlanMode] ?? '').toLocaleLowerCase('es')}`;
  if (id === 'NOTE') return `${materialNombre[texto(v.formato) as TeacherMaterialFormat] ?? 'Apunte'}, ${plural(numero(v.extension), 'hoja', 'hojas')}`;
  if (id === 'MATERIALS') return plural(lista(v.piezas).length, 'material', 'materiales');
  if (id === 'ADAPT') return plural(lista(v.versiones).length, 'versión', 'versiones');
  if (id === 'ACTIVITY') return `${numero(v.minutos)} min, ${{ rubrica: 'con rúbrica', nota: 'con nota', sin: 'sin nota' }[texto(v.corr)] ?? 'con rúbrica'}`;
  if (id === 'RUBRIC') return `${numero(v.criterios)} criterios, ${texto(v.niveles)} niveles`;
  return `${plural(numero(v.cantidad), 'pregunta', 'preguntas')}, ${(quizFormats.find(([f]) => f === v.preguntas)?.[1] ?? 'Mixto').toLocaleLowerCase('es')}`;
}

/** Los temas del plan elegidos en la ventana, para la selección del turno. */
export const temasElegidos = (valores: ValoresHerramienta) => lista(valores.temas);

/** El título de una conversación que empieza con una herramienta: los temas, o lo último que escribió el docente. */
export const foxyToolTitle = (pedido: string) =>
  [...(temasLinea.exec(pedido)?.[1] ?? pedido.trim().split('\n').at(-1) ?? '')].slice(0, 120).join('') || 'Nueva conversación';

/** Un cambio corto sobre un pedido ya hecho («Más corto», «Sumá una de desarrollo»): el mismo pedido con otro valor. */
export function ajustesPedido(pedido: string, kind?: string): { texto: string; pedido: string }[] {
  const id = herramientaDePedido(pedido, kind);
  if (!id || !partesPedido(pedido).temas) return [];
  const v = valoresIniciales(id, pedido, [], false);
  const posibles: Record<FoxyVentanaId, (false | [string, ValoresHerramienta])[]> = {
    PLAN: [numero(v.dur) > 40 && ['En 40 minutos', { dur: 40 }], !lista(v.incluye).includes('adaptacion') && ['Sumá apoyo para quien se traba', { incluye: [...lista(v.incluye), 'adaptacion'] }],
      !lista(v.incluye).includes('puesta') && ['Sumá la puesta en común', { incluye: [...lista(v.incluye), 'puesta'] }]],
    MATERIALS: [lista(v.piezas).includes('tarjetas') && numero(v.tarjetas) < 16 && ['Con más tarjetas', { tarjetas: 16 }], !lista(v.piezas).includes('ticket') && ['Sumá un ticket de salida',
      { piezas: [...lista(v.piezas), 'ticket'] }]],
    NOTE: [v.extension !== '1' && ['Más corto', { extension: '1' }], v.extension !== '3' && ['Con casos más difíciles', { extension: '3' }],
      !lista(v.contenido).includes('glosario') && ['Sumá un glosario', { contenido: [...lista(v.contenido), 'glosario'] }]],
    ADAPT: [lista(v.versiones).length < 3 && ['Sumá las versiones que faltan', { versiones: ['guiada', 'estandar', 'desafio'] }]],
    ACTIVITY: [v.dificultad !== 'facil' && ['Más guiada', { dificultad: 'facil' }], v.dificultad !== 'alto' && ['Más desafiante', { dificultad: 'alto' }]],
    QUIZ: [v.dificultad !== 'facil' && ['Más fácil', { dificultad: 'facil' }], v.dificultad !== 'alto' && ['Más difícil', { dificultad: 'alto' }],
      numero(v.cantidad) < 10 && ['Dos preguntas más', { cantidad: Math.min(10, numero(v.cantidad) + 2) }]],
    RUBRIC: [numero(v.criterios) > rubricCriteria.min && ['Un criterio menos', { criterios: numero(v.criterios) - 1 }], numero(v.criterios) < rubricCriteria.max && ['Un criterio más',
      { criterios: numero(v.criterios) + 1 }]],
  };
  return posibles[id].flatMap(par => (par ? [{ texto: par[0], pedido: pedidoVentana(id, { ...v, ...par[1] }, () => []) }] : []));
}
