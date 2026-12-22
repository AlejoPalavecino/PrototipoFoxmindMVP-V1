import type { EtapaHerramienta, ValoresHerramienta } from '../../../../../shared-ui/rediseno/index.ts';
import {
  foxyMaterialBrief, foxyMaterialFormat, foxyMaterialRequest, teacherMaterialFormats, teacherMaterialLabels, type TeacherMaterialFormat,
} from '../../../../../../src/core/domain/foxy/foxy-material.ts';
import { foxyQuizBrief, foxyQuizFormat, foxyQuizQuestionCount, foxyQuizRequest, type FoxyQuizFormat } from '../../../../../../src/core/domain/foxy/foxy-quiz.ts';
import {
  foxyPlanOptions, foxyPlanRequest, foxyRubricOptions, foxyRubricRequest, foxyToolBrief, planIncludeLabels, planIncludes, planMinutes, planModeLabels, planModes,
  rubricCriteria, rubricLevels, rubricTargetLabels, rubricTargets, type PlanInclude, type PlanMinutes, type PlanMode, type RubricLevels, type RubricTarget,
} from '../../../../../../src/core/domain/foxy/foxy-tool-lines.ts';

// Corte 9, parte 9c.2: las ventanas de las herramientas de Foxy, tomadas de DEFS en design/foxmind-rediseno/js/foxy.js.
// Cada ventana arma el pedido con la línea de su herramienta (FX-1), los temas y lo que escribió el docente.

export type FoxyVentanaId = 'NOTE' | 'PLAN' | 'RUBRIC' | 'QUIZ';
type Ventana = { nombre: string; sub: string; ok: string; etapas: readonly EtapaHerramienta[] };

/** El texto libre de cada ventana. Es opcional: los temas ya dicen sobre qué trabajar. */
export const notaMaxima = 1500;
const nota = (rotulo: string, ejemplo: string) => ({ k: 'nota', tipo: 'texto', ancho: true, opcional: true, rotulo, ejemplo }) as const;
const opciones = <T extends string>(valores: readonly T[], label: (valor: T) => string, desc?: (valor: T) => string | undefined) =>
  valores.map(valor => ({ valor, label: label(valor), desc: desc?.(valor) }));
const materialDesc: Readonly<Record<TeacherMaterialFormat, string>> = {
  apunte: 'Lo esencial', 'guia-teorica': 'Por secciones', 'guia-lectura': 'Antes, durante y después', ficha: 'Para repasar rápido',
};
const includeDesc: Readonly<Record<PlanInclude, string>> = { act: 'Para que el grupo trabaje', exp: 'Formas de presentar el tema', din: 'Cómo organizar la clase' };
// FX-3: «Mixto» combina los cuatro formatos y es el que se propone; el mixto anterior (opción única y verdadero o falso) ya no se ofrece.
export const quizFormats: readonly { valor: FoxyQuizFormat; label: string; desc?: string }[] = [
  { valor: 'ALL_FORMATS', label: 'Mixto', desc: 'Combina los cuatro formatos' }, { valor: 'CHOICE', label: 'Opción única' },
  { valor: 'MULTIPLE', label: 'Selección múltiple' }, { valor: 'TRUE_FALSE', label: 'Verdadero o falso' },
  { valor: 'DEVELOPMENT', label: 'Desarrollo', desc: 'Con criterios' },
];

export const foxyVentanas: Readonly<Record<FoxyVentanaId, Ventana>> = {
  NOTE: { nombre: 'Preparar un apunte', sub: 'Un documento en bloques para leer, editar y compartir.', ok: 'Preparar propuesta', etapas: [{ titulo: 'Apunte', campos: [
    { k: 'temas', tipo: 'temas', rotulo: 'Temas que querés incluir' },
    { k: 'formato', tipo: 'op', ancho: true, rotulo: 'Formato del material', opciones: opciones(teacherMaterialFormats, f => teacherMaterialLabels[f], f => materialDesc[f]) },
    nota('¿Qué te gustaría preparar?', 'Ej.: que tenga un ejemplo con plata'),
  ] }] },
  PLAN: { nombre: 'Planificar una clase', sub: 'Foxy reparte la clase en momentos y te propone cómo explicarla.', ok: 'Armar el plan', etapas: [{ titulo: 'Plan', campos: [
    { k: 'temas', tipo: 'temas', rotulo: 'Temas de la clase' },
    { k: 'dur', tipo: 'op', rotulo: 'Duración', opciones: opciones(planMinutes, m => `${m} min`) },
    { k: 'modo', tipo: 'op', rotulo: 'Cómo trabaja el grupo', opciones: opciones(planModes, m => planModeLabels[m]) },
    { k: 'incluye', tipo: 'multi', ancho: true, rotulo: 'Qué querés que traiga el plan', opciones: opciones(planIncludes, i => planIncludeLabels[i], i => includeDesc[i]) },
    nota('Algo que Foxy tenga que saber', 'Ej.: vienen de una evaluación floja en la unidad 1'),
  ] }] },
  RUBRIC: { nombre: 'Pensar una rúbrica', sub: 'Criterios, niveles y pesos que suman 100 %.', ok: 'Preparar propuesta', etapas: [{ titulo: 'Rúbrica', campos: [
    { k: 'temas', tipo: 'temas', rotulo: 'Temas que vas a evaluar' },
    { k: 'para', tipo: 'op', ancho: true, rotulo: 'Qué vas a evaluar', opciones: opciones(rubricTargets, t => rubricTargetLabels[t]) },
    { k: 'niveles', tipo: 'op', rotulo: 'Niveles de logro', opciones: opciones(rubricLevels, n => `${n} niveles`) },
    { k: 'criterios', tipo: 'num', min: rubricCriteria.min, max: rubricCriteria.max, rotulo: 'Cantidad de criterios', ayuda: `De ${rubricCriteria.min} a ${rubricCriteria.max}` },
    nota('Algo que Foxy tenga que saber', 'Ej.: que valore el procedimiento además del resultado'),
  ] }] },
  QUIZ: { nombre: 'Crear un quiz', sub: 'Preguntas con distractores, respuesta correcta y devolución.', ok: 'Preparar propuesta', etapas: [{ titulo: 'Quiz', campos: [
    { k: 'temas', tipo: 'temas', rotulo: 'Temas que querés incluir' },
    { k: 'formato', tipo: 'op', ancho: true, rotulo: 'Formato de preguntas', opciones: quizFormats },
    { k: 'cantidad', tipo: 'num', ancho: true, min: 1, max: 10, rotulo: 'Cantidad de preguntas', ayuda: 'De 1 a 10' },
    nota('¿Qué te gustaría preguntar?', 'Ej.: con distractores que muestren las confusiones de siempre'),
  ] }] },
};

