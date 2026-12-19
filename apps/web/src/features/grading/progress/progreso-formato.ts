// Formatos compartidos por las vistas de progreso (docente, «Mi progreso» y seguimiento individual).
export const decimal = (value: string | null) =>
  value === null ? '—' : Number(value).toLocaleString('es-AR', { maximumFractionDigits: 2 });
export const bounded = (value: string | null) => Math.max(0, Math.min(100, Number(value) || 0));
export const progressType = {
  ASSIGNMENT: 'Trabajo práctico',
  QUESTIONNAIRE: 'Cuestionario',
  EVALUATION: 'Evaluación',
};
