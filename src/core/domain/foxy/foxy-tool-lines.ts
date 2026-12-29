/**
 * Corte 9, FX-1: los campos propios de «Planificar una clase» y «Pensar una rúbrica» viajan como una línea al principio del pedido,
 * como el formato del apunte y la cantidad del quiz. La línea es castellano llano para Foxy y se puede leer de vuelta para
 * «Volver a preparar» y para la etiqueta del mensaje. No cambia el contrato del turno ni los perfiles guardados:
 * un pedido sin la línea (anterior o escrito en el chat) se lee igual que antes.
 */

/** Los atajos de la ventana. La duración puede ser cualquiera entre `planRange`. */
export const planMinutes = ['40', '60', '80', '120'] as const;
export const planRange = { min: 20, max: 240 } as const;
/** Minutos en cifras, como van en la línea. */
export type PlanMinutes = `${number}`;
export const planModes = ['individual', 'parejas', 'grupos'] as const;
export type PlanMode = typeof planModes[number];
/** Los tres primeros son los del corte 9: ya no se ofrecen, pero se siguen leyendo en los pedidos guardados. */
export const planIncludes = ['act', 'exp', 'din', 'ficha', 'ticket', 'puesta', 'adaptacion'] as const;
export type PlanInclude = typeof planIncludes[number];
export type FoxyPlanOptions = { minutes: PlanMinutes; mode: PlanMode; include: PlanInclude[] };

/** Lo que dice la ventana; en la línea va en minúscula. */
export const planModeLabels: Readonly<Record<PlanMode, string>> = { individual: 'Individual', parejas: 'En parejas', grupos: 'En grupos' };
export const planIncludeLabels: Readonly<Record<PlanInclude, string>> = {
  act: 'Actividades', exp: 'Cómo explicarlo', din: 'Dinámica', ficha: 'Ficha del alumno', ticket: 'Ticket de salida', puesta: 'Puesta en común', adaptacion: 'Apoyo para quien se traba',
};
const includeLine: Readonly<Record<PlanInclude, string>> = {
  act: 'actividades para el grupo', exp: 'formas de explicar el tema', din: 'cómo organizar la clase',
  ficha: 'una ficha del alumno con cuatro consignas', ticket: 'un ticket de salida con dos preguntas',
  puesta: 'preguntas para la puesta en común con las respuestas esperadas', adaptacion: 'un apoyo para quien se traba',
};

export const rubricTargets = ['tp', 'ev', 'oral'] as const;
export type RubricTarget = typeof rubricTargets[number];
export const rubricLevels = ['3', '4'] as const;
export type RubricLevels = typeof rubricLevels[number];
export type FoxyRubricOptions = { target: RubricTarget; levels: RubricLevels; criteria: number };
export const rubricTargetLabels: Readonly<Record<RubricTarget, string>> = { tp: 'Trabajo práctico', ev: 'Evaluación escrita', oral: 'Exposición oral' };
export const rubricCriteria = { min: 3, max: 5 } as const;

