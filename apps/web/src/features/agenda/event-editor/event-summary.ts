import { dayLabel, shiftDay } from '../model/calendar.ts';
import { validDraftDate } from './event-draft-time.ts';
import type { EventDraft, RepeatPreview } from './event-draft-types.ts';
import { agendaRepeatDates, agendaWeekday } from '../../../../../../src/core/domain/agenda/index.ts';
import { draftRepeat } from './event-draft.ts';

export function repeatPreview(draft: EventDraft): RepeatPreview | null {
  if (!draft.weekly || !validDraftDate(draft.startDate) || !validDraftDate(draft.until) || draft.until < draft.startDate) return null;
  if (draft.frequency !== undefined && draft.frequency !== 'WEEKLY') {
    if (draft.frequency === 'WEEKDAYS' && agendaWeekday(draft.startDate) > 5) return null;
    try {
      const dates = agendaRepeatDates(draft.startDate, draftRepeat(draft));
      return { count: dates.length, firstDate: draft.startDate, lastDate: dates.at(-1)!, untilDate: draft.until, overLimit: false };
    } catch { return { count: 54, firstDate: draft.startDate, lastDate: draft.until, untilDate: draft.until, overLimit: true }; }
  }
  const days = (Date.parse(`${draft.until}T12:00:00Z`) - Date.parse(`${draft.startDate}T12:00:00Z`)) / 86_400_000;
  const count = Math.floor(days / 7) + 1;
  return { count, firstDate: draft.startDate, lastDate: shiftDay(draft.startDate, (count - 1) * 7),
    untilDate: draft.until, overLimit: count > 53 };
}
export function draftSummary(draft: EventDraft): string {
  const start = validDraftDate(draft.startDate) ? dayLabel(draft.startDate) : 'Fecha pendiente';
  const end = draft.endDate !== draft.startDate && validDraftDate(draft.endDate) ? ` hasta ${dayLabel(draft.endDate)}` : '';
  const schedule = draft.allDay ? `Día completo${end}` : `${draft.startTime || 'Inicio pendiente'}–${draft.endTime || 'Fin pendiente'}${end}`;
  const preview = repeatPreview(draft);
  const label = { DAILY: 'Cada día', WEEKLY: 'Cada semana', MONTHLY: 'Cada mes', WEEKDAYS: 'De lunes a viernes',
    MONTHLY_WEEKDAY: 'Cada mes', CUSTOM: 'Días elegidos' }[draft.frequency ?? 'WEEKLY'];
  const repeat = preview ? ` · ${label}: ${preview.count} eventos hasta ${dayLabel(preview.lastDate)}${preview.overLimit ? ' (máximo 53)' : ''}` : '';
  return `${draft.title.trim() || 'Sin título'} · ${start} · ${schedule}${repeat}`;
}
