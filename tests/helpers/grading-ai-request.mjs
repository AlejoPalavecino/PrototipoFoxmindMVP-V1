import { randomUUID } from 'node:crypto';
import { repository } from '../../apps/api/src/modules/grading/assistance/infrastructure/grading-ai/service-repository.ts';

// AU-1: la corrección con IA nace a pedido del docente. Las pruebas que necesitan un trabajo
// lo piden con la misma inserción que usa la API, dentro de la transacción que reciben.
export async function requestGradingAiJob(raw, { classroomId, activityId, attemptId }) {
  const tx = { query: (sql, ...args) => raw.$queryRawUnsafe(sql, ...args) };
  const [room] = await tx.query('SELECT teacher_id FROM classrooms WHERE id=$1::uuid', classroomId);
  const rows = await repository.request(tx, { classroomId, activityId, attemptId, ownerId: room.teacher_id, requestId: randomUUID() });
  return rows.length === 1;
}