const temasLinea = /^Temas: (.+)\.(?:\n|$)/mu;
const texto = (valor: ValoresHerramienta[string] | undefined) => (typeof valor === 'string' ? valor.trim() : '');
const lista = (valor: ValoresHerramienta[string] | undefined) => (Array.isArray(valor) ? valor : []);

/**
 * Los valores con que abre la ventana. «Volver a preparar» recupera la línea de la herramienta, los temas escritos y la nota;
 * los temas del plan llegan por `temaIds`.
 */
export function valoresIniciales(id: FoxyVentanaId, pedido: string, temaIds: readonly string[], conPlan: boolean): ValoresHerramienta {
  const plan = foxyPlanOptions(pedido), rubrica = foxyRubricOptions(pedido), cantidad = foxyQuizQuestionCount(pedido);
  const sinLinea = id === 'NOTE' ? foxyMaterialBrief(pedido) : id === 'QUIZ' ? foxyQuizBrief(pedido) : foxyToolBrief(pedido);
  const { temas, nota: escrita } = separarPedido(sinLinea);
  const base = { temas: conPlan ? [...temaIds] : temas, nota: escrita };
  if (id === 'NOTE') return { ...base, formato: foxyMaterialFormat(pedido) ?? 'apunte' };
  if (id === 'PLAN') return { ...base, dur: plan?.minutes ?? '80', modo: plan?.mode ?? 'parejas', incluye: plan?.include ?? [...planIncludes] };
  if (id === 'RUBRIC') return { ...base, para: rubrica?.target ?? 'tp', niveles: rubrica?.levels ?? '4', criterios: rubrica?.criteria ?? 4 };
  // Un quiz con el mixto anterior vuelve como «Mixto»: el que se ofrece ahora.
  const formato = cantidad === null ? 'ALL_FORMATS' : foxyQuizFormat(pedido);
  return { ...base, formato: formato === 'MIXED' ? 'ALL_FORMATS' : formato, cantidad: cantidad ?? 3 };
}

/** La regla propia de las ventanas: la nota no pasa del largo de un pedido. */
export const validaVentana = (valores: ValoresHerramienta) =>
  [...texto(valores.nota)].length > notaMaxima ? `Lo que le contás a Foxy puede tener hasta ${notaMaxima} caracteres.` : null;

/** Separa un pedido guardado, sin la línea de su herramienta, en los temas escritos y la nota. */
export function separarPedido(sinLinea: string) {
  return { temas: temasLinea.exec(sinLinea)?.[1] ?? '', nota: sinLinea.replace(temasLinea, '').trim() };
}
/** Los temas y la nota, como van en el pedido. */
export function unirPedido(valores: ValoresHerramienta, nombresTemas: (ids: readonly string[]) => string[]) {
  const temas = Array.isArray(valores.temas) ? nombresTemas(valores.temas) : [texto(valores.temas)].filter(Boolean);
  return [temas.length ? `Temas: ${temas.join(', ')}.` : '', texto(valores.nota)].filter(Boolean).join('\n');
}

/** El pedido que se envía: la línea de la herramienta, los temas y la nota. `nombresTemas` traduce los ids del plan. */
export function pedidoVentana(id: FoxyVentanaId, valores: ValoresHerramienta, nombresTemas: (ids: readonly string[]) => string[]) {
  const cuerpo = unirPedido(valores, nombresTemas);
  if (id === 'NOTE') return foxyMaterialRequest(texto(valores.formato) as TeacherMaterialFormat, cuerpo);
  if (id === 'PLAN') {
    return foxyPlanRequest({ minutes: texto(valores.dur) as PlanMinutes, mode: texto(valores.modo) as PlanMode, include: lista(valores.incluye) as PlanInclude[] }, cuerpo);
  }
  if (id === 'RUBRIC') {
    return foxyRubricRequest({ target: texto(valores.para) as RubricTarget, levels: texto(valores.niveles) as RubricLevels, criteria: Number(valores.criterios) }, cuerpo);
  }
  return foxyQuizRequest(Number(valores.cantidad), cuerpo, texto(valores.formato) as FoxyQuizFormat);
}

/** Los temas del plan elegidos en la ventana, para la selección del turno. */
export const temasElegidos = (valores: ValoresHerramienta) => lista(valores.temas);

/** El título de una conversación que empieza con una herramienta: los temas, o lo último que escribió el docente. */
export const foxyToolTitle = (pedido: string) =>
  [...(temasLinea.exec(pedido)?.[1] ?? pedido.trim().split('\n').at(-1) ?? '')].slice(0, 120).join('') || 'Nueva conversación';
