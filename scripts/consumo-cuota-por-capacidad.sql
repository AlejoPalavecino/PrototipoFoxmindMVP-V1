-- S0 (D6): costo medio observado por capacidad de Estudio, para calibrar scripts/simulate-ai-quota.mjs.
-- Sólo lectura. Correr en el entorno propio con: psql "$DATABASE_URL" -X -A -t -f scripts/consumo-cuota-por-capacidad.sql
-- Devuelve un objeto JSON { capacidad: microdólares medios } con operaciones liquidadas de los últimos 60 días.
-- El costo es el total del proveedor (lo imputado a la cuenta más lo que absorbió FoxMind).
BEGIN TRANSACTION READ ONLY;
SELECT coalesce(json_object_agg(capability, media), '{}'::json)
FROM (
  SELECT capability, round(avg(actor_microusd + platform_microusd))::bigint AS media
  FROM ai_monthly_reservations
  WHERE status = 'SETTLED' AND capability LIKE 'study\_%' AND reserved_at >= now() - interval '60 days'
  GROUP BY capability
  HAVING count(*) >= 3
) observado;
COMMIT;
