type TeacherSupportPriority = 'high' | 'medium' | 'low' | 'insufficient';

/** El color por entregas pendientes y entregas recientes. */
function deliveryPriority(facts: { pendingCount: number; oldestDays: number; recentDelivered: number }): TeacherSupportPriority {
  if (facts.pendingCount > 1 || (facts.pendingCount === 1 && facts.oldestDays >= 10)) return 'high';
  if (facts.pendingCount === 1) return 'medium';
  return facts.recentDelivered >= 2 ? 'low' : 'insufficient';
}

/**
 * D5.1: un tema que sigue costando en el estudio compartido sube la prioridad un nivel como máximo. Por sí solo
 * nunca llega a alta: sin otra señal queda en media. «Sin datos» cuenta como baja, porque el estudio compartido ya es un dato.
 * No compartir nunca cuenta como señal.
 */
export function supportPriority(facts: { pendingCount: number; oldestDays: number; recentDelivered: number; persistentStudy?: boolean }) {
  const base = deliveryPriority(facts);
  if (!facts.persistentStudy) return base;
  return base === 'medium' || base === 'high' ? 'high' : 'medium';
}
