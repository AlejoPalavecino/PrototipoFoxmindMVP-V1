import type { EventRepeat } from './types.ts';
import { agendaDate, invalid, shiftDate } from './values.ts';

/** Día de la semana ISO: 1 es lunes y 7, domingo. */
export function agendaWeekday(date: string): number {
  return ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
}
/** La semana del mes en que cae el día: del 1 al 7 es la primera; del 29 al 31, la quinta. */
export function agendaWeekOfMonth(date: string): number {
  return Math.ceil(Number(date.slice(8, 10)) / 7);
}

/**
 * Las fechas de una serie, empezando siempre por la fecha de inicio, con un máximo de 53.
 * Los meses sin el día (MONTHLY) o sin la semana pedida (MONTHLY_WEEKDAY, la quinta) se omiten.
 * WEEKDAYS y CUSTOM exigen que el inicio sea uno de sus días: el inicio es siempre la primera fecha.
 */
export function agendaRepeatDates(start: string, repeat: EventRepeat): string[] {
  agendaDate(start);
  if (repeat.kind === 'NONE') return [start];
  const until = agendaDate(repeat.untilDate);
  if (until < start) return invalid();
  if (repeat.kind === 'DAILY' || repeat.kind === 'WEEKLY') {
    const step = repeat.kind === 'DAILY' ? 1 : 7;
    const count = Math.floor((Date.parse(until) - Date.parse(start)) / (step * 86400000)) + 1;
    if (count > 53) return invalid();
    return Array.from({ length: count }, (_, index) => shiftDate(start, index * step));
  }
  if (repeat.kind === 'WEEKDAYS' || repeat.kind === 'CUSTOM') {
    const days = new Set(repeat.kind === 'CUSTOM' ? repeat.weekdays : [1, 2, 3, 4, 5]);
    if (!days.has(agendaWeekday(start))) return invalid();
    const dates: string[] = [];
    for (let date = start; date <= until; date = shiftDate(date, 1)) {
      if (!days.has(agendaWeekday(date))) continue;
      dates.push(date);
      if (dates.length > 53) return invalid();
    }
    return dates;
  }
  const [year, month, day] = start.split('-').map(Number), dates: string[] = [];
  // Como en la base: menos de 8 años para el día del mes y menos de 5 para el día de la semana del mes.
  const boundary = new Date(Date.UTC(year + (repeat.kind === 'MONTHLY' ? 8 : 5), month - 1, day)).toISOString().slice(0, 10);
  if (until >= boundary) return invalid();
  const weekday = agendaWeekday(start), week = agendaWeekOfMonth(start);
  for (let offset = 0; offset < 96; offset++) {
    const date = repeat.kind === 'MONTHLY' ? new Date(Date.UTC(year, month - 1 + offset, day))
      : nthWeekday(year, month - 1 + offset, weekday, week);
    const value = date.toISOString().slice(0, 10);
    if (value > until) break;
    if (repeat.kind === 'MONTHLY' ? date.getUTCDate() !== day : date.getUTCMonth() !== (month - 1 + offset) % 12) continue;
    dates.push(value);
    if (dates.length > 53) return invalid();
  }
  return dates;
}
/** El enésimo día de la semana del mes. Si el mes no tiene una quinta, la fecha cae en el mes siguiente y se omite. */
function nthWeekday(year: number, monthIndex: number, weekday: number, week: number): Date {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const firstWeekday = ((first.getUTCDay() + 6) % 7) + 1;
  return new Date(Date.UTC(year, monthIndex, 1 + ((weekday - firstWeekday + 7) % 7) + (week - 1) * 7));
}
