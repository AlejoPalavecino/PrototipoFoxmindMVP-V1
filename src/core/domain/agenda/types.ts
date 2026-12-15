import { CodedError } from '../shared/coded-error.ts';
import type { Page } from '../shared/page.ts';
/** AG-1: siete tipos. `ACTIVITY` conserva su valor y se presenta como «Tarea». */
export const EVENT_KINDS = ['CLASS', 'MEETING', 'ACTIVITY', 'EVALUATION', 'STUDY', 'REMINDER', 'OTHER'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
/** AG-2: el rojo (`RED`) se suma en la parte 12c. */
export const EVENT_COLORS = ['BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'RED', 'PINK', 'PURPLE', 'GRAPHITE'] as const;
export type EventColor = (typeof EVENT_COLORS)[number];
export type AgendaTarget = { classroomId: string; activityId: string | null };
export type EventSchedule =
  | { kind: 'TIMED'; timeZone: string; startLocal: string; endLocal: string;
      startOffsetMinutes?: number; endOffsetMinutes?: number }
  | { kind: 'ALL_DAY'; startDate: string; endDateExclusive: string };
/**
 * AG-3 (12d) suma `WEEKDAYS` (de lunes a viernes), `MONTHLY_WEEKDAY` (el mismo día de la semana y la misma semana del
 * inicio en cada mes) y `CUSTOM` (días a elección, `weekdays` ISO de 1, lunes, a 7, domingo, en orden y sin repetir).
 */
export const EVENT_REPEAT_KINDS = ['DAILY', 'WEEKLY', 'MONTHLY', 'WEEKDAYS', 'MONTHLY_WEEKDAY', 'CUSTOM'] as const;
export type EventRepeat = { kind: 'NONE' }
  | { kind: Exclude<(typeof EVENT_REPEAT_KINDS)[number], 'CUSTOM'>; untilDate: string }
  | { kind: 'CUSTOM'; untilDate: string; weekdays: number[] };
export const EVENT_REMINDER_MINUTES = [0, 5, 15, 30, 60, 1440] as const;
export type EventReminder = { minutes: (typeof EVENT_REMINDER_MINUTES)[number]; timeZone?: string };
export interface EventPayload {
  title: string;
  description: string;
  category: EventKind;
  schedule: EventSchedule;
  repeat: EventRepeat;
  color?: EventColor;
  reminder?: EventReminder;
}
export interface PrivateEvent extends EventPayload {
  id: string;
  revision: string;
  createdAt: string;
  updatedAt: string;
  exceptions?: { date: string; replacement: EventPayload | null }[];
  reviewSession?: { folderId: string; examId: string };
}
export interface EventOccurrence {
  kind: 'PRIVATE_EVENT';
  occurrenceId: string;
  occurrenceDate?: string;
  event: PrivateEvent;
  startDate: string;
  endDateExclusive: string;
  startAt: string | null;
  endAt: string | null;
}
export interface AcademicDeadline {
  kind: 'ACADEMIC_DEADLINE';
  id: string;
  target: AgendaTarget;
  classroomName: string;
  title: string;
  activityType: 'ASSIGNMENT' | 'QUESTIONNAIRE' | 'EVALUATION';
  role: 'teacher' | 'student';
  deadlineAt: string;
  timeZone: string;
  pending: boolean;
  resubmission: boolean;
}
export interface AgendaRange { startDate: string; endDateExclusive: string; timeZone: string }
export interface AgendaPage extends Page<EventOccurrence | AcademicDeadline> {
  serverTime: string;
}
export class AgendaError extends CodedError<'INVALID_INPUT' | 'CONFLICT' | 'FORBIDDEN' | 'SERVICE_UNAVAILABLE'> {
  readonly details?: unknown;
  constructor(code: AgendaError['code'], details?: unknown) {
    super(code);
    this.details = details;
  }
}
