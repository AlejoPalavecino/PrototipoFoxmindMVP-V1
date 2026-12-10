import type { EventColor, EventKind, EventOccurrence, PrivateEvent } from '../../../../../../src/core/domain/agenda/index.ts';
import { calendarRange, categoryLabels, dateAt, dayLabel, shiftDay, type AgendaItem, type CalendarMode } from '../model/calendar.ts';
import { deadlineParts, eventTimeLabel } from '../model/agenda-presentation.ts';
import { reminderLabels } from '../model/event-reminders.ts';
import { COLORES_ORIGINALES, TIPOS_AGENDA, type ColoresTipo, type TipoAgenda } from '../../../shared/colores-tipo-agenda.ts';

/** Paleta de la maqueta (`design/foxmind-rediseno/js/shell.js`); el rojo es un color guardable desde la parte 12c. */
export type Tono = 'azul' | 'verde' | 'naranja' | 'ambar' | 'rojo' | 'rosa' | 'violeta' | 'gris';
const TONO_COLOR: Record<EventColor, Tono> = {
  BLUE: 'azul', GREEN: 'verde', YELLOW: 'ambar', ORANGE: 'naranja', RED: 'rojo', PINK: 'rosa', PURPLE: 'violeta', GRAPHITE: 'gris',
};

export const esCierre = (item: AgendaItem) => item.kind === 'ACADEMIC_DEADLINE';
export const claveItem = (item: AgendaItem) => item.kind === 'PRIVATE_EVENT' ? item.occurrenceId : item.id;

/** El tipo con que se muestra un evento: los repasos de Mi estudio son Estudio, también los creados antes de la 12b. */
export const tipoEvento = (event: Pick<PrivateEvent, 'category' | 'reviewSession'>): EventKind => event.reviewSession ? 'STUDY' : event.category;

/**
 * Un color elegido manda; si no, el tono sale del tipo («Automático»), con el color que la persona eligió para ese tipo
 * en «Cambiar colores» (12c) o el original. Sin `colores`, los originales.
 */
export function tonoEvento(event: Pick<PrivateEvent, 'color' | 'category' | 'reviewSession'>, colores: ColoresTipo = COLORES_ORIGINALES): Tono {
  return TONO_COLOR[event.color ?? colores[tipoEvento(event)]];
}
export const tonoColor = (color: EventColor): Tono => TONO_COLOR[color];
export const tonoCategoria = (category: TipoAgenda, colores: ColoresTipo = COLORES_ORIGINALES): Tono => TONO_COLOR[colores[category]];

export function tonoItem(item: AgendaItem, colores: ColoresTipo = COLORES_ORIGINALES): Tono {
  return item.kind === 'ACADEMIC_DEADLINE' ? TONO_COLOR[colores.DEADLINE] : tonoEvento(item.event, colores);
}

export function tipoItem(item: AgendaItem): string {
  if (item.kind === 'ACADEMIC_DEADLINE') return 'Cierre de actividad';
  return categoryLabels[tipoEvento(item.event)];
}

/** El tipo con que se crea un evento nuevo, como en la maqueta: el docente arma reuniones; el estudiante, estudio. */
export const tipoNuevo = (role: 'teacher' | 'student'): EventKind => role === 'teacher' ? 'MEETING' : 'STUDY';

/**
 * La leyenda nombra los siete tipos y el cierre de actividad. Al estudiante no le muestra Clase salvo que tenga alguna
 * en lo que está mirando, como en la maqueta: las clases son cosa del docente.
 */
export function leyenda(role: 'teacher' | 'student', items: readonly AgendaItem[] = [], colores: ColoresTipo = COLORES_ORIGINALES): { label: string; tono: Tono }[] {
  const conClase = items.some(item => item.kind === 'PRIVATE_EVENT' && tipoEvento(item.event) === 'CLASS');
  return TIPOS_AGENDA.filter(clave => role === 'teacher' || clave !== 'CLASS' || conClase)
    .map(clave => ({ label: nombreTipo(clave), tono: tonoCategoria(clave, colores) }));
}

/** El nombre de cada tipo, con el cierre de actividad, que no es un tipo de evento pero tiene su color. */
export const nombreTipo = (tipo: TipoAgenda) => tipo === 'DEADLINE' ? 'Cierre de actividad' : categoryLabels[tipo];

