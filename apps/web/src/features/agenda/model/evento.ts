import { scheduleInstants, seriesSchedules, type EventSchedule, type PrivateEvent } from '../../../../../../src/core/domain/agenda/index.ts';
import { dayLabel, shiftDay } from './calendar.ts';

export const fechaInicio = (schedule: EventSchedule) => schedule.kind === 'ALL_DAY' ? schedule.startDate : schedule.startLocal.slice(0, 10);

/**
 * Lo que ocurre en una fecha de la serie: el reemplazo de ese día si lo hay, o el evento con el horario de esa fecha.
 * `null` si la fecha no es de la serie o se canceló.
 */
export function eventOccurrence(event: PrivateEvent, occurrenceDate: string) {
  const seriesSchedule = seriesSchedules(event).find(schedule => fechaInicio(schedule) === occurrenceDate);
  const replacement = event.exceptions?.find(item => item.date === occurrenceDate)?.replacement;
  return seriesSchedule && replacement !== null ? replacement ?? { ...event, schedule: seriesSchedule } : null;
}

/** Los navegadores informan cualquiera de los dos nombres de la misma zona. */
const BUENOS_AIRES = ['America/Argentina/Buenos_Aires', 'America/Buenos_Aires'];
export const nombreZona = (zone: string) => BUENOS_AIRES.includes(zone) ? 'Horario de Buenos Aires (UTC−3)' : zone;

/** Fecha, horas, duración y zona de un horario, tal como se guardó: no se convierte a la zona de quien mira. */
export function horario(schedule: EventSchedule): { date: string; hours: string; duration: string; zone: string } {
  const date = fechaInicio(schedule);
  if (schedule.kind === 'ALL_DAY') {
    const last = shiftDay(schedule.endDateExclusive, -1);
    const days = (Date.parse(schedule.endDateExclusive) - Date.parse(date)) / 86_400_000;
    return { date, hours: last === date ? 'Todo el día' : `Todo el día hasta el ${dayLabel(last)}`, duration: days > 1 ? `${days} días` : '', zone: '' };
  }
  const { startAt, endAt } = scheduleInstants(schedule);
  const minutes = (Date.parse(endAt) - Date.parse(startAt)) / 60_000;
  const duration = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
  const [endDate, endTime] = schedule.endLocal.split('T');
  const hours = `${schedule.startLocal.slice(11)} a ${endDate === date ? endTime : `${endTime} del ${dayLabel(endDate)}`}`;
  return { date, hours, duration, zone: nombreZona(schedule.timeZone) };
}