const low = (text: string) => text.toLocaleLowerCase('es');
const alternatives = (values: readonly string[]) => values.map(value => value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|');
const join = (items: readonly string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`);

const planPrefix = 'Plan de clase: ';
const planLine = new RegExp(
  `^${planPrefix}(\\d{2,3}) minutos; trabajo (${alternatives(planModes.map(mode => low(planModeLabels[mode])))})(?:; incluye (.+?))?\\.(?:\\n|$)`, 'u');

export function foxyPlanRequest(options: FoxyPlanOptions, brief: string) {
  const include = planIncludes.filter(item => options.include.includes(item)).map(item => includeLine[item]);
  const trae = include.length ? `; incluye ${join(include)}` : '';
  return `${planPrefix}${options.minutes} minutos; trabajo ${low(planModeLabels[options.mode])}${trae}.\n${brief}`.trimEnd();
}

export function foxyPlanOptions(message: string): FoxyPlanOptions | null {
  const match = planLine.exec(message);
  if (!match) return null;
  const mode = planModes.find(item => low(planModeLabels[item]) === match[2]);
  const include = planIncludes.filter(item => match[3]?.includes(includeLine[item]));
  const minutes = Number(match[1]);
  return mode && minutes >= planRange.min && minutes <= planRange.max ? { minutes: match[1] as PlanMinutes, mode, include } : null;
}

const rubricPrefix = 'Rúbrica: ';
const rubricTargetsPattern = alternatives(rubricTargets.map(target => low(rubricTargetLabels[target])));
const rubricLine = new RegExp(
  `^${rubricPrefix}para (${rubricTargetsPattern}); (${rubricLevels.join('|')}) niveles de logro; ([${rubricCriteria.min}-${rubricCriteria.max}]) criterios\\.(?:\\n|$)`, 'u');

export function foxyRubricRequest(options: FoxyRubricOptions, brief: string) {
  const criteria = Math.max(rubricCriteria.min, Math.min(rubricCriteria.max, Math.round(options.criteria)));
  return `${rubricPrefix}para ${low(rubricTargetLabels[options.target])}; ${options.levels} niveles de logro; ${criteria} criterios.\n${brief}`.trimEnd();
}

export function foxyRubricOptions(message: string): FoxyRubricOptions | null {
  const match = rubricLine.exec(message);
  if (!match) return null;
  const target = rubricTargets.find(item => low(rubricTargetLabels[item]) === match[1]);
  return target ? { target, levels: match[2] as RubricLevels, criteria: Number(match[3]) } : null;
}

/** Lo que escribió el docente, sin la línea de la herramienta. */
export const foxyToolBrief = (message: string) => sinDetalles(message.replace(planLine, '').replace(rubricLine, '').replace(headLine, '')).trim();

/** La etiqueta del mensaje en el hilo, o `null` si el pedido no trae la línea. */
export function foxyToolLabel(message: string): string | null {
  const plan = foxyPlanOptions(message);
  if (plan) return `Plan de clase · ${plan.minutes} min · ${low(planModeLabels[plan.mode])}`;
  const rubric = foxyRubricOptions(message);
  if (rubric) return `Rúbrica · ${low(rubricTargetLabels[rubric.target])} · ${rubric.criteria} criterios`;
  const head = foxyToolHead(message);
  return head && toolHeads[head];
}

/**
 * Herramientas de la maqueta design/foxy-herramientas. Las que no tenían una línea propia empiezan con su nombre; las demás
 * conservan la suya. Lo que se elige de más viaja en una segunda línea, «Cómo tiene que quedar», en palabras que Foxy entiende
 * y que se leen de vuelta. No cambia el contrato del turno: es texto del pedido.
 */
export const toolHeads = { MATERIALS: 'Materiales para la clase', ADAPT: 'Material adaptado', ACTIVITY: 'Actividad para el aula' } as const;
export type FoxyToolHead = keyof typeof toolHeads;
const heads = Object.keys(toolHeads) as FoxyToolHead[];
const headLine = new RegExp(`^(${heads.map(head => toolHeads[head]).join('|')})\\.(?:\\n|$)`, 'u');
export const foxyHeadRequest = (head: FoxyToolHead, brief: string) => `${toolHeads[head]}.\n${brief}`.trimEnd();
export function foxyToolHead(message: string): FoxyToolHead | null {
  const match = headLine.exec(message);
  return match ? heads.find(head => toolHeads[head] === match[1]) ?? null : null;
}

/** Cada opción, en las palabras con que se la pide. */
export const toolDetails = {
  grupo: { cuesta: 'al grupo le está costando, con más pasos y más apoyo', bien: 'el grupo viene bien, a ritmo habitual', adelante: 'el grupo va adelantado, con menos ayuda y más desafío' },
  momento: { presentar: 'es la primera vez que ven el tema', practicar: 'ya vieron el tema y ahora lo practican', repasar: 'es un repaso antes de evaluar', cerrar: 'es la última clase del tema' },
  recursos: { pizarron: 'en el aula hay pizarrón', proyector: 'en el aula hay proyector', celulares: 'en el aula hay celulares', fotocopias: 'se pueden repartir fotocopias' },
  extension: { 1: 'ocupa una hoja, sólo con lo central', 2: 'ocupa dos hojas', 3: 'ocupa tres hojas, con casos más difíciles' },
  contenido: { ejemplo: 'trae un ejemplo resuelto paso a paso', errores: 'trae los errores comunes y cómo evitarlos', glosario: 'trae un glosario con las palabras del tema', preguntas: 'trae preguntas para comprobar lo leído' },
  piezas: {
    ficha: 'una ficha del alumno con cuatro consignas y espacio para resolver', tarjetas: 'un juego de tarjetas para recortar y emparejar', ticket: 'un ticket de salida con dos preguntas para el cierre',
  },
  versiones: { guiada: 'una versión más guiada, con pasos para completar', estandar: 'una versión estándar, como el material original', desafio: 'una versión con desafío, con un salto más' },
  dificultad: { facil: 'dificultad inicial, con pasos guiados', medio: 'dificultad intermedia', alto: 'dificultad alta, combinando más de una idea' },
  corr: { rubrica: 'se corrige con rúbrica', nota: 'se corrige con nota de 0 a 10', sin: 'lleva devolución sin nota' },
  uso: { diagnostico: 'es un diagnóstico, para ver de dónde parten', repaso: 'es un repaso, con ayuda en cada devolución', evaluacion: 'es una evaluación, para poner nota' },
} as const satisfies Record<string, Readonly<Record<string, string>>>;
export type FoxyDetailField = keyof typeof toolDetails;
/** Lo elegido por campo y los números que acompañan. */
export type FoxyToolDetails = Partial<Record<FoxyDetailField, readonly string[]>> & { tarjetas?: number; minutos?: number; reparto?: readonly number[] };

const detailPrefix = 'Cómo tiene que quedar: ';
const detailLine = new RegExp(`^${detailPrefix}(.+)\\.(?:\\n|$)`, 'mu');
const fields = Object.keys(toolDetails) as FoxyDetailField[];
const cardsPattern = /(\d+) tarjetas en el juego/u, timePattern = /les lleva (\d+) minutos/u, splitPattern = /inicio de (\d+), desarrollo de (\d+) y cierre de (\d+) minutos/u;
export const sinDetalles = (message: string) => message.replace(detailLine, '');

/** Cómo tiene que venir escrita cada creación, para leerla bien y separar lo que va a los alumnos. No se muestra en el chat. */
export const toolShape = {
  PLAN: ['cada momento lleva su título con los minutos y separa «Qué hace el docente» de «Qué hacen los estudiantes»',
    'la ficha y el ticket, si van, son secciones propias al final con sus consignas numeradas'],
  MATERIALS: ['cada material es una sección propia con sus consignas numeradas'],
  ADAPT: ['cada versión es una sección propia con sus consignas numeradas'],
  ACTIVITY: ['está escrita para el alumno, de vos', 'empieza con una sección «Objetivo»', 'sigue con una sección «Consignas» numerada, con un título corto y qué tiene que hacer en cada una',
    'no trae tiempos de clase ni tablas', 'las respuestas esperadas van en una sección final «Sólo para el docente»'],
} as const;

/** La segunda línea del pedido; vacía si no hay nada que decir. */
export function foxyDetailLine(details: FoxyToolDetails, shape: readonly string[] = []) {
  const phrases = fields.flatMap(field => {
    const options: Readonly<Record<string, string>> = toolDetails[field];
    return Object.keys(options).filter(key => details[field]?.includes(key)).map(key => options[key]);
  });
  if (details.reparto) phrases.push(`inicio de ${details.reparto[0]}, desarrollo de ${details.reparto[1]} y cierre de ${details.reparto[2]} minutos`);
  if (details.tarjetas) phrases.push(`${details.tarjetas} tarjetas en el juego`);
  if (details.minutos) phrases.push(`les lleva ${details.minutos} minutos`);
  if (details.piezas?.length) phrases.push('las respuestas van aparte, al final, sólo para el docente');
  phrases.push(...shape);
  return phrases.length ? `${detailPrefix}${phrases.join('; ')}.` : '';
}

export function foxyToolDetails(message: string): FoxyToolDetails {
  const phrases = detailLine.exec(message)?.[1]?.split('; ');
  if (!phrases) return {};
  const line = phrases.join('; '), found: FoxyToolDetails = {};
  for (const field of fields) {
    const options: Readonly<Record<string, string>> = toolDetails[field], keys = Object.keys(options).filter(key => phrases.includes(options[key]));
    if (keys.length) found[field] = keys;
  }
  const cards = cardsPattern.exec(line), time = timePattern.exec(line), split = splitPattern.exec(line);
  if (cards) found.tarjetas = Number(cards[1]);
  if (time) found.minutos = Number(time[1]);
  if (split) found.reparto = split.slice(1).map(Number);
  return found;
}