const enZona = (instant: string, zone: string) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(instant));
const inicio = (item: AgendaItem) => item.kind === 'ACADEMIC_DEADLINE' ? item.deadlineAt : item.startAt;

/** Lo de día completo primero; después, por hora de inicio. */
export function ordenar(items: readonly AgendaItem[]): AgendaItem[] {
  const clave = (item: AgendaItem) => inicio(item) ?? '';
  return [...items].sort((a, b) => Number(Boolean(inicio(a))) - Number(Boolean(inicio(b))) || clave(a).localeCompare(clave(b)));
}

/** Horario corto de una ficha: «Todo el día», «09:00 a 10:30» o la hora del cierre. */
export function rango(item: AgendaItem): string {
  if (item.kind === 'ACADEMIC_DEADLINE') return deadlineParts(item.deadlineAt, item.timeZone).time;
  return eventTimeLabel(item).replace(' – ', ' a ');
}

/**
 * La vista Día: «Todo el día» (días completos y lo que empezó antes) y una fila por hora, de 7 a 21, ampliada si hay
 * algo fuera de ese tramo. La hora se toma en la zona en la que se mira la agenda, la misma con que se agrupan los días.
 */
export function filasDia(items: readonly AgendaItem[], day: string, zone: string): { todoDia: AgendaItem[]; horas: { hora: number; items: AgendaItem[] }[] } {
  const todoDia: AgendaItem[] = [], conHora: { hora: number; item: AgendaItem }[] = [];
  for (const item of ordenar(items)) {
    const desde = inicio(item);
    if (!desde || dateAt(desde, zone) !== day) todoDia.push(item);
    else conHora.push({ hora: Number(enZona(desde, zone).slice(0, 2)), item });
  }
  const desde = Math.min(7, ...conHora.map(fila => fila.hora)), hasta = Math.max(21, ...conHora.map(fila => fila.hora));
  const horas = Array.from({ length: hasta - desde + 1 }, (_, i) => ({ hora: desde + i, items: conHora.filter(fila => fila.hora === desde + i).map(fila => fila.item) }));
  return { todoDia, horas };
}

const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
const fecha = (value: string, opciones: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', ...opciones }).format(new Date(`${value}T12:00:00Z`));
export const fechaLarga = (day: string) => capitalizar(dayLabel(day));
export const diaCorto = (day: string) => capitalizar(fecha(day, { weekday: 'short' }).replace('.', ''));
export const mesCorto = (day: string) => fecha(day, { month: 'short' }).replace('.', '');

export function tituloPeriodo(mode: CalendarMode, day: string, month: string, zone: string): string {
  if (mode === 'DAY') return fechaLarga(day);
  if (mode === 'MONTH') return `${capitalizar(fecha(`${month}-01`, { month: 'long' }))} de ${month.slice(0, 4)}`;
  const { startDate } = calendarRange('WEEK', day, month, zone), fin = shiftDay(startDate, 6);
  const mismoMes = startDate.slice(0, 7) === fin.slice(0, 7);
  return `Semana del ${Number(startDate.slice(8))}${mismoMes ? '' : ` de ${mesCorto(startDate)}`} al ${Number(fin.slice(8))} de ${mesCorto(fin)}`;
}

const REPETICION = { DAILY: 'Todos los días', WEEKLY: 'Todas las semanas', MONTHLY: 'Todos los meses' } as const;
/** La frase de repetición del día completo: «Todas las semanas, hasta el 18 de diciembre». */
export function fraseRepeticion(item: EventOccurrence): string {
  const repeat = item.event.repeat;
  if (repeat.kind === 'NONE') return '';
  return `${REPETICION[repeat.kind]}, hasta el ${fecha(repeat.untilDate, { day: 'numeric', month: 'long' })}`;
}

export function fraseAviso(item: EventOccurrence): string {
  const minutos = item.event.reminder?.minutes;
  if (minutos === undefined) return '';
  return `Aviso: ${reminderLabels.find(opcion => opcion.value === minutos)?.label.toLowerCase() ?? `${minutos} minutos antes`}`;
}
