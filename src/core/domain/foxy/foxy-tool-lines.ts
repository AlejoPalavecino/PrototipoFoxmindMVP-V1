/**
 * Corte 9, FX-1: los campos propios de «Planificar una clase» y «Pensar una rúbrica» viajan como una línea al principio del pedido,
 * como el formato del apunte y la cantidad del quiz. La línea es castellano llano para Foxy y se puede leer de vuelta para
 * «Volver a preparar» y para la etiqueta del mensaje. No cambia el contrato del turno ni los perfiles guardados:
 * un pedido sin la línea (anterior o escrito en el chat) se lee igual que antes.
 */

export const planMinutes = ['40', '60', '80'] as const;
export type PlanMinutes = typeof planMinutes[number];
export const planModes = ['individual', 'parejas', 'grupos'] as const;
export type PlanMode = typeof planModes[number];
export const planIncludes = ['act', 'exp', 'din'] as const;
export type PlanInclude = typeof planIncludes[number];
export type FoxyPlanOptions = { minutes: PlanMinutes; mode: PlanMode; include: PlanInclude[] };

/** Lo que dice la ventana; en la línea va en minúscula. */
export const planModeLabels: Readonly<Record<PlanMode, string>> = { individual: 'Individual', parejas: 'En parejas', grupos: 'En grupos' };
export const planIncludeLabels: Readonly<Record<PlanInclude, string>> = { act: 'Actividades', exp: 'Cómo explicarlo', din: 'Dinámica' };
const includeLine: Readonly<Record<PlanInclude, string>> = { act: 'actividades para el grupo', exp: 'formas de explicar el tema', din: 'cómo organizar la clase' };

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
  `^${planPrefix}(${planMinutes.join('|')}) minutos; trabajo (${alternatives(planModes.map(mode => low(planModeLabels[mode])))}); incluye (.+)\\.(?:\\n|$)`, 'u');

export function foxyPlanRequest(options: FoxyPlanOptions, brief: string) {
  const include = planIncludes.filter(item => options.include.includes(item)).map(item => includeLine[item]);
  return `${planPrefix}${options.minutes} minutos; trabajo ${low(planModeLabels[options.mode])}; incluye ${join(include)}.\n${brief}`.trimEnd();
}

export function foxyPlanOptions(message: string): FoxyPlanOptions | null {
  const match = planLine.exec(message);
  if (!match) return null;
  const mode = planModes.find(item => low(planModeLabels[item]) === match[2]);
  const include = planIncludes.filter(item => match[3].includes(includeLine[item]));
  return mode && include.length ? { minutes: match[1] as PlanMinutes, mode, include } : null;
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
export const foxyToolBrief = (message: string) => message.replace(planLine, '').replace(rubricLine, '').trim();

/** La etiqueta del mensaje en el hilo, o `null` si el pedido no trae la línea. */
export function foxyToolLabel(message: string): string | null {
  const plan = foxyPlanOptions(message);
  if (plan) return `Plan de clase · ${plan.minutes} min · ${low(planModeLabels[plan.mode])}`;
  const rubric = foxyRubricOptions(message);
  return rubric ? `Rúbrica · ${low(rubricTargetLabels[rubric.target])} · ${rubric.criteria} criterios` : null;
}
