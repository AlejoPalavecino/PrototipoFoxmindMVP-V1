-- Corte 14 del rediseño, parte 14a (AU-1, AT-11): «Corregir con Foxy» a pedido.
-- Aditiva: los trabajos existentes conservan NULL. Cada pedido del docente lleva su requestId y el índice único lo vuelve
-- idempotente por docente: repetir el pedido devuelve el mismo trabajo sin volver a cobrar. En PostgreSQL los NULL no
-- chocan entre sí, así que los trabajos automáticos anteriores no necesitan un índice parcial.
ALTER TABLE grading_ai_jobs ADD COLUMN request_id uuid;
CREATE UNIQUE INDEX grading_ai_jobs_owner_request_unique ON grading_ai_jobs(owner_id, request_id);
