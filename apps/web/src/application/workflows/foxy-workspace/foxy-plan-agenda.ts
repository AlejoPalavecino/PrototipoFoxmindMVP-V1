import { AgendaClientError, eventDraft, validateDraft, type AgendaClient, type DraftValidation } from '../../../features/agenda/index.ts';
import type { CitaAgenda, ResultadoAgenda } from '../../../features/foxy/index.ts';

// Corte 9, parte 9f.2 (FX-8): el plan de clase se suma a la agenda con el alta actual de Agenda (PUT de un evento privado),
// con las mismas reglas que el editor de eventos. No hay contrato nuevo.

const fallo = 'No pudimos sumar la clase a tu agenda. Volvé a intentar.';
const zonaLocal = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };

/** Evento de clase con el título del plan, la fecha y la hora elegidas y la duración del plan. */
export function planEvento(plan: { titulo: string; minutos: number }, cita: Pick<CitaAgenda, 'fecha' | 'hora'>, zona = zonaLocal()): DraftValidation {
  const inicio = Date.parse(`${cita.fecha}T${cita.hora}:00Z`);
  // El borrador de Agenda calcula fechas derivadas: una fecha u hora vacía o inexistente se rechaza antes.
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(cita.fecha) || !/^\d{2}:\d{2}$/u.test(cita.hora) || !Number.isFinite(inicio))
    return { ok: false, issues: [{ field: 'startDate', message: 'Elegí una fecha y una hora de inicio válidas.' }] };
  const fin = new Date(inicio + plan.minutos * 60_000).toISOString();
  return validateDraft({ ...eventDraft(undefined, cita.fecha, zona), title: plan.titulo.trim().slice(0, 160),
    description: 'Plan de clase preparado con Foxy AI.', category: 'CLASS', startTime: cita.hora,
    endDate: fin.slice(0, 10), endTime: fin.slice(11, 16), durationMinutes: plan.minutos });
}

export function sumarPlanAgenda(agenda: Pick<AgendaClient, 'put'>, zona?: string) {
  return async (plan: { titulo: string; minutos: number }, cita: CitaAgenda): Promise<ResultadoAgenda> => {
    const evento = planEvento(plan, cita, zona);
    if (!evento.ok) return { ok: false, error: evento.issues[0]?.message ?? fallo };
    try {
      const creado = await agenda.put(cita.id, evento.payload);
      return { ok: true, fecha: cita.fecha, href: `/agenda?event=${encodeURIComponent(creado.id)}&date=${encodeURIComponent(cita.fecha)}` };
    } catch (error) {
      return { ok: false, error: error instanceof AgendaClientError ? error.message : fallo };
    }
  };
}
